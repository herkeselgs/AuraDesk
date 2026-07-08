/**
 * GameEngine — the beating heart of AuraDesk.
 *
 * It consumes smoothed `SignalSnapshot`s and advances the game state over time:
 * focus score, XP/level, streaks, shield, hydration, posture, the companion's
 * mood, and the event feed. Everything is dt-based so behaviour is independent
 * of frame rate.
 *
 * The engine owns two things:
 *   - `state`  : the reactive GameState the UI renders (mutated in place, then
 *                cloned on commit by the store).
 *   - `mem`    : private edge/cooldown bookkeeping that must NOT leak into the
 *                serializable game state.
 */
import { resolveMood } from "./companion";
import {
  computeGrade,
  levelFromXp,
  rankFromGrade,
  stageFromLevel,
  TUNING,
} from "./scoring";
import type {
  EventSeverity,
  GameEvent,
  GameEventType,
  GameState,
  SessionConfig,
  SessionRecord,
  SignalSnapshot,
} from "./types";

let eventCounter = 0;
function nextEventId(): string {
  eventCounter += 1;
  return `evt_${Date.now().toString(36)}_${eventCounter}`;
}

function approach(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x));
}

interface EngineMemory {
  lookAwayMs: number;
  lookAwayCounted: boolean;
  awayMs: number;
  leftCounted: boolean;
  lastPhoneEventAt: number;
  wasPhone: boolean;
  drinkWasPresent: boolean;
  lastHydrationAt: number;
  postureLowMs: number;
  postureGoodMs: number;
  lastPostureWarnAt: number;
  lastPostureBonusAt: number;
  streakMilestoneIdx: number;
  lastLevel: number;
  lastStage: number;
  timelineAccumMs: number;
  lastTick: number;
  // Wall-clock timing so the session clock stays accurate even if the render
  // loop crawls (e.g. heavy CPU-only inference on a weak device).
  startPerf: number;
  pausedAccumMs: number;
  pauseStartedAt: number;
}

function createInitialState(config: SessionConfig): GameState {
  return {
    running: false,
    startedAt: 0,
    elapsedMs: 0,
    focusScore: 0,
    focusState: "idle",
    postureScore: 60,
    hydration: TUNING.hydrationStart,
    shield: 30,
    xp: 0,
    level: 1,
    streakSeconds: 0,
    bestStreakSeconds: 0,
    distractions: 0,
    hydrationCount: 0,
    awaySeconds: 0,
    companion: { mood: "idle", energy: 20, stage: 0, name: config.companionName },
    events: [],
    focusedMs: 0,
    awayMs: 0,
    distractedMs: 0,
    focusSum: 0,
    focusSamples: 0,
    peakFocus: 0,
    timeline: [],
  };
}

function createMemory(now: number): EngineMemory {
  return {
    lookAwayMs: 0,
    lookAwayCounted: false,
    awayMs: 0,
    leftCounted: false,
    lastPhoneEventAt: -Infinity,
    wasPhone: false,
    drinkWasPresent: false,
    lastHydrationAt: -Infinity,
    postureLowMs: 0,
    postureGoodMs: 0,
    lastPostureWarnAt: -Infinity,
    lastPostureBonusAt: -Infinity,
    streakMilestoneIdx: 0,
    lastLevel: 1,
    lastStage: 0,
    timelineAccumMs: 0,
    lastTick: now,
    startPerf: now,
    pausedAccumMs: 0,
    pauseStartedAt: 0,
  };
}

export class GameEngine {
  state: GameState;
  private mem: EngineMemory;

  constructor(private config: SessionConfig) {
    this.state = createInitialState(config);
    this.mem = createMemory(0);
  }

  start(now: number) {
    this.state = createInitialState(this.config);
    this.mem = createMemory(now);
    this.state.running = true;
    this.state.startedAt = Date.now();
    this.emit("session_start", "info", `${this.config.companionName} online`, "Focus run initiated");
  }

  stop() {
    this.state.running = false;
  }

  /** Record the start of a pause so paused time is excluded from the clock. */
  pause(now: number) {
    if (!this.mem.pauseStartedAt) this.mem.pauseStartedAt = now;
  }

  /** Resume from a pause; fold the paused span into the accumulator. */
  resume(now: number) {
    if (this.mem.pauseStartedAt) {
      this.mem.pausedAccumMs += now - this.mem.pauseStartedAt;
      this.mem.pauseStartedAt = 0;
    }
    this.mem.lastTick = now;
  }

  /** Advance the simulation. Returns the events created this tick (for FX). */
  tick(snap: SignalSnapshot, now: number): GameEvent[] {
    const s = this.state;
    if (!s.running) return [];

    const dt = clamp((now - this.mem.lastTick) / 1000, 0, 0.1);
    this.mem.lastTick = now;
    if (dt <= 0) return [];

    const created: GameEvent[] = [];
    const emit = (type: GameEventType, sev: EventSeverity, title: string, detail?: string) => {
      created.push(this.emit(type, sev, title, detail));
    };

    // Session clock is wall-clock based (minus paused time) so it stays accurate
    // regardless of how fast the render loop is actually running.
    s.elapsedMs = Math.max(0, now - this.mem.startPerf - this.mem.pausedAccumMs);

    const present = snap.present;
    const phone = snap.phonePresent;

    // -- Look-away / away accumulators -------------------------------------
    this.mem.lookAwayMs = present && snap.lookingAway ? this.mem.lookAwayMs + dt * 1000 : 0;
    if (this.mem.lookAwayMs === 0) this.mem.lookAwayCounted = false;
    this.mem.awayMs = !present ? this.mem.awayMs + dt * 1000 : 0;
    s.awaySeconds = this.mem.awayMs / 1000;

    // -- Focus score --------------------------------------------------------
    let target: number;
    if (!present) {
      target = 0;
    } else {
      target = snap.attention * 100;
      if (phone) target = Math.min(target, 22);
      if (snap.poseAvailable && snap.postureScore < 0.4) target -= 8;
      target = clamp(target, 0, 100);
    }
    const rate = target > s.focusScore ? TUNING.focusRiseRate : TUNING.focusFallRate;
    s.focusScore = clamp(approach(s.focusScore, target, rate, dt), 0, 100);

    // -- Focus state --------------------------------------------------------
    const sustainedLookAway = this.mem.lookAwayMs > TUNING.lookAwayGraceMs;
    if (!present) {
      s.focusState = "away";
    } else if (phone || sustainedLookAway) {
      s.focusState = "distracted";
    } else if (s.focusScore >= 50 && !snap.lookingAway) {
      s.focusState = "focused";
    } else {
      s.focusState = "idle";
    }

    // -- Aggregates ---------------------------------------------------------
    s.focusSum += s.focusScore;
    s.focusSamples += 1;
    s.peakFocus = Math.max(s.peakFocus, s.focusScore);
    if (s.focusState === "focused") s.focusedMs += dt * 1000;
    else if (s.focusState === "away") s.awayMs += dt * 1000;
    else if (s.focusState === "distracted") s.distractedMs += dt * 1000;

    // -- XP & streak --------------------------------------------------------
    if (s.focusState === "focused") {
      const streakMult = 1 + Math.min(s.streakSeconds / 300, 1) * 0.5;
      s.xp += (s.focusScore / 100) * TUNING.xpPerSecondFocused * streakMult * dt;
      s.streakSeconds += dt;
      s.bestStreakSeconds = Math.max(s.bestStreakSeconds, s.streakSeconds);
    } else {
      s.streakSeconds = 0;
      this.mem.streakMilestoneIdx = 0;
    }

    // Streak milestones.
    while (
      this.mem.streakMilestoneIdx < TUNING.streakMilestones.length &&
      s.streakSeconds >= TUNING.streakMilestones[this.mem.streakMilestoneIdx]
    ) {
      const secs = TUNING.streakMilestones[this.mem.streakMilestoneIdx];
      s.xp += TUNING.streakMilestoneXp;
      s.shield = clamp(s.shield + 15, 0, 100);
      emit("streak_milestone", "good", `${Math.round(secs / 60) || 1}m focus streak!`, `+${TUNING.streakMilestoneXp} XP`);
      this.mem.streakMilestoneIdx += 1;
    }

    // -- Shield -------------------------------------------------------------
    if (s.focusState === "focused") {
      s.shield = clamp(s.shield + TUNING.shieldRegenPerSecond * dt, 0, 100);
    } else if (!present) {
      s.shield = clamp(s.shield - TUNING.shieldAwayDrainPerSecond * dt, 0, 100);
    }

    // -- Hydration ----------------------------------------------------------
    s.hydration = clamp(s.hydration - TUNING.hydrationDecayPerSecond * dt, 0, 100);
    if (
      snap.drinkPresent &&
      !this.mem.drinkWasPresent &&
      now - this.mem.lastHydrationAt > TUNING.hydrationCooldownMs
    ) {
      s.hydration = clamp(s.hydration + TUNING.hydrationSipBonus, 0, 100);
      s.xp += TUNING.hydrationSipXp;
      s.hydrationCount += 1;
      this.mem.lastHydrationAt = now;
      emit("hydration", "good", "Hydration bonus", `+${TUNING.hydrationSipXp} XP · stay watered`);
    }
    this.mem.drinkWasPresent = snap.drinkPresent;

    // -- Posture ------------------------------------------------------------
    if (snap.poseAvailable) {
      s.postureScore = approach(s.postureScore, snap.postureScore * 100, 1.5, dt);
      if (snap.postureScore < TUNING.postureWarnBelow) {
        this.mem.postureLowMs += dt * 1000;
        this.mem.postureGoodMs = 0;
      } else {
        this.mem.postureGoodMs += dt * 1000;
        this.mem.postureLowMs = 0;
      }
      if (
        this.mem.postureLowMs > TUNING.postureWarnAfterMs &&
        now - this.mem.lastPostureWarnAt > TUNING.postureWarnCooldownMs
      ) {
        emit("posture_warning", "warn", "Posture check", "You're slouching — sit tall");
        this.mem.lastPostureWarnAt = now;
        this.mem.postureLowMs = 0;
      }
      if (
        this.mem.postureGoodMs > TUNING.postureBonusAboveMs &&
        now - this.mem.lastPostureBonusAt > TUNING.postureBonusAboveMs
      ) {
        s.xp += TUNING.postureBonusXp;
        emit("posture_bonus", "good", "Posture bonus", `+${TUNING.postureBonusXp} XP · great form`);
        this.mem.lastPostureBonusAt = now;
        this.mem.postureGoodMs = 0;
      }
    }

    // -- Distraction events -------------------------------------------------
    if (phone && !this.mem.wasPhone && now - this.mem.lastPhoneEventAt > TUNING.phoneEventCooldownMs) {
      s.distractions += 1;
      const absorbed = Math.min(s.shield, TUNING.shieldPhoneHit);
      s.shield = clamp(s.shield - TUNING.shieldPhoneHit, 0, 100);
      if (absorbed < TUNING.shieldPhoneHit) {
        s.focusScore = clamp(s.focusScore - (TUNING.shieldPhoneHit - absorbed) * 0.4, 0, 100);
      }
      this.mem.lastPhoneEventAt = now;
      emit("phone_detected", "danger", "Distraction attack!", "Phone detected — shield hit");
    }
    this.mem.wasPhone = phone;

    if (sustainedLookAway && !this.mem.lookAwayCounted) {
      s.distractions += 1;
      this.mem.lookAwayCounted = true;
      emit("looked_away", "warn", "Focus drifting", "Eyes off the work");
    }

    if (this.mem.awayMs > TUNING.awayEventAfterMs && !this.mem.leftCounted) {
      s.distractions += 1;
      this.mem.leftCounted = true;
      emit("left_desk", "warn", "Desk abandoned", `${this.config.companionName} is going dormant`);
    }
    if (present && this.mem.leftCounted) {
      this.mem.leftCounted = false;
      emit("returned", "good", "Welcome back", `${this.config.companionName} reawakens`);
    }

    // -- Companion ----------------------------------------------------------
    const energyTarget =
      s.focusState === "away"
        ? 0
        : s.focusState === "distracted"
          ? 40
          : s.focusState === "idle"
            ? 62
            : 100;
    const energyRate = energyTarget > s.companion.energy ? TUNING.energyRiseRate : TUNING.energyFallRate;
    s.companion.energy = clamp(approach(s.companion.energy, energyTarget, energyRate, dt), 0, 100);
    s.companion.mood = resolveMood({
      present,
      focusState: s.focusState,
      phonePresent: phone,
      energy: s.companion.energy,
      awaySeconds: s.awaySeconds,
    });

    // -- Level & evolution --------------------------------------------------
    const newLevel = levelFromXp(s.xp);
    if (newLevel > this.mem.lastLevel) {
      this.mem.lastLevel = newLevel;
      s.shield = clamp(s.shield + 10, 0, 100);
      emit("level_up", "good", `Level ${newLevel}`, `${this.config.companionName} grows stronger`);
    }
    s.level = newLevel;
    const newStage = stageFromLevel(newLevel);
    s.companion.stage = newStage;
    if (newStage > this.mem.lastStage) {
      this.mem.lastStage = newStage;
      emit("evolution", "good", "Evolution!", `${this.config.companionName} evolved`);
    }

    // -- Timeline sampling (1 Hz) ------------------------------------------
    this.mem.timelineAccumMs += dt * 1000;
    if (this.mem.timelineAccumMs >= 1000) {
      this.mem.timelineAccumMs -= 1000;
      s.timeline.push(Math.round(s.focusScore));
      if (s.timeline.length > 3600) s.timeline.shift();
    }

    return created;
  }

  finish(): SessionRecord {
    const s = this.state;
    const avgFocus = s.focusSamples > 0 ? s.focusSum / s.focusSamples : 0;
    const focusedRatio = s.elapsedMs > 0 ? clamp(s.focusedMs / s.elapsedMs, 0, 1) : 0;
    const durationMinutes = s.elapsedMs / 60000;
    const grade = computeGrade({ avgFocus, focusedRatio, distractions: s.distractions, durationMinutes });
    const rank = rankFromGrade(grade, durationMinutes);

    return {
      id: `run_${Date.now().toString(36)}`,
      startedAt: s.startedAt,
      endedAt: Date.now(),
      durationMs: s.elapsedMs,
      goalMinutes: this.config.goalMinutes,
      avgFocus: Math.round(avgFocus),
      peakFocus: Math.round(s.peakFocus),
      focusedRatio,
      distractions: s.distractions,
      hydrationCount: s.hydrationCount,
      bestStreakSeconds: Math.round(s.bestStreakSeconds),
      xpEarned: Math.round(s.xp),
      level: s.level,
      rank,
      companionStage: s.companion.stage,
      companionName: this.config.companionName,
      timeline: s.timeline.slice(),
    };
  }

  private emit(type: GameEventType, severity: EventSeverity, title: string, detail?: string): GameEvent {
    const event: GameEvent = { id: nextEventId(), type, severity, title, detail, timestamp: Date.now() };
    this.state.events.unshift(event);
    if (this.state.events.length > 40) this.state.events.pop();
    return event;
  }
}
