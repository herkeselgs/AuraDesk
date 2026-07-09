/**
 * The companion's "brain": maps the live battle state to a mood. Kept pure and
 * separate so the creature's personality can be tuned without touching the
 * engine. During a breach it PANICS — a big, obvious tell that something is
 * wrong.
 */
import type { BattleState, CompanionMood, CompanionStage } from "./types";

export interface CompanionInput {
  battleState: BattleState;
  energy: number; // 0..100
  awaySeconds: number;
}

export function resolveMood(input: CompanionInput): CompanionMood {
  switch (input.battleState) {
    case "breach":
      return "panic";
    case "afk":
      return input.awaySeconds > 5 ? "sleeping" : "worried";
    case "drifting":
      return "worried";
    case "corrupted":
      return "panic";
    case "recovering":
      return "charging";
    case "charging":
      return "charging";
    case "focused":
    default:
      return input.energy > 66 ? "happy" : "charging";
  }
}

export const STAGE_META: Record<CompanionStage, { title: string; description: string }> = {
  0: { title: "Spark", description: "A flickering mote of focus-energy." },
  1: { title: "Core", description: "A stabilized energy core, humming steadily." },
  2: { title: "Sentinel", description: "An orbiting guardian of your attention." },
  3: { title: "Ascendant", description: "A radiant construct, fully evolved." },
};

export const MOOD_META: Record<CompanionMood, { label: string; color: string; ring: string }> = {
  idle: { label: "Idle", color: "#7ce9ff", ring: "rgba(124,233,255,0.5)" },
  charging: { label: "Charging", color: "#38d8ff", ring: "rgba(56,216,255,0.7)" },
  happy: { label: "Thriving", color: "#38ffce", ring: "rgba(56,255,206,0.8)" },
  worried: { label: "Worried", color: "#ffcc33", ring: "rgba(255,204,51,0.7)" },
  panic: { label: "PANIC!", color: "#ff4d6d", ring: "rgba(255,77,109,0.9)" },
  sleeping: { label: "Dormant", color: "#5b6b9a", ring: "rgba(91,107,154,0.5)" },
};
