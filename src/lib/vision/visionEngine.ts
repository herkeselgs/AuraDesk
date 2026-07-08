/**
 * VisionEngine — orchestrates the three MediaPipe models and fuses their output
 * into a single smoothed `SignalSnapshot` per frame.
 *
 * Design notes:
 *  - Detectors run on a *staggered* schedule (face hot, pose/object throttled)
 *    so three models never contend for the same frame budget.
 *  - All emitted signals are smoothed (EMA) and de-flickered (hysteresis /
 *    persistence) here, so downstream game logic can treat them as stable.
 *  - Loading is best-effort and degrades gracefully: if the object or pose
 *    model fails, the engine keeps running with whatever loaded.
 */
import {
  FilesetResolver,
  FaceLandmarker,
  PoseLandmarker,
  ObjectDetector,
} from "@mediapipe/tasks-vision";
import type { SessionConfig, SignalSnapshot } from "../game/types";
import { ATTENTION, DETECTOR_INTERVALS, VISION_ASSETS } from "./config";
import { extractFaceSignals } from "./faceSignals";
import { extractPostureSignals } from "./poseSignals";
import { mapDetections, type RawDetection } from "./objectSignals";
import { clamp, Ema, HysteresisGate, Persistence } from "./smoothing";

export interface VisionLoadProgress {
  face: boolean;
  pose: boolean;
  object: boolean;
}

export class VisionEngine {
  private fileset: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>> | null = null;
  private face: FaceLandmarker | null = null;
  private pose: PoseLandmarker | null = null;
  private object: ObjectDetector | null = null;

  // Raw detector state, refreshed at each detector's own cadence.
  private faceLandmarks: { x: number; y: number; z: number }[] | undefined;
  private poseLandmarks: { x: number; y: number; z: number; visibility?: number }[] | undefined;
  private objects: RawDetection[] = [];

  // Timestamp guards — MediaPipe VIDEO mode needs strictly increasing ts.
  private ts = { face: 0, pose: 0, object: 0 };
  private lastPoseAt = 0;
  private lastObjectAt = 0;
  private lastUpdate = 0;
  private lastNose: { x: number; y: number } | null = null;

  // Smoothers / gates (constructed on init).
  private attentionEma = new Ema(0.25);
  private postureEma = new Ema(0.08, 0.6);
  private motionEma = new Ema(0.2);
  private presenceGate = new HysteresisGate(0.5, 0.5, 350);
  private attentiveGate = new HysteresisGate(0.55, 0.4, 260, true);
  private phonePersist = new Persistence(2.2, 1.1, 0.55);
  private drinkPersist = new Persistence(1.6, 0.6, 0.4);

  private disposed = false;

  async init(config: SessionConfig, onProgress?: (p: VisionLoadProgress) => void): Promise<void> {
    const progress: VisionLoadProgress = { face: false, pose: false, object: false };
    this.fileset = await FilesetResolver.forVisionTasks(VISION_ASSETS.wasmBase);

    // Face landmarker is required — the core focus signal depends on it.
    this.face = await this.createFace(this.fileset);
    progress.face = true;
    onProgress?.({ ...progress });

    if (config.detectPose) {
      try {
        this.pose = await this.createPose(this.fileset);
        progress.pose = true;
      } catch (err) {
        console.warn("[vision] pose model failed to load, continuing without it", err);
      }
      onProgress?.({ ...progress });
    }

    if (config.detectObjects) {
      try {
        this.object = await this.createObject(this.fileset);
        progress.object = true;
      } catch (err) {
        console.warn("[vision] object model failed to load, continuing without it", err);
      }
      onProgress?.({ ...progress });
    }
  }

  /** Run due detectors and return a fused snapshot. Call once per frame. */
  update(video: HTMLVideoElement, now: number): SignalSnapshot {
    const dt = this.lastUpdate ? clamp((now - this.lastUpdate) / 1000, 0.001, 0.25) : 0.016;
    this.lastUpdate = now;

    const ready = video.readyState >= 2 && video.videoWidth > 0;
    if (ready) {
      this.runFace(video, now);

      // Run at most one heavy detector per frame so pose + object never stack
      // onto the same frame budget. Whichever is more overdue wins.
      const poseOver = this.pose ? now - this.lastPoseAt - DETECTOR_INTERVALS.pose : -Infinity;
      const objOver = this.object ? now - this.lastObjectAt - DETECTOR_INTERVALS.object : -Infinity;
      if (poseOver >= 0 && poseOver >= objOver) {
        this.lastPoseAt = now;
        this.runPose(video, now);
      } else if (objOver >= 0) {
        this.lastObjectAt = now;
        this.runObject(video, now);
      }
    }

    return this.fuse(now, dt, video);
  }

  dispose() {
    this.disposed = true;
    this.face?.close();
    this.pose?.close();
    this.object?.close();
    this.face = this.pose = this.object = null;
  }

  // -- detector runs ---------------------------------------------------------

  private runFace(video: HTMLVideoElement, now: number) {
    if (!this.face) return;
    try {
      const res = this.face.detectForVideo(video, this.nextTs("face", now));
      this.faceLandmarks = res.faceLandmarks?.[0];
    } catch {
      /* transient frame errors are non-fatal */
    }
  }

  private runPose(video: HTMLVideoElement, now: number) {
    if (!this.pose) return;
    try {
      const res = this.pose.detectForVideo(video, this.nextTs("pose", now));
      this.poseLandmarks = res.landmarks?.[0];
    } catch {
      /* ignore */
    }
  }

  private runObject(video: HTMLVideoElement, now: number) {
    if (!this.object) return;
    try {
      const res = this.object.detectForVideo(video, this.nextTs("object", now));
      this.objects = (res.detections ?? []) as unknown as RawDetection[];
    } catch {
      /* ignore */
    }
  }

  // -- fusion ----------------------------------------------------------------

  private fuse(now: number, dt: number, video: HTMLVideoElement): SignalSnapshot {
    const face = extractFaceSignals(this.faceLandmarks);
    const present = this.presenceGate.update(face.present ? 1 : 0, now);

    // Attention from head pose. Both axes must be within range to count.
    const yawFactor = 1 - smoothstep(ATTENTION.yawSoft, ATTENTION.yawHard, Math.abs(face.yaw));
    const pitchFactor = 1 - smoothstep(ATTENTION.pitchSoft, ATTENTION.pitchHard, Math.abs(face.pitch));
    const attentionRaw = present ? Math.min(yawFactor, pitchFactor) : 0;
    const attention = this.attentionEma.push(attentionRaw);
    const attentive = this.attentiveGate.update(attention, now);
    const lookingAway = present && !attentive;

    // Motion / fidget from nose displacement.
    let motion = this.motionEma.get();
    if (present && face.present) {
      if (this.lastNose) {
        const d = Math.hypot(face.nose.x - this.lastNose.x, face.nose.y - this.lastNose.y);
        motion = this.motionEma.push(clamp((d / dt) * 2.4, 0, 1));
      }
      this.lastNose = face.nose;
    } else {
      motion = this.motionEma.push(0);
      this.lastNose = null;
    }

    // Posture.
    const posture = extractPostureSignals(this.poseLandmarks);
    let postureScore = this.postureEma.get();
    if (posture.available) postureScore = this.postureEma.push(posture.score);
    const poseAvailable = posture.available && present;

    // Objects.
    const mapped = mapDetections(this.objects, video.videoWidth, video.videoHeight);
    const phoneRaw = mapped.find((o) => o.kind === "phone");
    const drinkRaw = mapped.find((o) => o.kind === "drink");
    const phone = this.phonePersist.update(!!phoneRaw, dt);
    const drink = this.drinkPersist.update(!!drinkRaw, dt);

    return {
      timestamp: now,
      live: true,
      present,
      faceConfidence: present ? clamp(0.6 + attention * 0.4, 0, 1) : 0,
      yaw: face.yaw,
      pitch: face.pitch,
      attention,
      lookingAway,
      posture: poseAvailable ? (postureScore >= 0.5 ? "good" : "slouching") : "unknown",
      postureScore: poseAvailable ? postureScore : 0,
      poseAvailable,
      motion,
      phonePresent: phone.active,
      phoneScore: phoneRaw?.score ?? phone.value,
      drinkPresent: drink.active,
      objects: mapped,
      faceBox: present ? face.box : null,
    };
  }

  // -- model factories -------------------------------------------------------

  private nextTs(key: "face" | "pose" | "object", now: number): number {
    const next = Math.max(Math.floor(now), this.ts[key] + 1);
    this.ts[key] = next;
    return next;
  }

  private async createFace(fs: NonNullable<typeof this.fileset>) {
    return withDelegate((delegate) =>
      FaceLandmarker.createFromOptions(fs, {
        baseOptions: { modelAssetPath: VISION_ASSETS.faceModel, delegate },
        runningMode: "VIDEO",
        numFaces: 1,
        minFaceDetectionConfidence: 0.4,
        minTrackingConfidence: 0.4,
        minFacePresenceConfidence: 0.4,
      }),
    );
  }

  private async createPose(fs: NonNullable<typeof this.fileset>) {
    return withDelegate((delegate) =>
      PoseLandmarker.createFromOptions(fs, {
        baseOptions: { modelAssetPath: VISION_ASSETS.poseModel, delegate },
        runningMode: "VIDEO",
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
      }),
    );
  }

  private async createObject(fs: NonNullable<typeof this.fileset>) {
    return withDelegate((delegate) =>
      ObjectDetector.createFromOptions(fs, {
        baseOptions: { modelAssetPath: VISION_ASSETS.objectModel, delegate },
        runningMode: "VIDEO",
        scoreThreshold: 0.28,
        maxResults: 8,
      }),
    );
  }
}

/** Try GPU first (fast), fall back to CPU if the WebGL delegate is unavailable. */
async function withDelegate<T>(create: (d: "GPU" | "CPU") => Promise<T>): Promise<T> {
  try {
    return await create("GPU");
  } catch (err) {
    console.warn("[vision] GPU delegate unavailable, falling back to CPU", err);
    return create("CPU");
  }
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}
