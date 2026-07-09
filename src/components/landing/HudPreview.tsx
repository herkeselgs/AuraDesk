"use client";

import { useEffect, useRef, useState } from "react";
import { Radar, Smartphone } from "lucide-react";
import { Companion } from "@/components/hud/Companion";
import { EventFeed } from "@/components/hud/EventFeed";
import { ShieldBar, ComboMeter } from "@/components/hud/BattleMeters";
import { drawOverlay } from "@/components/hud/overlayRenderer";
import { GameEngine } from "@/lib/game/gameEngine";
import { SimulatedSignalSource, emptySnapshot } from "@/lib/vision";
import { DEFAULT_SESSION_CONFIG, type BattleState, type GameState, type SignalSnapshot } from "@/lib/game/types";

const BATTLE_COLOR: Record<BattleState, string> = {
  charging: "#38d8ff",
  focused: "#38ffce",
  drifting: "#ffcc33",
  breach: "#ff4d6d",
  afk: "#5b6b9a",
  recovering: "#7ce9ff",
  corrupted: "#ff3fc4",
};

/**
 * A fully-live preview of the battle HUD, powered by the same game engine as
 * the real app but fed by the simulated source. Runs its own loop + local state
 * so it never touches the global store.
 */
export function HudPreview() {
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const [game, setGame] = useState<GameState | null>(null);

  useEffect(() => {
    const engine = new GameEngine({ ...DEFAULT_SESSION_CONFIG, task: "Ship the landing page", companionName: "AURA" });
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
        setGame({ ...engine.state, companion: { ...engine.state.companion }, events: engine.state.events.slice(0, 4) });
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!game) {
    return <div className="aspect-video w-full animate-pulse rounded-3xl border border-white/10 bg-void-800" />;
  }

  const color = BATTLE_COLOR[game.battleState];
  const breach = game.battleState === "breach";

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-3xl border border-white/10 bg-void-800 shadow-panel scanlines">
      {/* synthetic backdrop */}
      <div className={breach ? "fx-breach absolute inset-0" : "absolute inset-0"}>
        <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_35%,rgba(56,216,255,0.14),transparent_70%)]" />
        <div className="absolute inset-0 bg-grid opacity-60" />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-void-900 to-transparent" />
        <canvas ref={overlayRef} className="absolute inset-0 h-full w-full" />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_120%_at_50%_10%,transparent_45%,rgba(3,4,10,0.7)_100%)]" />

      {/* breach flash */}
      {breach && (
        <>
          <div className="pointer-events-none absolute inset-0 border-4 border-danger/70 [animation:breach-pulse_0.5s_infinite]" />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
            <div className="font-display text-2xl font-black uppercase tracking-widest text-danger combo-glow sm:text-3xl">
              ⚠ Breach
            </div>
            <div className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-danger/50 bg-danger/15 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-white">
              <Smartphone size={12} /> Put phone down
            </div>
          </div>
        </>
      )}

      {/* top: shield bar */}
      <div className="absolute inset-x-0 top-0 flex items-center gap-2 p-3">
        <span className="flex items-center gap-1.5 rounded-lg bg-void-900/70 px-2 py-1">
          <span className="h-1.5 w-1.5 rounded-full bg-danger" />
          <span className="label-mono text-danger/90">Live Demo</span>
        </span>
        <div className="flex-1">
          <ShieldBar value={game.shield} draining={breach || game.battleState === "afk"} corrupted={game.corrupted} compact />
        </div>
      </div>

      {/* combo */}
      <div className="absolute left-3 top-1/2 hidden -translate-y-1/2 sm:block">
        <ComboMeter combo={game.combo} multiplier={game.comboMultiplier} compact />
        <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-void-900/60 px-2 py-1 font-display text-xs font-bold uppercase tracking-wider" style={{ color }}>
          <Radar size={12} /> {game.battleState}
        </div>
      </div>

      {/* companion */}
      <div className="absolute bottom-3 right-3 grid place-items-center rounded-2xl bg-void-900/40 p-1">
        <Companion mood={game.companion.mood} stage={game.companion.stage} energy={game.companion.energy} size={104} />
      </div>

      {/* feed */}
      <div className="absolute bottom-3 left-3 hidden w-52 sm:block">
        <EventFeed events={game.events} />
      </div>
    </div>
  );
}
