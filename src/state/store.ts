"use client";

/**
 * Global UI store. Intentionally a thin container of committed state — the
 * real-time loop (vision + engine) lives in `useFocusSession` and pushes into
 * here at a throttled rate so 60fps CV work never triggers 60fps React renders.
 */
import { create } from "zustand";
import { emptySnapshot } from "@/lib/vision";
import type { VisionLoadProgress } from "@/lib/vision";
import {
  DEFAULT_SESSION_CONFIG,
  type GameEvent,
  type GameState,
  type SessionConfig,
  type SessionRecord,
  type SignalSnapshot,
} from "@/lib/game/types";
import {
  clearSessions,
  deleteSession,
  loadSessions,
  saveSession,
} from "@/lib/storage/sessionStore";

export type SessionPhase =
  | "setup"
  | "requesting"
  | "loading"
  | "running"
  | "paused"
  | "finished"
  | "error";

export type CameraErrorKind = "denied" | "not-found" | "insecure" | "in-use" | "unsupported" | "unknown";

export interface CameraError {
  kind: CameraErrorKind;
  message: string;
}

function idleGameState(config: SessionConfig): GameState {
  return {
    running: false,
    startedAt: 0,
    elapsedMs: 0,
    focusScore: 0,
    focusState: "idle",
    postureScore: 60,
    hydration: 78,
    shield: 30,
    xp: 0,
    level: 1,
    streakSeconds: 0,
    bestStreakSeconds: 0,
    distractions: 0,
    hydrationCount: 0,
    awaySeconds: 0,
    companion: { mood: "idle", energy: 20, stage: 0, name: config.companionName },
    events: [],
    focusedMs: 0,
    awayMs: 0,
    distractedMs: 0,
    focusSum: 0,
    focusSamples: 0,
    peakFocus: 0,
    timeline: [],
  };
}

interface AuraStore {
  phase: SessionPhase;
  config: SessionConfig;
  game: GameState;
  signal: SignalSnapshot;
  loadProgress: VisionLoadProgress;
  cameraError: CameraError | null;
  /** True when running against the simulated source (no real webcam). */
  simulated: boolean;
  record: SessionRecord | null;
  sessions: SessionRecord[];
  /** Last notable event, used to trigger full-screen FX. */
  lastEvent: GameEvent | null;

  setPhase: (phase: SessionPhase) => void;
  setConfig: (patch: Partial<SessionConfig>) => void;
  setLoadProgress: (p: VisionLoadProgress) => void;
  setCameraError: (e: CameraError | null) => void;
  setSimulated: (v: boolean) => void;
  commit: (game: GameState, signal: SignalSnapshot) => void;
  pushEvent: (event: GameEvent) => void;
  finishSession: (record: SessionRecord) => void;
  loadHistory: () => void;
  deleteRecord: (id: string) => void;
  clearHistory: () => void;
  resetToSetup: () => void;
}

export const useAuraStore = create<AuraStore>((set, get) => ({
  phase: "setup",
  config: DEFAULT_SESSION_CONFIG,
  game: idleGameState(DEFAULT_SESSION_CONFIG),
  signal: emptySnapshot(),
  loadProgress: { face: false, pose: false, object: false },
  cameraError: null,
  simulated: false,
  record: null,
  sessions: [],
  lastEvent: null,

  setPhase: (phase) => set({ phase }),
  setConfig: (patch) =>
    set((s) => {
      const config = { ...s.config, ...patch };
      // Keep the idle companion name in sync before a run starts.
      const game = s.phase === "setup" ? idleGameState(config) : s.game;
      return { config, game };
    }),
  setLoadProgress: (loadProgress) => set({ loadProgress }),
  setCameraError: (cameraError) => set({ cameraError }),
  setSimulated: (simulated) => set({ simulated }),
  commit: (game, signal) => set({ game, signal }),
  pushEvent: (lastEvent) => set({ lastEvent }),

  finishSession: (record) => {
    const sessions = saveSession(record);
    set({ record, sessions, phase: "finished" });
  },

  loadHistory: () => set({ sessions: loadSessions() }),
  deleteRecord: (id) => set({ sessions: deleteSession(id) }),
  clearHistory: () => {
    clearSessions();
    set({ sessions: [] });
  },

  resetToSetup: () =>
    set((s) => ({
      phase: "setup",
      game: idleGameState(s.config),
      signal: emptySnapshot(),
      cameraError: null,
      simulated: false,
      record: null,
      lastEvent: null,
      loadProgress: { face: false, pose: false, object: false },
    })),
}));
