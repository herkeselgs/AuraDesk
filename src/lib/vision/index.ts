import type { SignalSnapshot } from "../game/types";

export { VisionEngine } from "./visionEngine";
export type { VisionLoadProgress } from "./visionEngine";
export { SimulatedSignalSource } from "./simulatedSource";

/** A neutral snapshot for before any signal has arrived. */
export function emptySnapshot(now = 0): SignalSnapshot {
  return {
    timestamp: now,
    live: false,
    present: false,
    faceConfidence: 0,
    yaw: 0,
    pitch: 0,
    attention: 0,
    lookingAway: false,
    posture: "unknown",
    postureScore: 0,
    poseAvailable: false,
    motion: 0,
    phonePresent: false,
    phoneScore: 0,
    drinkPresent: false,
    objects: [],
    faceBox: null,
  };
}
