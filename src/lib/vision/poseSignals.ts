/**
 * Posture estimation from PoseLandmarker output. Two cheap, reliable cues:
 *   1. Shoulder levelness  — a tilted shoulder line reads as leaning/slumping.
 *   2. Head-over-shoulders  — the vertical gap between head and shoulder line
 *      collapses when you slouch forward/down toward the desk.
 *
 * We only trust the estimate when the relevant joints are actually visible.
 */
import type { PostureState } from "../game/types";
import { clamp, mapRange } from "./smoothing";

export interface PoseLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export interface PostureSignals {
  available: boolean;
  score: number; // 0..1, 1 = upright & aligned
  state: PostureState;
}

const NOSE = 0;
const LEFT_SHOULDER = 11;
const RIGHT_SHOULDER = 12;
const VIS_MIN = 0.5;

const EMPTY: PostureSignals = { available: false, score: 0, state: "unknown" };

export function extractPostureSignals(landmarks: PoseLandmark[] | undefined): PostureSignals {
  if (!landmarks || landmarks.length < 33) return EMPTY;

  const nose = landmarks[NOSE];
  const ls = landmarks[LEFT_SHOULDER];
  const rs = landmarks[RIGHT_SHOULDER];

  const visible =
    (nose.visibility ?? 0) > VIS_MIN &&
    (ls.visibility ?? 0) > VIS_MIN &&
    (rs.visibility ?? 0) > VIS_MIN;
  if (!visible) return EMPTY;

  const shoulderY = (ls.y + rs.y) / 2;
  const shoulderWidth = Math.abs(ls.x - rs.x) || 0.001;

  // Tilt normalized by shoulder width so it's scale-invariant.
  const tilt = Math.abs(ls.y - rs.y) / shoulderWidth;
  const tiltScore = mapRange(tilt, 0.28, 0.05, 0, 1); // less tilt -> higher

  // Vertical head gap normalized by shoulder width. Upright sitting keeps the
  // head well above the shoulder line; slouching collapses it.
  const headGap = (shoulderY - nose.y) / shoulderWidth;
  const gapScore = mapRange(headGap, 0.35, 0.75, 0, 1);

  const score = clamp(0.62 * gapScore + 0.38 * tiltScore, 0, 1);
  const state: PostureState = score >= 0.5 ? "good" : "slouching";

  return { available: true, score, state };
}
