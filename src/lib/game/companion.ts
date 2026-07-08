/**
 * The companion's "brain": a small state machine mapping the live game state to
 * a mood. Kept pure and separate so the creature's personality can be tuned
 * (or replaced) without touching scoring.
 */
import type { CompanionMood, CompanionStage, FocusState } from "./types";

export interface CompanionInput {
  present: boolean;
  focusState: FocusState;
  phonePresent: boolean;
  energy: number; // 0..100
  awaySeconds: number;
}

export function resolveMood(input: CompanionInput): CompanionMood {
  if (!input.present) {
    return input.awaySeconds > 4 ? "sleeping" : "worried";
  }
  if (input.phonePresent) return "alert";
  if (input.focusState === "distracted") return "worried";
  if (input.focusState === "focused") {
    return input.energy > 66 ? "happy" : "charging";
  }
  return "idle";
}

export const STAGE_META: Record<CompanionStage, { title: string; description: string }> = {
  0: { title: "Spark", description: "A flickering mote of focus-energy." },
  1: { title: "Core", description: "A stabilized energy core, humming steadily." },
  2: { title: "Sentinel", description: "An orbiting guardian of your attention." },
  3: { title: "Ascendant", description: "A radiant construct, fully evolved." },
};

export const MOOD_META: Record<
  CompanionMood,
  { label: string; color: string; ring: string }
> = {
  idle: { label: "Idle", color: "#7ce9ff", ring: "rgba(124,233,255,0.5)" },
  charging: { label: "Charging", color: "#38d8ff", ring: "rgba(56,216,255,0.7)" },
  happy: { label: "Thriving", color: "#38ffce", ring: "rgba(56,255,206,0.8)" },
  worried: { label: "Worried", color: "#ffcc33", ring: "rgba(255,204,51,0.7)" },
  alert: { label: "Alert!", color: "#ff4d6d", ring: "rgba(255,77,109,0.85)" },
  sleeping: { label: "Dormant", color: "#5b6b9a", ring: "rgba(91,107,154,0.5)" },
};
