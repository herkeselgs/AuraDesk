/**
 * Shared type contracts for AuraDesk.
 *
 * These types form the boundary between the three main layers:
 *   vision  -> produces `SignalSnapshot`
 *   game    -> consumes snapshots, produces `GameState` + `GameEvent`s
 *   ui      -> renders `GameState` / `SignalSnapshot`
 *
 * Keeping this contract explicit is what lets the game engine stay a pure
 * function of "signals in, state out" — and lets us swap the real webcam
 * signal source for a simulated one without touching game logic.
 */

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------

/** Axis-aligned box in normalized [0..1] video coordinates. */
export interface BBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Normalized 2D point in [0..1] video coordinates. */
export interface Point2D {
  x: number;
  y: number;
}

// ---------------------------------------------------------------------------
// Vision output
// ---------------------------------------------------------------------------

export type ObjectKind = "phone" | "drink" | "work" | "other";

export interface DetectedObject {
  /** Raw category id from the detector (e.g. "cell phone"). */
  category: string;
  /** Friendly display label. */
  label: string;
  score: number;
  box: BBox;
  kind: ObjectKind;
}

export type PostureState = "good" | "slouching" | "unknown";

/**
 * A single fused, smoothed snapshot of everything the vision engine currently
 * believes about the scene. Emitted on every animation frame; individual
 * detectors update it at their own cadence.
 */
export interface SignalSnapshot {
  timestamp: number;
  /** Whether a live camera signal source is driving this snapshot. */
  live: boolean;

  // Presence & attention
  present: boolean;
  faceConfidence: number;
  /** Head yaw in degrees (+ looking to their right). */
  yaw: number;
  /** Head pitch in degrees (+ looking down). */
  pitch: number;
  /** 0..1 smoothed estimate that the user is attending to the screen. */
  attention: number;
  lookingAway: boolean;

  // Posture
  posture: PostureState;
  /** 0..1, 1 = upright & aligned. */
  postureScore: number;
  poseAvailable: boolean;

  // Motion / fidget
  /** 0..1 normalized movement estimate. */
  motion: number;

  // Objects
  phonePresent: boolean;
  phoneScore: number;
  drinkPresent: boolean;
  objects: DetectedObject[];

  // Overlay geometry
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
  | "alert"
  | "sleeping";

/** Evolution stages the companion progresses through as the user levels up. */
export type CompanionStage = 0 | 1 | 2 | 3;

export interface CompanionState {
  mood: CompanionMood;
  /** 0..100 — drains when away/distracted, charges when focused. */
  energy: number;
  stage: CompanionStage;
  name: string;
}

// ---------------------------------------------------------------------------
// Game state & events
// ---------------------------------------------------------------------------

export type FocusState = "focused" | "distracted" | "away" | "idle";

export type GameEventType =
  | "phone_detected"
  | "looked_away"
  | "left_desk"
  | "returned"
  | "hydration"
  | "posture_warning"
  | "posture_bonus"
  | "streak_milestone"
  | "level_up"
  | "evolution"
  | "session_start";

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

  // Live scores
  focusScore: number; // 0..100 smoothed
  focusState: FocusState;
  postureScore: number; // 0..100 smoothed
  hydration: number; // 0..100
  shield: number; // 0..100 — soaks distraction hits

  // Progression
  xp: number;
  level: number;
  streakSeconds: number;
  bestStreakSeconds: number;

  // Counters
  distractions: number;
  hydrationCount: number;
  awaySeconds: number;

  // Companion
  companion: CompanionState;

  // Feed
  events: GameEvent[];

  // Aggregates for the results screen
  focusedMs: number;
  awayMs: number;
  distractedMs: number;
  focusSum: number;
  focusSamples: number;
  peakFocus: number;
  timeline: number[]; // downsampled focus history for the recap chart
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
  avgFocus: number;
  peakFocus: number;
  focusedRatio: number; // 0..1 share of time focused
  distractions: number;
  hydrationCount: number;
  bestStreakSeconds: number;
  xpEarned: number;
  level: number;
  rank: Rank;
  companionStage: CompanionStage;
  companionName: string;
  timeline: number[];
}

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

export interface SessionConfig {
  goalMinutes: number;
  detectObjects: boolean;
  detectPose: boolean;
  mirror: boolean;
  companionName: string;
}

export const DEFAULT_SESSION_CONFIG: SessionConfig = {
  goalMinutes: 25,
  detectObjects: true,
  detectPose: true,
  mirror: true,
  companionName: "AURA",
};
