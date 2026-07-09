"use client";

import { Maximize2, Square, Zap } from "lucide-react";
import { ShieldBar } from "./BattleMeters";
import { Companion } from "./Companion";
import type { GameState } from "@/lib/game/types";
import { formatClock } from "@/lib/utils/format";

interface CompactHudProps {
  game: GameState;
  onExpand: () => void;
  onFinish: () => void;
}

/**
 * The compact "focus guard" — a small HUD meant to sit in a corner (shrink the
 * window onto a second monitor). Keeps the essentials visible: shield, combo,
 * clock, companion, and a loud breach flash.
 */
export function CompactHud({ game, onExpand, onFinish }: CompactHudProps) {
  const breach = game.battleState === "breach";
  const draining = breach || game.battleState === "afk";

  return (
    <div className="absolute inset-0 flex flex-col">
      {breach && (
        <div className="pointer-events-none absolute inset-0 z-10 border-4 border-danger/80 [animation:breach-pulse_0.5s_infinite]" />
      )}

      {/* top row */}
      <div className="flex items-center justify-between gap-2 p-2">
        <span className="flex items-center gap-1.5 rounded-lg bg-void-900/70 px-2 py-1">
          <span className="h-1.5 w-1.5 rounded-full bg-danger" />
          <span className="font-mono text-sm font-semibold tabular-nums text-white">
            {formatClock(game.elapsedMs)}
          </span>
        </span>
        <div className="flex gap-1.5">
          <button
            onClick={onExpand}
            className="grid h-8 w-8 place-items-center rounded-lg bg-void-900/70 text-slate-200 hover:text-aura-300"
            aria-label="Expand"
          >
            <Maximize2 size={15} />
          </button>
          <button
            onClick={onFinish}
            className="grid h-8 w-8 place-items-center rounded-lg bg-void-900/70 text-danger hover:bg-danger/20"
            aria-label="End run"
          >
            <Square size={14} className="fill-current" />
          </button>
        </div>
      </div>

      {/* center: breach shout or combo */}
      <div className="flex flex-1 items-center justify-center">
        {breach ? (
          <div className="text-center">
            <div className="font-display text-2xl font-black uppercase tracking-widest text-danger combo-glow">
              Phone!
            </div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-danger">Put it down</div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Companion mood={game.companion.mood} stage={game.companion.stage} energy={game.companion.energy} size={64} />
            <div className="text-left">
              <div className="flex items-center gap-1 font-display text-xl font-extrabold text-focus combo-glow" style={{ color: game.comboMultiplier >= 2 ? "#38ffce" : "#7ce9ff" }}>
                <Zap size={15} /> ×{game.comboMultiplier.toFixed(game.comboMultiplier % 1 === 0 ? 0 : 1)}
              </div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
                {Math.floor(game.combo)}s combo
              </div>
            </div>
          </div>
        )}
      </div>

      {/* bottom: shield */}
      <div className="p-2">
        <ShieldBar value={game.shield} draining={draining} corrupted={game.corrupted} compact />
      </div>
    </div>
  );
}
