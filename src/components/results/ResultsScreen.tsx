"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  Shield,
  Timer,
  Zap,
  Flame,
  Smartphone,
  Droplets,
  Trophy,
  RotateCcw,
  History,
  Check,
  EyeOff,
  AlertTriangle,
} from "lucide-react";
import { Companion } from "@/components/hud/Companion";
import { FocusTimeline } from "./FocusTimeline";
import { GlowButton } from "@/components/ui/GlowButton";
import { STAGE_META } from "@/lib/game/companion";
import { INTENSITY, RANK_META } from "@/lib/game";
import type { SessionRecord } from "@/lib/game/types";
import { formatDuration, formatStreak } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { useAuraStore } from "@/state/store";

interface ResultsScreenProps {
  record: SessionRecord;
  onNewRun: () => void;
}

export function ResultsScreen({ record, onNewRun }: ResultsScreenProps) {
  const rank = RANK_META[record.rank];
  const setCompleted = useAuraStore((s) => s.setRecordCompleted);
  const [completed, setLocalCompleted] = useState<boolean | null>(record.completed);
  const achievements = computeAchievements(record);

  const answer = (v: boolean) => {
    setLocalCompleted(v);
    setCompleted(v);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mx-auto w-full max-w-4xl">
      <div className="mb-4 text-center">
        <div className="label-mono">Battle complete</div>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-white md:text-4xl">
          “{record.task}”
        </h1>
        <div className="mt-1 flex items-center justify-center gap-2 font-mono text-[11px] uppercase tracking-widest text-slate-400">
          <span>{INTENSITY[record.intensity].label}</span>
          <span>·</span>
          <span>{formatDuration(record.durationMs)}</span>
          {record.corrupted && <Badge icon={<AlertTriangle size={11} />} text="Corrupted" color="#ff4d6d" />}
          {record.unverified && <Badge icon={<EyeOff size={11} />} text="Unverified" color="#ffcc33" />}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[0.9fr_1.1fr]">
        {/* Rank card */}
        <div className="glass-strong hud-corners flex flex-col items-center justify-center p-6 text-center">
          <motion.div
            initial={{ scale: 0.4, opacity: 0, rotate: -10 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 14, delay: 0.15 }}
          >
            <RankBadge rank={record.rank} color={rank.color} />
          </motion.div>
          <div className="mt-3 font-display text-xl font-extrabold uppercase tracking-[0.2em]" style={{ color: rank.color }}>
            {rank.label}
          </div>
          <p className="mt-1 max-w-xs text-sm text-slate-400">{rank.blurb}</p>

          <div className="mt-5 flex items-center gap-4">
            <Companion mood={record.corrupted ? "worried" : "happy"} stage={record.companionStage} energy={100} size={120} />
            <div className="text-left">
              <div className="font-display text-lg font-bold tracking-wider text-white">{record.companionName}</div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
                {STAGE_META[record.companionStage].title}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-xp">
                <Zap size={14} /> +{record.xpEarned} XP · Lv {record.level}
              </div>
            </div>
          </div>
        </div>

        {/* Timeline + stats */}
        <div className="flex flex-col gap-4">
          <div className="glass p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="label-mono">Shield timeline</span>
              <span className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-widest text-danger">
                <Smartphone size={11} /> {record.breaches} breaches
              </span>
            </div>
            <FocusTimeline data={record.timeline} breachMarks={record.breachMarks} color={rank.color} />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatTile icon={<Shield size={15} />} label="Shield left" value={`${record.shieldRetained}`} accent={rank.color} />
            <StatTile icon={<Timer size={15} />} label="In flow" value={`${Math.round(record.focusedRatio * 100)}%`} accent="#7ce9ff" />
            <StatTile icon={<Zap size={15} />} label="Combo peak" value={`${record.comboPeak}s`} accent="#38ffce" />
            <StatTile icon={<Smartphone size={15} />} label="Breaches" value={`${record.breaches}`} accent="#ff4d6d" />
            <StatTile icon={<Flame size={15} />} label="Best streak" value={formatStreak(record.bestStreakSeconds)} accent="#ff9e3f" />
            <StatTile icon={<Droplets size={15} />} label="Hydrations" value={`${record.hydrationCount}`} accent="#38d8ff" />
          </div>
        </div>
      </div>

      {/* Task completion */}
      <div className="glass mt-4 flex flex-col items-center justify-between gap-3 p-4 sm:flex-row">
        <div className="flex items-center gap-2 text-slate-200">
          <Check size={16} className="text-focus" />
          <span className="font-semibold">Did you finish “{truncate(record.task, 42)}”?</span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => answer(true)}
            className={cn(
              "rounded-lg border px-4 py-2 text-sm font-semibold transition-colors",
              completed === true ? "border-focus/60 bg-focus/15 text-focus" : "border-white/10 text-slate-300 hover:border-focus/40",
            )}
          >
            Yes, done ✓
          </button>
          <button
            onClick={() => answer(false)}
            className={cn(
              "rounded-lg border px-4 py-2 text-sm font-semibold transition-colors",
              completed === false ? "border-warn/60 bg-warn/15 text-warn" : "border-white/10 text-slate-300 hover:border-warn/40",
            )}
          >
            Not yet
          </button>
        </div>
      </div>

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
          <RotateCcw size={17} /> New Battle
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
      <span className="font-display text-6xl font-black" style={{ color, textShadow: `0 0 30px ${color}` }}>
        {rank}
      </span>
    </div>
  );
}

function StatTile({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: string; accent: string }) {
  return (
    <div className="glass rounded-xl p-3">
      <div className="flex items-center gap-1.5" style={{ color: accent }}>
        {icon}
        <span className="font-mono text-[10px] uppercase tracking-widest">{label}</span>
      </div>
      <div className="mt-1 font-display text-2xl font-extrabold text-white">{value}</div>
    </div>
  );
}

function Badge({ icon, text, color }: { icon: React.ReactNode; text: string; color: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5" style={{ color, borderColor: `${color}55` }}>
      {icon}
      {text}
    </span>
  );
}

function truncate(s: string, n: number): string {
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}

function computeAchievements(r: SessionRecord): string[] {
  const out: string[] = [];
  if (r.breaches === 0 && r.durationMs > 60000) out.push("🛡️ Untouched");
  if (r.shieldRetained >= 90) out.push("💠 Full Shield");
  if (r.comboPeak >= 180) out.push("🔥 Combo Master");
  if (r.durationMs >= r.goalMinutes * 60000 && r.goalMinutes > 0) out.push("🏁 Mission Cleared");
  if (r.completed) out.push("✅ Task Done");
  if (r.hydrationCount >= 2) out.push("💧 Hydrated");
  if (r.rank === "S") out.push("👑 Untouchable");
  if (r.intensity === "hardcore" && (r.rank === "S" || r.rank === "A")) out.push("💀 Hardcore Hero");
  return out;
}
