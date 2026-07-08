/**
 * Small signal-processing helpers. Raw CV output is noisy and jittery; these
 * primitives are what make AuraDesk feel stable instead of twitchy.
 */

/** Exponential moving average — the workhorse smoother for scalar signals. */
export class Ema {
  private value: number;
  private initialized = false;

  constructor(
    private readonly alpha: number,
    initial = 0,
  ) {
    this.value = initial;
  }

  push(x: number): number {
    if (!this.initialized) {
      this.value = x;
      this.initialized = true;
    } else {
      this.value = this.alpha * x + (1 - this.alpha) * this.value;
    }
    return this.value;
  }

  get(): number {
    return this.value;
  }

  reset(initial = 0) {
    this.value = initial;
    this.initialized = false;
  }
}

/**
 * Hysteresis gate: converts a noisy continuous signal into a stable boolean by
 * requiring it to hold above/below thresholds for a minimum dwell time. This is
 * what stops the companion mood (and alerts) from flickering frame-to-frame.
 */
export class HysteresisGate {
  private state: boolean;
  private since: number;

  constructor(
    private readonly onThreshold: number,
    private readonly offThreshold: number,
    private readonly dwellMs: number,
    initial = false,
    now = 0,
  ) {
    this.state = initial;
    this.since = now;
  }

  update(value: number, now: number): boolean {
    const wantsOn = this.state ? value > this.offThreshold : value > this.onThreshold;
    if (wantsOn !== this.state) {
      if (now - this.since >= this.dwellMs) {
        this.state = wantsOn;
        this.since = now;
      }
    } else {
      this.since = now;
    }
    return this.state;
  }

  get(): boolean {
    return this.state;
  }
}

/**
 * Tracks whether a detected object has been *persistently* seen. A single frame
 * of "phone detected" is likely noise; sustained detection is real. We decay a
 * confidence accumulator so brief dropouts don't reset it.
 */
export class Persistence {
  private acc = 0;

  constructor(
    private readonly riseRate: number,
    private readonly fallRate: number,
    private readonly trigger: number,
  ) {}

  update(detected: boolean, dt: number): { value: number; active: boolean } {
    const rate = detected ? this.riseRate : -this.fallRate;
    this.acc = clamp(this.acc + rate * dt, 0, 1.4);
    return { value: clamp(this.acc, 0, 1), active: this.acc >= this.trigger };
  }

  reset() {
    this.acc = 0;
  }
}

export function clamp(x: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, x));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Maps a value from one range to another, clamped to the output range. */
export function mapRange(
  x: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
): number {
  const t = clamp((x - inMin) / (inMax - inMin), 0, 1);
  return lerp(outMin, outMax, t);
}
