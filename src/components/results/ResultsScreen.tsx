"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import {
  Target,
  TrendingUp,
  Timer,
  ShieldAlert,
  Droplets,
  Flame,
  Zap,
  Trophy,
  RotateCcw,
  History,
} from "lucide-react";
import { Companion } from "@/components/hud/Companion";
import { FocusTimeline } from "./FocusTimeline";
import { GlowButton } from "@/components/ui/GlowButton";
import { STAGE_META } from "@/lib/game/companion";
import { RANK_META } from "@/lib/game/scoring";
import type { SessionRecord } from "@/lib/game/types";
import { formatDuration, formatStreak } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

interface ResultsScreenProps {
  record: SessionRecord;
  onNewRun: () => void;
}

export function ResultsScreen({ record, onNewRun }: ResultsScreenProps) {
  const rank = RANK_META[record.rank];
  const achievements = computeAchievements(record);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto w-full max-w-4xl"
    >
      <div className="mb-5 text-center">
        <div className="label-mono">Run complete</div>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-white md:text-4xl">
          Session Recap
        </h1>
      </div>

      <div className="grid gap-4 md:grid-cols-[0.9fr_1.1fr]">
        {/* Rank card */}
        <div className="glass-strong hud-corners flex flex-col items-center justify-center p-6 text-center">
          <motion.div
            initial={{ scale: 0.5, opacity: 0, rotate: -8 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 16, delay: 0.15 }}
            className="relative"
          >
            <RankBadge rank={record.rank} color={rank.color} />
          </motion.div>
          <div className="mt-3 font-display text-xl font-extrabold uppercase tracking-[0.2em]" style={{ color: rank.color }}>
            {rank.label}
          </div>
          <p className="mt-1 max-w-xs text-sm text-slate-400">{rank.blurb}</p>

          <div className="mt-5 flex items-center gap-4">
            <Companion mood="happy" stage={record.companionStage} energy={100} size={128} />
            <div className="text-left">
              <div className="font-display text-lg font-bold tracking-wider text-white">
                {record.companionName}
              </div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
                {STAGE_META[record.companionStage].title}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-xp">
                <Zap size={14} /> +{record.xpEarned} XP · Lv {record.level}
              </div>
            </div>
          </div>
        </div>

        {/* Stats + timeline */}
        <div className="flex flex-col gap-4">
          <div className="glass p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="label-mono">Focus timeline</span>
              <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
                {formatDuration(record.durationMs)}
              </span>
            </div>
            <FocusTimeline data={record.timeline} color={rank.color} />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatTile icon={<Target size={15} />} label="Avg Focus" value={`${record.avgFocus}`} accent="#38ffce" />
            <StatTile icon={<TrendingUp size={15} />} label="Peak" value={`${record.peakFocus}`} accent="#7ce9ff" />
            <StatTile icon={<Timer size={15} />} label="In Flow" value={`${Math.round(record.focusedRatio * 100)}%`} accent="#a78bfa" />
            <StatTile icon={<Flame size={15} />} label="Best Streak" value={formatStreak(record.bestStreakSeconds)} accent="#ff9e3f" />
            <StatTile icon={<ShieldAlert size={15} />} label="Distractions" value={`${record.distractions}`} accent="#ff4d6d" />
            <StatTile icon={<Droplets size={15} />} label="Hydrations" value={`${record.hydrationCount}`} accent="#38d8ff" />
          </div>
        </div>
      </div>

      {/* Achievements */}
      {achievements.length > 0 && (
        <div className="glass mt-4 p-4">
          <div className="mb-3 flex items-center gap-2">
            <Trophy size={15} className="text-warn" />
            <span className="label-mono">Achievements unlocked</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {achievements.map((a, i) => (
              <motion.span
                key={a}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.4 + i * 0.08 }}
                className="rounded-full border border-warn/30 bg-warn/10 px-3 py-1.5 text-xs font-semibold text-warn"
              >
                {a}
              </motion.span>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
        <GlowButton size="lg" onClick={onNewRun}>
          <RotateCcw size={17} /> New Run
        </GlowButton>
        <Link href="/history">
          <GlowButton size="lg" variant="ghost" className="w-full">
            <History size={16} /> View History
          </GlowButton>
        </Link>
      </div>
    </motion.div>
  );
}

function RankBadge({ rank, color }: { rank: string; color: string }) {
  return (
    <div className="relative grid h-36 w-32 place-items-center">
      <svg viewBox="0 0 128 144" className="absolute inset-0 h-full w-full">
        <path
          d="M64 4 122 38 V106 L64 140 6 106 V38 Z"
          fill={`${color}14`}
          stroke={color}
          strokeWidth="2.5"
          style={{ filter: `drop-shadow(0 0 18px ${color}88)` }}
        />
      </svg>
      <span
        className="font-display text-6xl font-black"
        style={{ color, textShadow: `0 0 30px ${color}` }}
      >
        {rank}
      </span>
    </div>
  );
}

function StatTile({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <div className="glass rounded-xl p-3">
      <div className="flex items-center gap-1.5" style={{ color: accent }}>
        {icon}
        <span className="font-mono text-[10px] uppercase tracking-widest">{label}</span>
      </div>
      <div className={cn("mt-1 font-display text-2xl font-extrabold text-white")}>{value}</div>
    </div>
  );
}

function computeAchievements(r: SessionRecord): string[] {
  const out: string[] = [];
  if (r.avgFocus >= 80) out.push("🎯 Iron Focus");
  if (r.distractions === 0 && r.durationMs > 60000) out.push("🛡️ Unbroken");
  if (r.durationMs >= r.goalMinutes * 60000 && r.goalMinutes > 0) out.push("🏁 Goal Cleared");
  if (r.hydrationCount >= 2) out.push("💧 Well Hydrated");
  if (r.companionStage >= 1) out.push("✨ Evolved");
  if (r.bestStreakSeconds >= 180) out.push("🔥 Streak Master");
  if (r.rank === "S") out.push("👑 Flow State");
  return out;
}
