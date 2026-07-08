/**
 * A scripted signal source. It fabricates plausible, gently varying snapshots so
 * the HUD can be shown "alive" without a camera — used for the landing-page
 * preview and as a graceful fallback when webcam access is unavailable.
 *
 * It intentionally choreographs the highlight moments (a phone distraction, a
 * hydration sip, a look-away) on a loop so a demo always shows the good stuff.
 */
import type { SignalSnapshot } from "../game/types";

export class SimulatedSignalSource {
  private start = 0;

  reset(now: number) {
    this.start = now;
  }

  update(now: number): SignalSnapshot {
    if (!this.start) this.start = now;
    const t = (now - this.start) / 1000;

    // A ~40s narrative loop.
    const cycle = t % 40;
    const wobble = Math.sin(t * 1.7) * 0.5 + Math.sin(t * 0.6) * 0.5;

    let present = true;
    let attention = 0.9 + Math.sin(t * 0.9) * 0.08;
    let yaw = wobble * 6;
    let pitch = Math.sin(t * 0.5) * 4;
    let phonePresent = false;
    let drinkPresent = false;
    let postureScore = 0.82 + Math.sin(t * 0.4) * 0.1;

    if (cycle > 10 && cycle < 13) {
      // glance away
      attention = 0.35;
      yaw = 30;
    } else if (cycle > 18 && cycle < 23) {
      // phone distraction
      phonePresent = true;
      attention = 0.42;
      pitch = 22;
    } else if (cycle > 27 && cycle < 31) {
      // hydration
      drinkPresent = true;
      attention = 0.7;
    } else if (cycle > 34 && cycle < 37) {
      // brief slouch
      postureScore = 0.36;
    }

    attention = clamp01(attention);
    postureScore = clamp01(postureScore);
    const lookingAway = attention < 0.5;

    return {
      timestamp: now,
      live: false,
      present,
      faceConfidence: present ? 0.92 : 0,
      yaw,
      pitch,
      attention,
      lookingAway,
      posture: postureScore >= 0.5 ? "good" : "slouching",
      postureScore,
      poseAvailable: true,
      motion: 0.15 + Math.abs(wobble) * 0.1,
      phonePresent,
      phoneScore: phonePresent ? 0.72 : 0,
      drinkPresent,
      objects: buildObjects(phonePresent, drinkPresent),
      faceBox: {
        x: 0.34 + yaw * 0.002,
        y: 0.2 + pitch * 0.002,
        width: 0.32,
        height: 0.42,
      },
    };
  }
}

function buildObjects(phone: boolean, drink: boolean): SignalSnapshot["objects"] {
  const objects: SignalSnapshot["objects"] = [];
  if (phone) {
    objects.push({
      category: "cell phone",
      label: "Phone",
      kind: "phone",
      score: 0.74,
      box: { x: 0.62, y: 0.55, width: 0.14, height: 0.22 },
    });
  }
  if (drink) {
    objects.push({
      category: "bottle",
      label: "Bottle",
      kind: "drink",
      score: 0.61,
      box: { x: 0.14, y: 0.5, width: 0.1, height: 0.3 },
    });
  }
  return objects;
}

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}
