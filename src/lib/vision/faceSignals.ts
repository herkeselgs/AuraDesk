/**
 * Pure geometry helpers that turn raw FaceLandmarker output into the head-pose
 * and framing signals the game cares about. No MediaPipe imports here on
 * purpose — this is testable math over plain landmark arrays.
 */
import type { BBox } from "../game/types";
import { clamp } from "./smoothing";

export interface Landmark {
  x: number;
  y: number;
  z: number;
}

export interface FaceSignals {
  present: boolean;
  /** Head yaw in degrees (+ turned one way, - the other). */
  yaw: number;
  /** Head pitch in degrees (+ looking down). */
  pitch: number;
  nose: { x: number; y: number };
  box: BBox | null;
}

// FaceMesh landmark indices we rely on.
const NOSE_TIP = 1;
const LEFT_EDGE = 234;
const RIGHT_EDGE = 454;
const FOREHEAD = 10;
const CHIN = 152;

const EMPTY: FaceSignals = {
  present: false,
  yaw: 0,
  pitch: 0,
  nose: { x: 0.5, y: 0.5 },
  box: null,
};

export function extractFaceSignals(landmarks: Landmark[] | undefined): FaceSignals {
  if (!landmarks || landmarks.length < 468) return EMPTY;

  const nose = landmarks[NOSE_TIP];
  const left = landmarks[LEFT_EDGE];
  const right = landmarks[RIGHT_EDGE];
  const top = landmarks[FOREHEAD];
  const bottom = landmarks[CHIN];

  // Yaw: nose sits between the two face edges. As the head turns, the nose
  // shifts toward one edge. The signed ratio is a robust, size-invariant proxy.
  const leftGap = Math.hypot(nose.x - left.x, nose.y - left.y);
  const rightGap = Math.hypot(right.x - nose.x, right.y - nose.y);
  const yawRatio = (rightGap - leftGap) / (rightGap + leftGap || 1);
  const yaw = clamp(yawRatio * 72, -90, 90);

  // Pitch: same idea vertically, forehead vs chin distance to the nose.
  const topGap = Math.hypot(nose.x - top.x, nose.y - top.y);
  const bottomGap = Math.hypot(bottom.x - nose.x, bottom.y - nose.y);
  const pitchRatio = (topGap - bottomGap) / (topGap + bottomGap || 1);
  const pitch = clamp(pitchRatio * 80, -90, 90);

  return {
    present: true,
    yaw,
    pitch,
    nose: { x: nose.x, y: nose.y },
    box: boundingBox(landmarks),
  };
}

function boundingBox(landmarks: Landmark[]): BBox {
  let minX = 1;
  let minY = 1;
  let maxX = 0;
  let maxY = 0;
  for (const p of landmarks) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  // Pad a touch so the reticle frames the whole head, not just the mesh.
  const padX = (maxX - minX) * 0.12;
  const padY = (maxY - minY) * 0.18;
  return {
    x: clamp(minX - padX, 0, 1),
    y: clamp(minY - padY, 0, 1),
    width: clamp(maxX - minX + padX * 2, 0, 1),
    height: clamp(maxY - minY + padY * 2, 0, 1),
  };
}
