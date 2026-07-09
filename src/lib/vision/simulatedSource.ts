/**
 * A scripted signal source. It fabricates a plausible Focus Battle so the whole
 * experience can be shown "alive" without a camera — used for the landing-page
 * preview and the no-camera fallback.
 *
 * The ~44s loop deliberately choreographs the headline beats: a rising combo,
 * a PHONE BREACH (the money shot), a recovery, a hydration sip, and a brief AFK
 * — so a demo always shows the redesigned product in one take.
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
    const cycle = t % 44;
    const wobble = Math.sin(t * 1.6) * 0.5 + Math.sin(t * 0.6) * 0.5;

    let present = true;
    let attention = 0.92 + Math.sin(t * 0.9) * 0.06;
    let yaw = wobble * 5;
    let pitch = Math.sin(t * 0.5) * 3;
    let phonePresent = false;
    let drinkPresent = false;
    let postureScore = 0.82 + Math.sin(t * 0.4) * 0.1;

    if (cycle >= 13 && cycle < 15.5) {
      // drift — glance away
      attention = 0.34;
      yaw = 30;
    } else if (cycle >= 19 && cycle < 25) {
      // PHONE BREACH — the headline moment
      phonePresent = true;
      attention = 0.36;
      pitch = 24;
    } else if (cycle >= 25 && cycle < 29) {
      // recovery — settling back in
      attention = 0.6 + (cycle - 25) * 0.08;
    } else if (cycle >= 30 && cycle < 33) {
      // hydration sip
      drinkPresent = true;
      attention = 0.7;
    } else if (cycle >= 37 && cycle < 40) {
      // brief AFK — left the desk
      present = false;
    } else if (cycle >= 40.5 && cycle < 42) {
      postureScore = 0.34; // slouch
    }

    attention = clamp01(attention);
    postureScore = clamp01(postureScore);
    const lookingAway = present && attention < 0.5;

    return {
      timestamp: now,
      live: false,
      present,
      faceConfidence: present ? 0.92 : 0,
      yaw,
      pitch,
      attention: present ? attention : 0,
      lookingAway,
      posture: postureScore >= 0.5 ? "good" : "slouching",
      postureScore,
      poseAvailable: present,
      motion: 0.15 + Math.abs(wobble) * 0.1,
      phonePresent,
      phoneScore: phonePresent ? 0.74 : 0,
      drinkPresent,
      objects: buildObjects(phonePresent, drinkPresent),
      faceBox: present
        ? { x: 0.34 + yaw * 0.002, y: 0.2 + pitch * 0.002, width: 0.32, height: 0.42 }
        : null,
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
      score: 0.76,
      box: { x: 0.6, y: 0.52, width: 0.15, height: 0.24 },
    });
  }
  if (drink) {
    objects.push({
      category: "bottle",
      label: "Bottle",
      kind: "drink",
      score: 0.62,
      box: { x: 0.13, y: 0.5, width: 0.1, height: 0.3 },
    });
  }
  return objects;
}

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}
