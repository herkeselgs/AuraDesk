/**
 * Pure scoring math: XP curves, levels, ranks, and the tunable constants that
 * define how AuraDesk *feels*. Keeping these in one place makes the game easy
 * to balance without touching the engine.
 */
import type { Rank } from "./types";

export const TUNING = {
  // XP earned per second at focusScore 100 while in the "focused" state.
  xpPerSecondFocused: 16,

  // Focus score responsiveness (per-second exponential approach rates).
  focusRiseRate: 0.75,
  focusFallRate: 2.0,

  // Companion energy dynamics.
  energyRiseRate: 0.9,
  energyFallRate: 0.55,

  // Shield: a buffer that soaks distraction hits and regenerates on focus.
  shieldRegenPerSecond: 7,
  shieldPhoneHit: 34,
  shieldAwayDrainPerSecond: 5,

  // Hydration: a slow thirst decay; a detected drink tops it up.
  hydrationStart: 78,
  hydrationDecayPerSecond: 0.32,
  hydrationSipBonus: 30,
  hydrationSipXp: 70,
  hydrationCooldownMs: 18000,

  // Posture.
  postureWarnBelow: 0.4,
  postureWarnAfterMs: 6000,
  postureWarnCooldownMs: 25000,
  postureBonusAboveMs: 45000,
  postureBonusXp: 40,

  // Streak milestones (seconds) and their rewards.
  streakMilestones: [60, 180, 300, 600, 900],
  streakMilestoneXp: 90,

  // Distraction event handling.
  lookAwayGraceMs: 2200,
  phoneEventCooldownMs: 6000,
  awayEventAfterMs: 3500,
};

/** Cumulative XP required to *reach* a given level (level 1 = 0). */
export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  let total = 0;
  for (let l = 1; l < level; l++) {
    total += Math.round(120 * Math.pow(l, 1.35));
  }
  return total;
}

export function levelFromXp(totalXp: number): number {
  let level = 1;
  while (totalXp >= xpForLevel(level + 1)) level++;
  return level;
}

/** Progress [0..1] through the current level. */
export function levelProgress(totalXp: number): { level: number; progress: number; toNext: number } {
  const level = levelFromXp(totalXp);
  const base = xpForLevel(level);
  const next = xpForLevel(level + 1);
  const span = next - base || 1;
  return {
    level,
    progress: Math.min(1, (totalXp - base) / span),
    toNext: Math.max(0, next - totalXp),
  };
}

/** Companion evolution stage from level. */
export function stageFromLevel(level: number): 0 | 1 | 2 | 3 {
  if (level >= 10) return 3;
  if (level >= 6) return 2;
  if (level >= 3) return 1;
  return 0;
}

export interface RankInput {
  avgFocus: number; // 0..100
  focusedRatio: number; // 0..1
  distractions: number;
  durationMinutes: number;
}

export function computeGrade(input: RankInput): number {
  const distractionPenalty = Math.min(input.distractions, 12) * 2.1;
  const raw = input.avgFocus * 0.6 + input.focusedRatio * 100 * 0.4 - distractionPenalty;
  return Math.max(0, Math.min(100, raw));
}

export function rankFromGrade(grade: number, durationMinutes: number): Rank {
  // Guard against a 20-second "S rank" — top ranks want real time on task.
  if (grade >= 90 && durationMinutes >= 8) return "S";
  if (grade >= 78) return "A";
  if (grade >= 63) return "B";
  if (grade >= 46) return "C";
  return "D";
}

export const RANK_META: Record<Rank, { label: string; color: string; blurb: string }> = {
  S: { label: "TRANSCENDENT", color: "#38ffce", blurb: "Flow state achieved. The core is radiant." },
  A: { label: "LOCKED IN", color: "#7ce9ff", blurb: "Deep, sustained focus. Excellent run." },
  B: { label: "DIALED", color: "#a78bfa", blurb: "Solid focus with minor drift." },
  C: { label: "WAVERING", color: "#ffcc33", blurb: "Focus came and went. Room to sharpen." },
  D: { label: "SCATTERED", color: "#ff4d6d", blurb: "The core struggled. Try a shorter run." },
};
