"use client";

import { motion } from "framer-motion";
import {
  Pause,
  Play,
  Square,
  Target,
  Droplets,
  Armchair,
  Minimize2,
  UserCheck,
  UserX,
  Crosshair,
} from "lucide-react";
import { Companion } from "./Companion";
import { EventFeed } from "./EventFeed";
import { AlertLayer } from "./AlertLayer";
import { BreachOverlay } from "./BreachOverlay";
import { BattleStartOverlay } from "./BattleStartOverlay";
import { ShieldBar, ComboMeter } from "./BattleMeters";
import { Meter } from "@/components/ui/Meter";
import { MOOD_META, STAGE_META } from "@/lib/game/companion";
import { INTENSITY, levelProgress } from "@/lib/game";
import type { BattleState, GameState, SignalSnapshot, Intensity } from "@/lib/game/types";
import { formatClock } from "@/lib/utils/format";
import { useAuraStore } from "@/state/store";

interface BattleHudProps {
  game: GameState;
  signal: SignalSnapshot;
  intensity: Intensity;
  task: string;
  onPause: () => void;
  onResume: () => void;
  onFinish: () => void;
  onToggleCompact: () => void;
}

const BATTLE_META: Record<BattleState, { label: string; color: string }> = {
  charging: { label: "Charging", color: "#38d8ff" },
  focused: { label: "Focused", color: "#38ffce" },
  drifting: { label: "Drifting", color: "#ffcc33" },
  breach: { label: "BREACH", color: "#ff4d6d" },
  afk: { label: "AFK Danger", color: "#5b6b9a" },
  recovering: { label: "Recovering", color: "#7ce9ff" },
  corrupted: { label: "Corrupted", color: "#ff3fc4" },
};

export function BattleHud({
  game,
  signal,
  intensity,
  task,
  onPause,
  onResume,
  onFinish,
  onToggleCompact,
}: BattleHudProps) {
  const phase = useAuraStore((s) => s.phase);
  const paused = phase === "paused";
  const meta = BATTLE_META[game.battleState];
  const mood = MOOD_META[game.companion.mood];
  const { level, progress } = levelProgress(game.xp);
  const draining = game.battleState === "breach" || game.battleState === "afk";

  return (
    <>
      <AlertLayer />
      <BattleStartOverlay
        active={game.battleState === "charging"}
        task={task}
        intensityLabel={INTENSITY[intensity].label}
      />
      <BreachOverlay active={game.battleState === "breach"} drainPerSecond={INTENSITY[intensity].breachDrainPerSecond} />

      {/* Corruption tint */}
      {game.corrupted && game.battleState !== "breach" && (
        <div className="pointer-events-none absolute inset-0 z-20 bg-[radial-gradient(120%_120%_at_50%_50%,transparent_55%,rgba(255,63,196,0.28)_100%)]" />
      )}

      {/* AFK veil */}
      {game.battleState === "afk" && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-void-900/45"
        >
          <div className="text-center">
            <div className="label-mono animate-flicker text-slate-400">Signal Lost · Shield Draining</div>
            <div className="mt-1 font-display text-xl font-bold text-slate-300">
              {game.companion.name} is going dormant…
            </div>
          </div>
        </motion.div>
      )}

      {/* ---- Top bar: shield boss-bar + timer/task + controls ---- */}
      <div className="absolute inset-x-0 top-0 z-30 flex items-start gap-3 p-3 md:p-4">
        <div className="glass-strong flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger opacity-70" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-danger" />
          </span>
          <span className="font-mono text-xl font-semibold tabular-nums text-white sm:text-2xl">
            {formatClock(game.elapsedMs)}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <ShieldBar value={game.shield} draining={draining} corrupted={game.corrupted} />
          <div className="mt-1 flex items-center justify-center gap-2">
            <Target size={12} className="shrink-0 text-aura-300" />
            <span className="truncate font-sans text-xs font-medium text-slate-300">{task || "Focus session"}</span>
            <span className="shrink-0 font-mono text-[10px] uppercase tracking-widest" style={{ color: meta.color }}>
              · {meta.label}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="glass-strong hidden items-center gap-2 rounded-xl px-2.5 py-2 lg:flex">
            <div className="grid h-7 w-7 place-items-center rounded-lg bg-xp/15 font-display text-xs font-extrabold text-xp">
              {level}
            </div>
            <div className="h-1.5 w-14 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-xp" style={{ width: `${progress * 100}%`, boxShadow: "0 0 8px #a78bfa" }} />
            </div>
          </div>
          <button
            onClick={onToggleCompact}
            className="glass-strong hidden h-11 w-11 place-items-center rounded-xl text-slate-200 transition-colors hover:text-aura-300 sm:grid"
            aria-label="Compact mode"
            title="Compact / focus-guard mode"
          >
            <Minimize2 size={17} />
          </button>
          <button
            onClick={paused ? onResume : onPause}
            className="glass-strong grid h-11 w-11 place-items-center rounded-xl text-slate-200 transition-colors hover:text-aura-300"
            aria-label={paused ? "Resume" : "Pause"}
          >
            {paused ? <Play size={18} /> : <Pause size={18} />}
          </button>
          <button
            onClick={onFinish}
            className="glass-strong flex h-11 items-center gap-2 rounded-xl border-danger/30 px-3 text-sm font-semibold uppercase tracking-wider text-danger transition-colors hover:bg-danger/15"
            aria-label="End run"
          >
            <Square size={14} className="fill-current" />
            <span className="hidden md:inline">End</span>
          </button>
        </div>
      </div>

      {/* ---- Left column: combo + focus + vitals ---- */}
      <div className="absolute left-3 top-24 z-20 hidden w-48 flex-col gap-2.5 md:flex lg:top-28">
        <ComboMeter combo={game.combo} multiplier={game.comboMultiplier} />
        <div className="glass rounded-xl p-3">
          <div className="mb-2 flex items-center gap-1.5">
            <Crosshair size={13} className="text-focus" />
            <span className="label-mono">Focus</span>
            <span className="ml-auto font-mono text-sm font-bold" style={{ color: meta.color }}>
              {Math.round(game.focus)}
            </span>
          </div>
          <Meter value={game.focus} color={meta.color} height={6} />
          <div className="mt-2.5 flex flex-col gap-2">
            <Meter value={game.hydration} color="#38d8ff" label="Hydration" icon={<Droplets size={12} />} height={5} />
            <Meter
              value={game.postureScore}
              color="#7ce9ff"
              label="Posture"
              icon={<Armchair size={12} />}
              valueLabel={signal.poseAvailable ? undefined : "—"}
              height={5}
            />
          </div>
        </div>
      </div>

      {/* ---- Right: companion ---- */}
      <div className="absolute bottom-4 right-3 z-20 hidden w-52 md:block">
        <div className="glass rounded-2xl p-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="label-mono">{game.companion.name}</span>
            <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: mood.color }}>
              {mood.label}
            </span>
          </div>
          <div className="grid place-items-center">
            <Companion mood={game.companion.mood} stage={game.companion.stage} energy={game.companion.energy} size={140} />
          </div>
          <div className="text-center font-mono text-[10px] uppercase tracking-widest text-slate-400">
            {STAGE_META[game.companion.stage].title} · Stage {game.companion.stage + 1}
          </div>
        </div>
      </div>

      {/* ---- Bottom-left: presence + feed ---- */}
      <div className="absolute bottom-4 left-3 z-20 w-56 md:w-60">
        <div className="mb-2">
          <PresenceChip present={signal.present} />
        </div>
        <EventFeed events={game.events} />
      </div>

      {/* ---- Mobile compact readout ---- */}
      <div className="absolute bottom-4 right-3 z-20 flex flex-col items-end gap-2 md:hidden">
        <ComboMeter combo={game.combo} multiplier={game.comboMultiplier} compact />
        <Companion mood={game.companion.mood} stage={game.companion.stage} energy={game.companion.energy} size={92} />
      </div>
    </>
  );
}

function PresenceChip({ present }: { present: boolean }) {
  return (
    <span
      className="glass flex w-fit items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-[10px] uppercase tracking-widest"
      style={{ color: present ? "#38ffce" : "#ff4d6d" }}
    >
      {present ? <UserCheck size={12} /> : <UserX size={12} />}
      {present ? "Present" : "Absent"}
    </span>
  );
}
