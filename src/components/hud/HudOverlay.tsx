"use client";

import { motion } from "framer-motion";
import {
  Pause,
  Play,
  Square,
  Flame,
  Droplets,
  ShieldHalf,
  Armchair,
  Radar,
  UserCheck,
  UserX,
  Waves,
} from "lucide-react";
import { Companion } from "./Companion";
import { EventFeed } from "./EventFeed";
import { AlertLayer } from "./AlertLayer";
import { Panel } from "@/components/ui/Panel";
import { Meter } from "@/components/ui/Meter";
import { RadialGauge } from "@/components/ui/RadialGauge";
import { MOOD_META, STAGE_META } from "@/lib/game/companion";
import { levelProgress } from "@/lib/game/scoring";
import type { FocusState, GameState, SignalSnapshot } from "@/lib/game/types";
import { formatClock, formatStreak } from "@/lib/utils/format";
import { useAuraStore } from "@/state/store";

interface HudOverlayProps {
  game: GameState;
  signal: SignalSnapshot;
  onPause: () => void;
  onResume: () => void;
  onFinish: () => void;
}

const FOCUS_STATE_META: Record<FocusState, { label: string; color: string }> = {
  focused: { label: "Focused", color: "#38ffce" },
  idle: { label: "Settling", color: "#7ce9ff" },
  distracted: { label: "Distracted", color: "#ffcc33" },
  away: { label: "Away", color: "#5b6b9a" },
};

export function HudOverlay({ game, signal, onPause, onResume, onFinish }: HudOverlayProps) {
  const phase = useAuraStore((s) => s.phase);
  const paused = phase === "paused";
  const { level, progress, toNext } = levelProgress(game.xp);
  const stateMeta = FOCUS_STATE_META[game.focusState];
  const mood = MOOD_META[game.companion.mood];

  return (
    <>
      <AlertLayer />

      {/* Away veil */}
      {game.focusState === "away" && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="pointer-events-none absolute inset-0 z-30 grid place-items-center bg-void-900/45 backdrop-blur-[1px]"
        >
          <div className="text-center">
            <div className="label-mono animate-flicker text-slate-400">Signal Lost</div>
            <div className="mt-1 font-display text-xl font-bold text-slate-300">
              {game.companion.name} is going dormant…
            </div>
          </div>
        </motion.div>
      )}

      {/* ---- Top bar ---- */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3 md:p-4">
        <div className="glass-strong flex items-center gap-3 rounded-xl px-3 py-2">
          <span className="flex items-center gap-1.5">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger opacity-70" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-danger" />
            </span>
            <span className="label-mono text-danger/90">REC</span>
          </span>
          <div className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-white">
            {formatClock(game.elapsedMs)}
          </div>
          <div className="hidden h-6 w-px bg-white/10 sm:block" />
          <div
            className="hidden items-center gap-1.5 font-display text-sm font-bold uppercase tracking-wider sm:flex"
            style={{ color: stateMeta.color }}
          >
            <Radar size={15} />
            {stateMeta.label}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Level chip */}
          <div className="glass-strong hidden items-center gap-2.5 rounded-xl px-3 py-2 sm:flex">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-xp/15 font-display text-sm font-extrabold text-xp">
              {level}
            </div>
            <div className="w-24">
              <div className="mb-1 flex justify-between font-mono text-[9px] uppercase tracking-widest text-slate-400">
                <span>LVL {level}</span>
                <span>{Math.round(toNext)} xp</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-xp transition-[width] duration-500"
                  style={{ width: `${progress * 100}%`, boxShadow: "0 0 8px #a78bfa" }}
                />
              </div>
            </div>
          </div>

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
            <Square size={15} className="fill-current" />
            <span className="hidden md:inline">End</span>
          </button>
        </div>
      </div>

      {/* ---- Left: focus gauge + vitals ---- */}
      <div className="absolute left-3 top-20 z-20 hidden w-52 flex-col gap-3 md:flex lg:top-24">
        <Panel label="Focus Core" status={signal.present ? "Tracking" : "No signal"} statusColor={stateMeta.color}>
          <div className="grid place-items-center py-1">
            <RadialGauge value={game.focusScore} size={140} label="Focus" color={stateMeta.color} />
          </div>
          <div className="mt-1 flex items-center justify-center gap-1.5 font-mono text-xs text-focus">
            <Flame size={13} />
            <span>{formatStreak(game.streakSeconds)} streak</span>
          </div>
        </Panel>

        <Panel label="Vitals">
          <div className="flex flex-col gap-2.5">
            <Meter
              value={game.postureScore}
              color="#7ce9ff"
              label="Posture"
              icon={<Armchair size={13} />}
              valueLabel={signal.poseAvailable ? `${Math.round(game.postureScore)}` : "—"}
            />
            <Meter
              value={game.hydration}
              color="#38d8ff"
              label="Hydration"
              icon={<Droplets size={13} />}
              valueLabel={`${Math.round(game.hydration)}`}
            />
            <Meter
              value={game.shield}
              color="#a78bfa"
              label="Shield"
              icon={<ShieldHalf size={13} />}
              valueLabel={`${Math.round(game.shield)}`}
            />
          </div>
        </Panel>
      </div>

      {/* ---- Right: companion ---- */}
      <div className="absolute bottom-4 right-3 z-20 hidden w-56 md:block">
        <Panel label="Companion" status={mood.label} statusColor={mood.color} corners={false}>
          <div className="grid place-items-center">
            <Companion
              mood={game.companion.mood}
              stage={game.companion.stage}
              energy={game.companion.energy}
              size={150}
            />
          </div>
          <div className="mt-1 text-center">
            <div className="font-display text-sm font-bold tracking-wider text-white">
              {game.companion.name}
            </div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
              {STAGE_META[game.companion.stage].title} · Stage {game.companion.stage + 1}
            </div>
          </div>
          <div className="mt-2">
            <Meter value={game.companion.energy} color={mood.color} height={6} />
          </div>
        </Panel>
      </div>

      {/* ---- Bottom-left: event feed + presence ---- */}
      <div className="absolute bottom-4 left-3 z-20 w-56 md:w-60">
        <div className="mb-2 flex items-center gap-2">
          <PresenceChip present={signal.present} />
          <MotionChip motion={signal.motion} present={signal.present} />
        </div>
        <EventFeed events={game.events} />
      </div>

      {/* ---- Mobile compact readout ---- */}
      <div className="absolute bottom-4 right-3 z-20 flex flex-col items-end gap-2 md:hidden">
        <div className="glass-strong rounded-xl px-3 py-2 text-right">
          <div className="font-display text-2xl font-extrabold" style={{ color: stateMeta.color }}>
            {Math.round(game.focusScore)}
          </div>
          <div className="label-mono">Focus</div>
        </div>
        <Companion
          mood={game.companion.mood}
          stage={game.companion.stage}
          energy={game.companion.energy}
          size={96}
        />
      </div>
    </>
  );
}

function PresenceChip({ present }: { present: boolean }) {
  return (
    <span
      className="glass flex items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-[10px] uppercase tracking-widest"
      style={{ color: present ? "#38ffce" : "#5b6b9a" }}
    >
      {present ? <UserCheck size={12} /> : <UserX size={12} />}
      {present ? "Present" : "Absent"}
    </span>
  );
}

function MotionChip({ motion, present }: { motion: number; present: boolean }) {
  if (!present) return null;
  return (
    <span className="glass flex items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-aura-200/80">
      <Waves size={12} />
      {motion > 0.45 ? "Restless" : motion > 0.2 ? "Active" : "Steady"}
    </span>
  );
}
