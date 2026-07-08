"use client";

import { useEffect, useRef, useState } from "react";
import { Radar, Flame } from "lucide-react";
import { Companion } from "@/components/hud/Companion";
import { EventFeed } from "@/components/hud/EventFeed";
import { drawOverlay } from "@/components/hud/overlayRenderer";
import { RadialGauge } from "@/components/ui/RadialGauge";
import { Meter } from "@/components/ui/Meter";
import { GameEngine } from "@/lib/game/gameEngine";
import { SimulatedSignalSource, emptySnapshot } from "@/lib/vision";
import { DEFAULT_SESSION_CONFIG, type GameState, type SignalSnapshot } from "@/lib/game/types";
import { MOOD_META } from "@/lib/game/companion";
import { formatStreak } from "@/lib/utils/format";

const FOCUS_COLORS: Record<string, string> = {
  focused: "#38ffce",
  idle: "#7ce9ff",
  distracted: "#ffcc33",
  away: "#5b6b9a",
};

/**
 * A fully-live, self-contained preview of the HUD, powered by the same game
 * engine as the real app but fed by the simulated signal source. Runs its own
 * loop and local state so it never touches the global store.
 */
export function HudPreview() {
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const [game, setGame] = useState<GameState | null>(null);
  const [signal, setSignal] = useState<SignalSnapshot>(emptySnapshot());

  useEffect(() => {
    const engine = new GameEngine({ ...DEFAULT_SESSION_CONFIG, companionName: "AURA" });
    const sim = new SimulatedSignalSource();
    const t0 = performance.now();
    engine.start(t0);
    sim.reset(t0);

    let raf = 0;
    let lastCommit = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const s = sim.update(now);
      engine.tick(s, now);

      const canvas = overlayRef.current;
      if (canvas) {
        const cw = canvas.clientWidth;
        const ch = canvas.clientHeight;
        if (cw && ch) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          if (canvas.width !== Math.round(cw * dpr)) canvas.width = Math.round(cw * dpr);
          if (canvas.height !== Math.round(ch * dpr)) canvas.height = Math.round(ch * dpr);
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            drawOverlay(ctx, { signal: s, game: engine.state, width: cw, height: ch, mirror: false, time: now });
          }
        }
      }

      if (now - lastCommit > 90) {
        lastCommit = now;
        setSignal(s);
        setGame({ ...engine.state, companion: { ...engine.state.companion }, events: engine.state.events.slice(0, 4) });
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!game) {
    return <div className="aspect-video w-full animate-pulse rounded-3xl border border-white/10 bg-void-800" />;
  }

  const color = FOCUS_COLORS[game.focusState];
  const mood = MOOD_META[game.companion.mood];

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-3xl border border-white/10 bg-void-800 shadow-panel scanlines">
      {/* synthetic backdrop */}
      <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_35%,rgba(56,216,255,0.14),transparent_70%)]" />
      <div className="absolute inset-0 bg-grid opacity-60" />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-void-900 to-transparent" />

      <canvas ref={overlayRef} className="absolute inset-0 h-full w-full" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_120%_at_50%_10%,transparent_45%,rgba(3,4,10,0.7)_100%)]" />

      {/* top status */}
      <div className="absolute left-3 top-3 flex items-center gap-2">
        <span className="glass-strong flex items-center gap-1.5 rounded-lg px-2.5 py-1.5">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger opacity-70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-danger" />
          </span>
          <span className="label-mono text-danger/90">Live Demo</span>
        </span>
        <span
          className="glass-strong hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider sm:flex"
          style={{ color }}
        >
          <Radar size={12} /> {game.focusState}
        </span>
      </div>

      {/* focus gauge */}
      <div className="absolute left-3 top-1/2 hidden w-36 -translate-y-1/2 sm:block">
        <div className="glass rounded-2xl p-2.5">
          <div className="grid place-items-center">
            <RadialGauge value={game.focusScore} size={110} label="Focus" color={color} />
          </div>
          <div className="mt-1 flex items-center justify-center gap-1 font-mono text-[11px] text-focus">
            <Flame size={11} /> {formatStreak(game.streakSeconds)}
          </div>
        </div>
      </div>

      {/* companion */}
      <div className="absolute bottom-3 right-3 w-40">
        <div className="glass rounded-2xl p-2 text-center">
          <Companion mood={game.companion.mood} stage={game.companion.stage} energy={game.companion.energy} size={104} />
          <div className="font-mono text-[10px] uppercase tracking-widest" style={{ color: mood.color }}>
            {mood.label}
          </div>
          <div className="mt-1">
            <Meter value={game.companion.energy} color={mood.color} height={5} />
          </div>
        </div>
      </div>

      {/* feed */}
      <div className="absolute bottom-3 left-3 hidden w-52 sm:block">
        <EventFeed events={game.events} />
      </div>
    </div>
  );
}
