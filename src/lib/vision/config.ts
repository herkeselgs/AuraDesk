/**
 * Vision engine configuration: asset locations and tunables.
 *
 * Models and the WASM runtime are self-hosted under /public so the app has no
 * hard runtime dependency on a third-party CDN. `NEXT_PUBLIC_MEDIAPIPE_CDN` can
 * override the base if you'd rather stream them from jsDelivr.
 */

const CDN = process.env.NEXT_PUBLIC_MEDIAPIPE_CDN;

export const VISION_ASSETS = {
  wasmBase: CDN ? `${CDN}/wasm` : "/mediapipe/wasm",
  faceModel: "/models/face_landmarker.task",
  poseModel: "/models/pose_landmarker_lite.task",
  objectModel: "/models/efficientdet_lite0.tflite",
};

/** How often each detector runs, in milliseconds. Staggering keeps 3 models
 *  from saturating a single frame budget. Face drives the core focus signal so
 *  it runs hot; pose and objects are throttled hard. */
export const DETECTOR_INTERVALS = {
  face: 0, // every frame
  pose: 450,
  object: 750,
};

/** Confidence floors for object detection categories we care about. */
export const OBJECT_THRESHOLDS = {
  phone: 0.35,
  drink: 0.3,
  work: 0.3,
};

/** COCO categories mapped to the object "kinds" the game reasons about. */
export const OBJECT_KIND_MAP: Record<string, { kind: "phone" | "drink" | "work"; label: string }> = {
  "cell phone": { kind: "phone", label: "Phone" },
  bottle: { kind: "drink", label: "Bottle" },
  cup: { kind: "drink", label: "Cup" },
  "wine glass": { kind: "drink", label: "Glass" },
  laptop: { kind: "work", label: "Laptop" },
  keyboard: { kind: "work", label: "Keyboard" },
  mouse: { kind: "work", label: "Mouse" },
  book: { kind: "work", label: "Book" },
  tv: { kind: "work", label: "Monitor" },
};

/** Attention model: yaw/pitch (deg) beyond these read as "looking away". */
export const ATTENTION = {
  yawSoft: 18,
  yawHard: 34,
  pitchSoft: 16,
  pitchHard: 30,
};
