/**
 * GameEngine — the Focus Battle.
 *
 * Consumes smoothed `SignalSnapshot`s and drives a single battle state machine:
 *   charging -> focused / drifting / breach / afk / recovering / corrupted
 *
 * The defining mechanic is the BREACH: while a phone is detected the run enters
 * `breach`, a monster attacks, and the shield drains continuously until the
 * phone is gone for `breachClearMs`. This is deliberately sticky and central —
 * distraction is meant to feel costly, not cosmetic.
 *
 * Timing is wall-clock based (minus paused time) so the session clock stays
 * honest even if the render loop crawls or the tab was hidden.
 */
import { resolveMood } from "./companion";
import {
  comboMultiplier,
  computeGrade,
  INTENSITY,
  levelFromXp,
  rankFromGrade,
  stageFromLevel,
  TUNING,
} from "./scoring";
import type {
  BattleState,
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
  lastTick: number;
  startPerf: number;
  pausedAccumMs: number;
  pauseStartedAt: number;
  chargeUntil: number;

  // breach
  breachStartAt: number;
  breachShieldAtStart: number;
  phoneGoneSince: number;
  lastBreachEndAt: number;
  breachStartsMs: number[];

  // afk
  awayMs: number;
  afkActive: boolean;
  recoveryUntil: number;

  // drift
  driftMs: number;
  driftCounted: boolean;

  // milestones
  comboMilestoneIdx: number;
  streakMilestoneIdx: number;
  lastLevel: number;
  lastStage: number;

  // secondary
  drinkWasPresent: boolean;
  lastHydrationAt: number;
  hydrationCount: number;
  postureLowMs: number;
  lastPostureWarnAt: number;

  timelineAccumMs: number;
}

function createInitialState(config: SessionConfig): GameState {
  return {
    running: false,
    startedAt: 0,
    elapsedMs: 0,
    battleState: "charging",
    shield: 8,
    focus: 0,
    combo: 0,
    comboPeak: 0,
    comboMultiplier: 1,
    streakSeconds: 0,
    bestStreakSeconds: 0,
    breachActive: false,
    breaches: 0,
    corrupted: false,
    unverified: false,
    hydration: TUNING.hydrationStart,
    postureScore: 60,
    xp: 0,
    level: 1,
    companion: { mood: "charging", energy: 40, stage: 0, name: config.companionName },
    events: [],
    focusedMs: 0,
    breachMs: 0,
    afkMs: 0,
    focusSum: 0,
    focusSamples: 0,
    timeline: [],
    breachMarks: [],
  };
}

function createMemory(now: number): EngineMemory {
  return {
    lastTick: now,
    startPerf: now,
    pausedAccumMs: 0,
    pauseStartedAt: 0,
    chargeUntil: now + TUNING.chargeMs,
    breachStartAt: 0,
    breachShieldAtStart: 0,
    phoneGoneSince: 0,
    lastBreachEndAt: -Infinity,
    breachStartsMs: [],
    awayMs: 0,
    afkActive: false,
    recoveryUntil: 0,
    driftMs: 0,
    driftCounted: false,
    comboMilestoneIdx: 0,
    streakMilestoneIdx: 0,
    lastLevel: 1,
    lastStage: 0,
    drinkWasPresent: false,
    lastHydrationAt: -Infinity,
    hydrationCount: 0,
    postureLowMs: 0,
    lastPostureWarnAt: -Infinity,
    timelineAccumMs: 0,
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
    this.emit("battle_start", "info", "BATTLE START", "Defend your focus");
  }

  stop() {
    this.state.running = false;
  }

  pause(now: number) {
    if (!this.mem.pauseStartedAt) this.mem.pauseStartedAt = now;
  }

  resume(now: number) {
    if (this.mem.pauseStartedAt) {
      this.mem.pausedAccumMs += now - this.mem.pauseStartedAt;
      this.mem.pauseStartedAt = 0;
    }
    this.mem.lastTick = now;
  }

  /** Flag the run as unverified (tab was hidden — tracking couldn't be trusted). */
  markUnverified() {
    this.state.unverified = true;
  }

  tick(snap: SignalSnapshot, now: number): GameEvent[] {
    const s = this.state;
    if (!s.running) return [];
    const dt = clamp((now - this.mem.lastTick) / 1000, 0, 0.1);
    this.mem.lastTick = now;
    if (dt <= 0) return [];

    const created: GameEvent[] = [];
    const emit = (type: GameEventType, sev: EventSeverity, title: string, detail?: string) =>
      created.push(this.emit(type, sev, title, detail));

    s.elapsedMs = Math.max(0, now - this.mem.startPerf - this.mem.pausedAccumMs);
    const intensity = INTENSITY[this.config.intensity];
    const inCharge = now < this.mem.chargeUntil;
    const present = snap.present;
    const phone = snap.phonePresent;

    // -- Breach lifecycle ---------------------------------------------------
    if (phone && !inCharge) {
      this.mem.phoneGoneSince = 0;
      if (!s.breachActive && now - this.mem.lastBreachEndAt > TUNING.breachCooldownMs) {
        s.breachActive = true;
        s.breaches += 1;
        s.combo = 0;
        this.mem.comboMilestoneIdx = 0;
        this.mem.breachStartAt = now;
        this.mem.breachShieldAtStart = s.shield;
        this.mem.breachStartsMs.push(s.elapsedMs);
        emit("breach_start", "danger", "DISTRACTION BREACH", "Phone detected — put it down!");
      }
    } else if (s.breachActive) {
      if (!this.mem.phoneGoneSince) this.mem.phoneGoneSince = now;
      if (now - this.mem.phoneGoneSince >= TUNING.breachClearMs) {
        s.breachActive = false;
        this.mem.lastBreachEndAt = now;
        this.mem.recoveryUntil = now + TUNING.recoveryMs;
        const lost = Math.max(0, Math.round(this.mem.breachShieldAtStart - s.shield));
        emit("breach_cleared", "good", "Breach repelled", `Shield -${lost} · stabilizing`);
      }
    }

    // -- AFK ----------------------------------------------------------------
    this.mem.awayMs = !present ? this.mem.awayMs + dt * 1000 : 0;
    const afk = !present && this.mem.awayMs > TUNING.afkAfterMs && !inCharge;
    if (afk && !this.mem.afkActive) {
      this.mem.afkActive = true;
      if (intensity.afkBreaksCombo) {
        s.combo = 0;
        this.mem.comboMilestoneIdx = 0;
      }
      emit("afk_danger", "warn", "AFK — DESK ABANDONED", `${this.config.companionName} is going dormant`);
    }
    if (present && this.mem.afkActive) {
      this.mem.afkActive = false;
      this.mem.recoveryUntil = now + TUNING.recoveryMs;
      emit("afk_recovered", "good", "Back in the fight", "Stabilizing…");
    }

    // -- Drift --------------------------------------------------------------
    this.mem.driftMs = present && snap.lookingAway ? this.mem.driftMs + dt * 1000 : 0;
    const drifting = present && this.mem.driftMs > TUNING.driftGraceMs && !phone;
    if (drifting && !this.mem.driftCounted) {
      this.mem.driftCounted = true;
      emit("drift_warning", "warn", "Focus drifting", "Eyes back on the task");
    }
    if (this.mem.driftMs === 0) this.mem.driftCounted = false;

    // -- Focus meter --------------------------------------------------------
    let focusTarget = 0;
    if (present) {
      focusTarget = snap.attention * 100;
      if (phone) focusTarget = Math.min(focusTarget, 18);
    }
    const fr = focusTarget > s.focus ? TUNING.focusRise : TUNING.focusFall;
    s.focus = clamp(approach(s.focus, focusTarget, fr, dt), 0, 100);

    // -- Resolve behaviour state -------------------------------------------
    let behavior: BattleState;
    if (inCharge) behavior = "charging";
    else if (s.breachActive) behavior = "breach";
    else if (afk) behavior = "afk";
    else if (now < this.mem.recoveryUntil) behavior = "recovering";
    else if (drifting) behavior = "drifting";
    else if (present) behavior = "focused";
    else behavior = "drifting"; // brief absence, not yet AFK

    // -- Shield -------------------------------------------------------------
    if (inCharge) {
      s.shield = approach(s.shield, TUNING.shieldMax, 3.6, dt);
    } else {
      const mult = comboMultiplier(s.combo);
      let delta = 0;
      switch (behavior) {
        case "breach":
          delta = -intensity.breachDrainPerSecond;
          break;
        case "afk":
          delta = -intensity.afkDrainPerSecond;
          break;
        case "drifting":
          delta = -intensity.driftDrainPerSecond;
          break;
        case "recovering":
          delta = intensity.recoveryRegenPerSecond;
          break;
        case "focused":
          delta = intensity.shieldRegenPerSecond * (0.6 + 0.4 * mult);
          break;
      }
      s.shield = clamp(s.shield + delta * dt, 0, TUNING.shieldMax);
      if (s.shield <= 0 && !s.corrupted) {
        s.corrupted = true;
        emit("corruption", "danger", "SHIELD CORRUPTED", "Core breached — rank capped");
      }
    }

    // -- Combo / streak / XP (only when genuinely focused) ------------------
    const isFocused = behavior === "focused";
    if (isFocused) {
      s.combo += dt;
      s.comboPeak = Math.max(s.comboPeak, s.combo);
      s.streakSeconds += dt;
      s.bestStreakSeconds = Math.max(s.bestStreakSeconds, s.streakSeconds);
      const mult = comboMultiplier(s.combo);
      s.comboMultiplier = mult;
      s.xp += TUNING.xpPerFocusedSecond * mult * dt * (0.5 + 0.5 * (s.focus / 100));

      while (
        this.mem.comboMilestoneIdx < TUNING.comboMilestones.length &&
        s.combo >= TUNING.comboMilestones[this.mem.comboMilestoneIdx]
      ) {
        const secs = TUNING.comboMilestones[this.mem.comboMilestoneIdx];
        emit("combo_milestone", "good", `x${mult} COMBO`, `${secs}s locked in`);
        this.mem.comboMilestoneIdx += 1;
      }
      while (
        this.mem.streakMilestoneIdx < TUNING.streakMilestones.length &&
        s.streakSeconds >= TUNING.streakMilestones[this.mem.streakMilestoneIdx]
      ) {
        const secs = TUNING.streakMilestones[this.mem.streakMilestoneIdx];
        s.xp += TUNING.streakMilestoneXp;
        s.shield = clamp(s.shield + TUNING.streakMilestoneShield, 0, TUNING.shieldMax);
        emit("streak_milestone", "good", `${Math.round(secs / 60) || 1}m streak!`, `+${TUNING.streakMilestoneXp} XP · shield boost`);
        this.mem.streakMilestoneIdx += 1;
      }
    } else {
      s.comboMultiplier = 1;
      s.streakSeconds = 0;
      this.mem.streakMilestoneIdx = 0;
      if (behavior === "drifting") {
        // grace decay so a glance doesn't nuke a long combo instantly
        s.combo = Math.max(0, s.combo - dt * 2.5);
      }
      if (s.combo < TUNING.comboMilestones[0]) this.mem.comboMilestoneIdx = 0;
    }

    // -- Hydration ----------------------------------------------------------
    s.hydration = clamp(s.hydration - TUNING.hydrationDecayPerSecond * dt, 0, 100);
    if (
      snap.drinkPresent &&
      !this.mem.drinkWasPresent &&
      now - this.mem.lastHydrationAt > TUNING.hydrationCooldownMs &&
      !inCharge
    ) {
      s.hydration = clamp(s.hydration + TUNING.hydrationSipBonus, 0, 100);
      s.xp += TUNING.hydrationSipXp;
      this.mem.hydrationCount += 1;
      this.mem.lastHydrationAt = now;
      emit("hydration", "good", "Hydration bonus", `+${TUNING.hydrationSipXp} XP · stay watered`);
    }
    this.mem.drinkWasPresent = snap.drinkPresent;

    // -- Posture ------------------------------------------------------------
    if (snap.poseAvailable) {
      s.postureScore = approach(s.postureScore, snap.postureScore * 100, 1.5, dt);
      if (snap.postureScore < TUNING.postureWarnBelow) {
        this.mem.postureLowMs += dt * 1000;
        if (
          this.mem.postureLowMs > TUNING.postureWarnAfterMs &&
          now - this.mem.lastPostureWarnAt > TUNING.postureWarnCooldownMs
        ) {
          emit("posture_warning", "warn", "Posture check", "Sit tall — you're slouching");
          this.mem.lastPostureWarnAt = now;
          this.mem.postureLowMs = 0;
        }
      } else {
        this.mem.postureLowMs = 0;
      }
    }

    // -- Level --------------------------------------------------------------
    const newLevel = levelFromXp(s.xp);
    if (newLevel > this.mem.lastLevel) {
      this.mem.lastLevel = newLevel;
      emit("level_up", "good", `Level ${newLevel}`, `${this.config.companionName} grows stronger`);
    }
    s.level = newLevel;
    const newStage = stageFromLevel(newLevel);
    s.companion.stage = newStage;
    this.mem.lastStage = newStage;

    // -- Corruption overlay state ------------------------------------------
    // Behaviour still drives urgency, but when nothing is actively attacking a
    // corrupted core, surface the corrupted state so the UI can glitch.
    let battleState: BattleState = behavior;
    if (s.corrupted && (behavior === "focused" || behavior === "drifting" || behavior === "recovering")) {
      battleState = "corrupted";
    }
    s.battleState = battleState;

    // -- Companion ----------------------------------------------------------
    const energyTarget =
      behavior === "afk"
        ? 0
        : behavior === "breach"
          ? 14
          : behavior === "drifting"
            ? 42
            : behavior === "recovering"
              ? 62
              : behavior === "charging"
                ? 70
                : 100;
    s.companion.energy = clamp(approach(s.companion.energy, energyTarget, 0.9, dt), 0, 100);
    s.companion.mood = resolveMood({
      battleState: s.battleState,
      energy: s.companion.energy,
      awaySeconds: this.mem.awayMs / 1000,
    });

    // -- Aggregates ---------------------------------------------------------
    s.focusSum += s.focus;
    s.focusSamples += 1;
    if (isFocused) s.focusedMs += dt * 1000;
    if (behavior === "breach") s.breachMs += dt * 1000;
    if (behavior === "afk") s.afkMs += dt * 1000;

    // -- Shield timeline (1 Hz) --------------------------------------------
    this.mem.timelineAccumMs += dt * 1000;
    if (this.mem.timelineAccumMs >= 1000) {
      this.mem.timelineAccumMs -= 1000;
      s.timeline.push(Math.round(s.shield));
      if (s.timeline.length > 3600) s.timeline.shift();
    }

    return created;
  }

  finish(): SessionRecord {
    const s = this.state;
    const durationMs = Math.max(1, s.elapsedMs);
    const focusedRatio = clamp(s.focusedMs / durationMs, 0, 1);
    const durationMinutes = durationMs / 60000;
    const rankInput = {
      shieldRetained: s.shield,
      focusedRatio,
      comboPeak: s.comboPeak,
      breaches: s.breaches,
      durationMinutes,
      intensity: this.config.intensity,
      corrupted: s.corrupted,
      unverified: s.unverified,
    };
    const grade = computeGrade(rankInput);
    const rank = rankFromGrade(grade, rankInput);
    const breachMarks = this.mem.breachStartsMs.map((ms) => clamp(ms / durationMs, 0, 1));

    return {
      id: `run_${Date.now().toString(36)}`,
      startedAt: s.startedAt,
      endedAt: Date.now(),
      durationMs,
      goalMinutes: this.config.goalMinutes,
      task: this.config.task.trim() || "Focus session",
      intensity: this.config.intensity,
      shieldRetained: Math.round(s.shield),
      focusedRatio,
      breaches: s.breaches,
      comboPeak: Math.round(s.comboPeak),
      bestStreakSeconds: Math.round(s.bestStreakSeconds),
      hydrationCount: this.mem.hydrationCount,
      xpEarned: Math.round(s.xp),
      level: s.level,
      rank,
      corrupted: s.corrupted,
      unverified: s.unverified,
      completed: null,
      companionStage: s.companion.stage,
      companionName: this.config.companionName,
      timeline: s.timeline.slice(),
      breachMarks,
    };
  }

  private emit(type: GameEventType, severity: EventSeverity, title: string, detail?: string): GameEvent {
    const event: GameEvent = { id: nextEventId(), type, severity, title, detail, timestamp: Date.now() };
    this.state.events.unshift(event);
    if (this.state.events.length > 40) this.state.events.pop();
    return event;
  }
}
