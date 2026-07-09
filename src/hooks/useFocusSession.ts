"use client";

/**
 * useFocusSession — the single orchestration point that wires the camera, the
 * vision engine, and the game engine into one animation loop, then publishes
 * results into the Zustand store.
 *
 * Performance strategy:
 *   - One rAF loop runs vision + game + overlay drawing at display rate.
 *   - The canvas overlay is drawn imperatively (no React) every frame.
 *   - React-facing state is committed to the store at ~15 Hz, so the HUD's
 *     numbers update smoothly without forcing 60fps re-renders.
 */
import { useCallback, useEffect, useRef } from "react";
import { requestCamera, stopStream } from "@/lib/camera/camera";
import { GameEngine } from "@/lib/game/gameEngine";
import { VisionEngine, SimulatedSignalSource, emptySnapshot } from "@/lib/vision";
import type { GameEvent, GameState, SignalSnapshot } from "@/lib/game/types";
import { drawOverlay } from "@/components/hud/overlayRenderer";
import { useAuraStore, type CameraError } from "@/state/store";

const COMMIT_INTERVAL_MS = 66; // ~15 Hz UI commits

// Events that warrant an immediate store push (drive full-screen FX / feed).
const NOTABLE: ReadonlySet<string> = new Set([
  "battle_start",
  "breach_start",
  "breach_cleared",
  "afk_danger",
  "afk_recovered",
  "combo_milestone",
  "streak_milestone",
  "level_up",
  "corruption",
  "hydration",
  "drift_warning",
  "posture_warning",
]);

export function useFocusSession() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);

  const visionRef = useRef<VisionEngine | null>(null);
  const simRef = useRef<SimulatedSignalSource | null>(null);
  const gameRef = useRef<GameEngine | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const rafRef = useRef<number | null>(null);
  const pausedRef = useRef(false);
  const lastCommitRef = useRef(0);
  const lastSignalRef = useRef<SignalSnapshot>(emptySnapshot());

  const store = useAuraStore;

  const cloneGame = (g: GameState): GameState => ({
    ...g,
    companion: { ...g.companion },
    events: g.events.slice(0, 24),
  });

  const stopLoop = useCallback(() => {
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
  }, []);

  const drawFrame = useCallback((signal: SignalSnapshot, game: GameState, now: number) => {
    const canvas = overlayRef.current;
    if (!canvas) return;
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    if (cw === 0 || ch === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawOverlay(ctx, {
      signal,
      game,
      width: cw,
      height: ch,
      mirror: store.getState().config.mirror,
      time: now,
    });
  }, [store]);

  const startLoop = useCallback(() => {
    stopLoop();
    lastCommitRef.current = 0;

    const loop = (now: number) => {
      rafRef.current = requestAnimationFrame(loop);
      const game = gameRef.current;
      if (!game) return;

      let signal: SignalSnapshot;
      if (!pausedRef.current) {
        if (simRef.current) {
          signal = simRef.current.update(now);
        } else if (visionRef.current && videoRef.current) {
          signal = visionRef.current.update(videoRef.current, now);
        } else {
          signal = emptySnapshot(now);
        }
        lastSignalRef.current = signal;

        const events = game.tick(signal, now);
        pushNotable(events);
      } else {
        signal = lastSignalRef.current;
      }

      drawFrame(signal, game.state, now);

      if (now - lastCommitRef.current >= COMMIT_INTERVAL_MS) {
        lastCommitRef.current = now;
        store.getState().commit(cloneGame(game.state), signal);
      }
    };

    const pushNotable = (events: GameEvent[]) => {
      let notable: GameEvent | null = null;
      for (const e of events) if (NOTABLE.has(e.type)) notable = e;
      if (notable) {
        // Commit immediately so the feed + FX react without the throttle lag.
        store.getState().commit(cloneGame(gameRef.current!.state), lastSignalRef.current);
        store.getState().pushEvent(notable);
        lastCommitRef.current = performance.now();
      }
    };

    rafRef.current = requestAnimationFrame(loop);
  }, [drawFrame, stopLoop, store]);

  const waitForVideo = (video: HTMLVideoElement) =>
    new Promise<void>((resolve, reject) => {
      if (video.readyState >= 2 && video.videoWidth > 0) return resolve();
      const done = () => {
        cleanup();
        resolve();
      };
      const fail = () => {
        cleanup();
        reject({ kind: "unknown", message: "The camera stream failed to start." } as CameraError);
      };
      const cleanup = () => {
        video.removeEventListener("loadeddata", done);
        video.removeEventListener("canplay", done);
        video.removeEventListener("error", fail);
        clearTimeout(timer);
      };
      const timer = setTimeout(() => (video.videoWidth > 0 ? done() : fail()), 9000);
      video.addEventListener("loadeddata", done);
      video.addEventListener("canplay", done);
      video.addEventListener("error", fail);
    });

  /** Begin a real webcam-backed focus run. */
  const start = useCallback(async () => {
    const { setPhase, setCameraError, setLoadProgress, setSimulated } = store.getState();
    const config = store.getState().config;
    setSimulated(false);
    setCameraError(null);
    setPhase("requesting");
    try {
      const stream = await requestCamera();
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) throw { kind: "unknown", message: "Video element missing." } as CameraError;
      video.srcObject = stream;
      await video.play().catch(() => undefined);
      await waitForVideo(video);

      setPhase("loading");
      const vision = new VisionEngine();
      await vision.init(config, (p) => setLoadProgress(p));
      visionRef.current = vision;
      simRef.current = null;

      const game = new GameEngine(config);
      game.start(performance.now());
      gameRef.current = game;

      pausedRef.current = false;
      setPhase("running");
      startLoop();
    } catch (err) {
      const camErr = (err as CameraError)?.kind
        ? (err as CameraError)
        : ({ kind: "unknown", message: "Failed to start the focus run." } as CameraError);
      setCameraError(camErr);
      setPhase("error");
      stopStream(streamRef.current);
      streamRef.current = null;
    }
  }, [startLoop, store]);

  /** Begin a run using the simulated signal source (no camera needed). */
  const startSimulation = useCallback(async () => {
    const { setPhase, setSimulated, setCameraError } = store.getState();
    const config = store.getState().config;
    setCameraError(null);
    setSimulated(true);
    setPhase("loading");

    // Free any live camera resources.
    stopStream(streamRef.current);
    streamRef.current = null;
    visionRef.current?.dispose();
    visionRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;

    const sim = new SimulatedSignalSource();
    sim.reset(performance.now());
    simRef.current = sim;

    const game = new GameEngine(config);
    game.start(performance.now());
    gameRef.current = game;

    pausedRef.current = false;
    setPhase("running");
    startLoop();
  }, [startLoop, store]);

  const pause = useCallback(() => {
    pausedRef.current = true;
    gameRef.current?.pause(performance.now());
    videoRef.current?.pause();
    store.getState().setPhase("paused");
  }, [store]);

  const resume = useCallback(() => {
    pausedRef.current = false;
    gameRef.current?.resume(performance.now());
    videoRef.current?.play().catch(() => undefined);
    store.getState().setPhase("running");
  }, [store]);

  const finish = useCallback(() => {
    stopLoop();
    const game = gameRef.current;
    if (game) {
      game.stop();
      const record = game.finish();
      store.getState().finishSession(record);
    }
    stopStream(streamRef.current);
    streamRef.current = null;
    visionRef.current?.dispose();
    visionRef.current = null;
    simRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, [stopLoop, store]);

  const retry = useCallback(() => {
    void start();
  }, [start]);

  // Honest visibility handling: a hidden tab throttles rAF and stops frame
  // processing, so camera focus-tracking can't be trusted. Auto-pause the run
  // and flag it unverified instead of pretending it kept working.
  useEffect(() => {
    const onVisibility = () => {
      const st = store.getState();
      if (document.hidden) {
        st.setHidden(true);
        if (st.phase === "running") {
          pausedRef.current = true;
          gameRef.current?.pause(performance.now());
          gameRef.current?.markUnverified();
          videoRef.current?.pause();
          st.setPhase("paused");
        }
      } else {
        st.setHidden(false);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [store]);

  // Cleanup on unmount.
  useEffect(() => {
    return () => {
      stopLoop();
      stopStream(streamRef.current);
      visionRef.current?.dispose();
    };
  }, [stopLoop]);

  return {
    videoRef,
    overlayRef,
    start,
    startSimulation,
    pause,
    resume,
    finish,
    retry,
  };
}
