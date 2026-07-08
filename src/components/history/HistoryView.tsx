"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, Trash2, Play, Clock, Target, Flame, Zap, ShieldAlert } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { GlowButton } from "@/components/ui/GlowButton";
import { FocusTimeline } from "@/components/results/FocusTimeline";
import { RANK_META } from "@/lib/game/scoring";
import { computeHistoryStats } from "@/lib/storage/sessionStore";
import { formatDuration, formatStreak, relativeTime } from "@/lib/utils/format";
import { useAuraStore } from "@/state/store";

export function HistoryView() {
  const sessions = useAuraStore((s) => s.sessions);
  const loadHistory = useAuraStore((s) => s.loadHistory);
  const deleteRecord = useAuraStore((s) => s.deleteRecord);
  const clearHistory = useAuraStore((s) => s.clearHistory);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const stats = useMemo(() => computeHistoryStats(sessions), [sessions]);

  return (
    <main className="relative min-h-[100svh]">
      <div className="pointer-events-none fixed inset-0 bg-grid opacity-40" />
      <div className="relative mx-auto max-w-5xl px-5 py-8">
        <header className="mb-8 flex items-center justify-between">
          <Link href="/" aria-label="Home">
            <Logo />
          </Link>
          <Link href="/focus">
            <GlowButton size="sm">
              <Play size={14} className="fill-current" /> New Run
            </GlowButton>
          </Link>
        </header>

        <div className="mb-6 flex items-center gap-3">
          <Link
            href="/"
            className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition-colors hover:text-white"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <div className="label-mono">Archive</div>
            <h1 className="font-display text-2xl font-extrabold text-white">Session History</h1>
          </div>
        </div>

        {sessions.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard icon={<Clock size={15} />} label="Focus time" value={`${stats.totalFocusMinutes}m`} />
              <StatCard icon={<Target size={15} />} label="Avg focus" value={`${stats.avgFocus}`} />
              <StatCard icon={<Flame size={15} />} label="Best streak" value={formatStreak(stats.bestStreakSeconds)} />
              <StatCard icon={<Zap size={15} />} label="Total XP" value={`${stats.totalXp}`} />
            </div>

            <div className="space-y-3">
              {sessions.map((s) => {
                const rank = RANK_META[s.rank];
                return (
                  <div key={s.id} className="glass flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-4">
                      <div
                        className="grid h-14 w-14 shrink-0 place-items-center rounded-xl border font-display text-3xl font-black"
                        style={{ color: rank.color, borderColor: `${rank.color}55`, background: `${rank.color}12` }}
                      >
                        {s.rank}
                      </div>
                      <div>
                        <div className="font-display text-sm font-bold uppercase tracking-wider" style={{ color: rank.color }}>
                          {rank.label}
                        </div>
                        <div className="font-mono text-xs text-slate-400">{relativeTime(s.endedAt)}</div>
                        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[11px] text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <Clock size={11} /> {formatDuration(s.durationMs)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Target size={11} /> {s.avgFocus} avg
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <ShieldAlert size={11} /> {s.distractions}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Zap size={11} /> +{s.xpEarned}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="min-w-0 flex-1 opacity-90">
                      <FocusTimeline data={s.timeline} color={rank.color} height={64} />
                    </div>

                    <button
                      onClick={() => deleteRecord(s.id)}
                      className="grid h-9 w-9 shrink-0 place-items-center self-end rounded-lg border border-white/10 text-slate-500 transition-colors hover:border-danger/40 hover:text-danger sm:self-center"
                      aria-label="Delete session"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 flex justify-center">
              <button
                onClick={clearHistory}
                className="flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-500 transition-colors hover:border-danger/40 hover:text-danger"
              >
                <Trash2 size={14} /> Clear all history
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="glass rounded-xl p-4">
      <div className="flex items-center gap-1.5 text-aura-300">{icon}<span className="label-mono">{label}</span></div>
      <div className="mt-1 font-display text-2xl font-extrabold text-white">{value}</div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="glass grid place-items-center gap-4 p-14 text-center">
      <div className="grid h-16 w-16 place-items-center rounded-2xl bg-aura-300/10 text-aura-300">
        <Clock size={30} />
      </div>
      <div>
        <h2 className="font-display text-xl font-bold text-white">No runs yet</h2>
        <p className="mt-1 text-sm text-slate-400">Complete a focus run and it'll show up here.</p>
      </div>
      <Link href="/focus">
        <GlowButton>
          <Play size={15} className="fill-current" /> Start your first run
        </GlowButton>
      </Link>
    </div>
  );
}
