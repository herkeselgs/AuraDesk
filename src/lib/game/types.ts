/**
 * Shared type contracts for AuraDesk.
 *
 * The app is a "Focus Battle": you commit to a task, and your real attention
 * defends a shield. These types form the boundary between the three layers:
 *   vision  -> produces `SignalSnapshot`
 *   game    -> consumes snapshots, drives the battle -> `GameState` + events
 *   ui      -> renders `GameState` / `SignalSnapshot`
 */

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------

export interface BBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Point2D {
  x: number;
  y: number;
}

// ---------------------------------------------------------------------------
// Vision output
// ---------------------------------------------------------------------------

export type ObjectKind = "phone" | "drink" | "work" | "other";

export interface DetectedObject {
  category: string;
  label: string;
  score: number;
  box: BBox;
  kind: ObjectKind;
}

export type PostureState = "good" | "slouching" | "unknown";

export interface SignalSnapshot {
  timestamp: number;
  live: boolean;

  present: boolean;
  faceConfidence: number;
  yaw: number;
  pitch: number;
  attention: number;
  lookingAway: boolean;

  posture: PostureState;
  postureScore: number;
  poseAvailable: boolean;

  motion: number;

  phonePresent: boolean;
  phoneScore: number;
  drinkPresent: boolean;
  objects: DetectedObject[];

  faceBox: BBox | null;
}

// ---------------------------------------------------------------------------
// Companion
// ---------------------------------------------------------------------------

export type CompanionMood =
  | "idle"
  | "charging"
  | "happy"
  | "worried"
  | "panic"
  | "sleeping";

export type CompanionStage = 0 | 1 | 2 | 3;

export interface CompanionState {
  mood: CompanionMood;
  energy: number;
  stage: CompanionStage;
  name: string;
}

// ---------------------------------------------------------------------------
// Battle
// ---------------------------------------------------------------------------

/** Difficulty preset — scales penalties, combo rules, and rank strictness. */
export type Intensity = "chill" | "normal" | "hardcore";

/**
 * The single battle state that drives every mechanic and visual.
 *  charging   — battle-start cinematic; shield charges, no penalties
 *  focused    — present & attending; combo climbs, shield holds/regens
 *  drifting   — present but looking away; focus & combo bleed
 *  breach     — PHONE DETECTED; a monster attacks and drains the shield
 *  afk        — user absent; danger, shield drains, companion dormant
 *  recovering — just cleared a breach/AFK; shield restabilizes briefly
 *  corrupted  — shield hit 0; playable but rank-capped, glitch overlay
 */
export type BattleState =
  | "charging"
  | "focused"
  | "drifting"
  | "breach"
  | "afk"
  | "recovering"
  | "corrupted";

/** A single logged distraction breach, for the recap timeline. */
export interface BreachRecord {
  /** Position 0..1 through the session when the breach began. */
  at: number;
  durationMs: number;
  shieldLost: number;
}

// ---------------------------------------------------------------------------
// Game state & events
// ---------------------------------------------------------------------------

export type GameEventType =
  | "battle_start"
  | "breach_start"
  | "breach_cleared"
  | "afk_danger"
  | "afk_recovered"
  | "drift_warning"
  | "combo_milestone"
  | "streak_milestone"
  | "hydration"
  | "posture_warning"
  | "level_up"
  | "corruption"
  | "shield_restored";

export type EventSeverity = "good" | "info" | "warn" | "danger";

export interface GameEvent {
  id: string;
  type: GameEventType;
  severity: EventSeverity;
  title: string;
  detail?: string;
  timestamp: number;
}

export interface GameState {
  running: boolean;
  startedAt: number;
  elapsedMs: number;
  battleState: BattleState;

  // Hero meters
  shield: number; // 0..100 — the thing you defend
  focus: number; // 0..100 smoothed attention

  // Combo / streak
  combo: number; // consecutive focused seconds
  comboPeak: number;
  comboMultiplier: number;
  streakSeconds: number;
  bestStreakSeconds: number;

  // Breach lifecycle
  breachActive: boolean;
  breaches: number;
  corrupted: boolean;
  unverified: boolean;

  // Secondary systems
  hydration: number;
  postureScore: number;

  // Progression
  xp: number;
  level: number;

  // Companion
  companion: CompanionState;

  // Feed
  events: GameEvent[];

  // Aggregates for recap
  focusedMs: number;
  breachMs: number;
  afkMs: number;
  focusSum: number;
  focusSamples: number;
  timeline: number[]; // downsampled shield history for the recap chart
  breachMarks: number[]; // normalized 0..1 positions of breaches
}

// ---------------------------------------------------------------------------
// Session persistence
// ---------------------------------------------------------------------------

export type Rank = "S" | "A" | "B" | "C" | "D";

export interface SessionRecord {
  id: string;
  startedAt: number;
  endedAt: number;
  durationMs: number;
  goalMinutes: number;
  task: string;
  intensity: Intensity;

  shieldRetained: number;
  focusedRatio: number;
  breaches: number;
  comboPeak: number;
  bestStreakSeconds: number;
  hydrationCount: number;
  xpEarned: number;
  level: number;
  rank: Rank;
  corrupted: boolean;
  unverified: boolean;
  completed: boolean | null; // task-completion checkbox (null = unanswered)

  companionStage: CompanionStage;
  companionName: string;
  timeline: number[];
  breachMarks: number[];
}

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

export interface SessionConfig {
  task: string;
  goalMinutes: number;
  intensity: Intensity;
  detectObjects: boolean;
  detectPose: boolean;
  mirror: boolean;
  companionName: string;
}

export const DEFAULT_SESSION_CONFIG: SessionConfig = {
  task: "",
  goalMinutes: 25,
  intensity: "normal",
  detectObjects: true,
  detectPose: true,
  mirror: true,
  companionName: "AURA",
};
