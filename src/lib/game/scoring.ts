/**
 * Battle math: shield dynamics, combo tiers, XP/levels, intensity presets, and
 * ranking. All the game-feel constants live here so the battle is easy to
 * rebalance without touching the engine.
 */
import type { Intensity, Rank } from "./types";

export const TUNING = {
  shieldMax: 100,
  shieldStart: 100,

  /** Battle-start charge cinematic length. */
  chargeMs: 2400,

  /** Focus meter responsiveness (per-second exponential approach). */
  focusRise: 0.9,
  focusFall: 2.2,

  /** XP per focused second at 1x combo. Combo multiplier scales this. */
  xpPerFocusedSecond: 10,

  /** Breach lifecycle. */
  breachClearMs: 1300, // phone must be gone this long to clear a breach
  breachCooldownMs: 1500, // min gap between logged breaches
  recoveryMs: 3500, // stabilizing window after a breach/AFK clears

  /** AFK. */
  afkAfterMs: 3200, // absent this long -> AFK danger
  driftGraceMs: 1800, // look-away grace before it counts as drifting

  /** Streak milestones (seconds) and rewards. */
  streakMilestones: [60, 180, 300, 600, 900],
  streakMilestoneXp: 80,
  streakMilestoneShield: 12,

  /** Combo milestones (seconds) that fire a callout. */
  comboMilestones: [30, 60, 120, 240],

  /** Hydration (kept as a light bonus system). */
  hydrationStart: 70,
  hydrationDecayPerSecond: 0.28,
  hydrationSipBonus: 26,
  hydrationSipXp: 60,
  hydrationCooldownMs: 18000,

  /** Posture (light nudge). */
  postureWarnBelow: 0.4,
  postureWarnAfterMs: 7000,
  postureWarnCooldownMs: 30000,
};

/** Combo multiplier tiers keyed by combo seconds. */
export const COMBO_TIERS = [
  { at: 0, mult: 1 },
  { at: 20, mult: 1.5 },
  { at: 45, mult: 2 },
  { at: 90, mult: 2.5 },
  { at: 180, mult: 3 },
];

export function comboMultiplier(comboSeconds: number): number {
  let mult = 1;
  for (const tier of COMBO_TIERS) if (comboSeconds >= tier.at) mult = tier.mult;
  return mult;
}

/** Per-intensity behaviour. Drains are shield points per second. */
export interface IntensitySpec {
  label: string;
  blurb: string;
  breachDrainPerSecond: number;
  driftDrainPerSecond: number;
  afkDrainPerSecond: number;
  shieldRegenPerSecond: number;
  recoveryRegenPerSecond: number;
  afkBreaksCombo: boolean;
  hiddenInvalidates: boolean;
  /** Added to every rank threshold — higher = stricter. */
  rankBias: number;
}

export const INTENSITY: Record<Intensity, IntensitySpec> = {
  chill: {
    label: "Chill",
    blurb: "Gentle. Great for easing in — phone stings but won't wreck you.",
    breachDrainPerSecond: 8,
    driftDrainPerSecond: 0,
    afkDrainPerSecond: 4,
    shieldRegenPerSecond: 3.4,
    recoveryRegenPerSecond: 6,
    afkBreaksCombo: false,
    hiddenInvalidates: false,
    rankBias: -7,
  },
  normal: {
    label: "Normal",
    blurb: "The real deal. Phone breaches bite, streaks matter.",
    breachDrainPerSecond: 14,
    driftDrainPerSecond: 1.6,
    afkDrainPerSecond: 6,
    shieldRegenPerSecond: 2.6,
    recoveryRegenPerSecond: 5,
    afkBreaksCombo: true,
    hiddenInvalidates: false,
    rankBias: 0,
  },
  hardcore: {
    label: "Hardcore",
    blurb: "Merciless. Phone shreds your shield, leaving breaks everything, hidden tab voids the run.",
    breachDrainPerSecond: 22,
    driftDrainPerSecond: 3.6,
    afkDrainPerSecond: 10,
    shieldRegenPerSecond: 2.0,
    recoveryRegenPerSecond: 4,
    afkBreaksCombo: true,
    hiddenInvalidates: true,
    rankBias: 7,
  },
};

// --- XP / levels -----------------------------------------------------------

export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  let total = 0;
  for (let l = 1; l < level; l++) total += Math.round(120 * Math.pow(l, 1.35));
  return total;
}

export function levelFromXp(totalXp: number): number {
  let level = 1;
  while (totalXp >= xpForLevel(level + 1)) level++;
  return level;
}

export function levelProgress(totalXp: number): { level: number; progress: number; toNext: number } {
  const level = levelFromXp(totalXp);
  const base = xpForLevel(level);
  const next = xpForLevel(level + 1);
  const span = next - base || 1;
  return { level, progress: Math.min(1, (totalXp - base) / span), toNext: Math.max(0, next - totalXp) };
}

export function stageFromLevel(level: number): 0 | 1 | 2 | 3 {
  if (level >= 10) return 3;
  if (level >= 6) return 2;
  if (level >= 3) return 1;
  return 0;
}

// --- Rank ------------------------------------------------------------------

export interface RankInput {
  shieldRetained: number; // 0..100
  focusedRatio: number; // 0..1
  comboPeak: number; // seconds
  breaches: number;
  durationMinutes: number;
  intensity: Intensity;
  corrupted: boolean;
  unverified: boolean;
}

export function computeGrade(input: RankInput): number {
  const comboScore = Math.min(input.comboPeak, 180) / 180; // 0..1
  const raw =
    input.shieldRetained * 0.42 +
    input.focusedRatio * 100 * 0.33 +
    comboScore * 100 * 0.25 -
    Math.min(input.breaches, 12) * 3.5;
  return Math.max(0, Math.min(100, raw));
}

export function rankFromGrade(grade: number, input: RankInput): Rank {
  const bias = INTENSITY[input.intensity].rankBias;
  const s = 88 + bias;
  const a = 76 + bias;
  const b = 61 + bias;
  const c = 44 + bias;

  let rank: Rank;
  if (grade >= s && input.durationMinutes >= 6) rank = "S";
  else if (grade >= a) rank = "A";
  else if (grade >= b) rank = "B";
  else if (grade >= c) rank = "C";
  else rank = "D";

  // A corrupted run (shield hit 0) or an unverified hardcore run is capped.
  const cap: Rank = "C";
  const order: Rank[] = ["D", "C", "B", "A", "S"];
  const capIt =
    input.corrupted || (input.unverified && INTENSITY[input.intensity].hiddenInvalidates);
  if (capIt && order.indexOf(rank) > order.indexOf(cap)) rank = cap;

  return rank;
}

export const RANK_META: Record<Rank, { label: string; color: string; blurb: string }> = {
  S: { label: "UNTOUCHABLE", color: "#38ffce", blurb: "Shield near-full, combo massive. Total focus dominance." },
  A: { label: "LOCKED IN", color: "#7ce9ff", blurb: "You held the line. Distraction barely landed a hit." },
  B: { label: "DEFENDED", color: "#a78bfa", blurb: "Solid defense with a few breaches. Strong run." },
  C: { label: "SHAKEN", color: "#ffcc33", blurb: "The shield took real damage. Distraction got through." },
  D: { label: "OVERRUN", color: "#ff4d6d", blurb: "Distraction won this one. Shorter run or Chill mode next." },
};
