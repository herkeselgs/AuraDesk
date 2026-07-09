"use client";

/**
 * Global UI store. Intentionally a thin container of committed state — the
 * real-time battle loop lives in `useFocusSession` and pushes into here at a
 * throttled rate so 60fps CV work never triggers 60fps React renders.
 */
import { create } from "zustand";
import { emptySnapshot } from "@/lib/vision";
import type { VisionLoadProgress } from "@/lib/vision";
import {
  DEFAULT_SESSION_CONFIG,
  type GameEvent,
  type GameState,
  type SessionConfig,
  type SessionRecord,
  type SignalSnapshot,
} from "@/lib/game/types";
import {
  clearSessions,
  deleteSession,
  loadSessions,
  saveSession,
  updateSession,
} from "@/lib/storage/sessionStore";

export type SessionPhase =
  | "commit"
  | "requesting"
  | "loading"
  | "running"
  | "paused"
  | "finished"
  | "error";

export type CameraErrorKind = "denied" | "not-found" | "insecure" | "in-use" | "unsupported" | "unknown";

export interface CameraError {
  kind: CameraErrorKind;
  message: string;
}

export function idleGameState(config: SessionConfig): GameState {
  return {
    running: false,
    startedAt: 0,
    elapsedMs: 0,
    battleState: "charging",
    shield: 100,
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
    hydration: 70,
    postureScore: 60,
    xp: 0,
    level: 1,
    companion: { mood: "idle", energy: 30, stage: 0, name: config.companionName },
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

interface AuraStore {
  phase: SessionPhase;
  config: SessionConfig;
  game: GameState;
  signal: SignalSnapshot;
  loadProgress: VisionLoadProgress;
  cameraError: CameraError | null;
  simulated: boolean;
  /** Compact "focus guard" mode — small always-visible HUD. */
  compact: boolean;
  /** Tab hidden — camera tracking can't be trusted while hidden. */
  hidden: boolean;
  record: SessionRecord | null;
  sessions: SessionRecord[];
  lastEvent: GameEvent | null;

  setPhase: (phase: SessionPhase) => void;
  setConfig: (patch: Partial<SessionConfig>) => void;
  setLoadProgress: (p: VisionLoadProgress) => void;
  setCameraError: (e: CameraError | null) => void;
  setSimulated: (v: boolean) => void;
  setCompact: (v: boolean) => void;
  setHidden: (v: boolean) => void;
  commit: (game: GameState, signal: SignalSnapshot) => void;
  pushEvent: (event: GameEvent) => void;
  finishSession: (record: SessionRecord) => void;
  setRecordCompleted: (completed: boolean) => void;
  loadHistory: () => void;
  deleteRecord: (id: string) => void;
  clearHistory: () => void;
  resetToCommit: () => void;
}

export const useAuraStore = create<AuraStore>((set, get) => ({
  phase: "commit",
  config: DEFAULT_SESSION_CONFIG,
  game: idleGameState(DEFAULT_SESSION_CONFIG),
  signal: emptySnapshot(),
  loadProgress: { face: false, pose: false, object: false },
  cameraError: null,
  simulated: false,
  compact: false,
  hidden: false,
  record: null,
  sessions: [],
  lastEvent: null,

  setPhase: (phase) => set({ phase }),
  setConfig: (patch) =>
    set((s) => {
      const config = { ...s.config, ...patch };
      const game = s.phase === "commit" ? idleGameState(config) : s.game;
      return { config, game };
    }),
  setLoadProgress: (loadProgress) => set({ loadProgress }),
  setCameraError: (cameraError) => set({ cameraError }),
  setSimulated: (simulated) => set({ simulated }),
  setCompact: (compact) => set({ compact }),
  setHidden: (hidden) => set({ hidden }),
  commit: (game, signal) => set({ game, signal }),
  pushEvent: (lastEvent) => set({ lastEvent }),

  finishSession: (record) => {
    const sessions = saveSession(record);
    set({ record, sessions, phase: "finished", compact: false });
  },

  setRecordCompleted: (completed) =>
    set((s) => {
      if (!s.record) return {};
      const record = { ...s.record, completed };
      const sessions = updateSession(record.id, { completed });
      return { record, sessions };
    }),

  loadHistory: () => set({ sessions: loadSessions() }),
  deleteRecord: (id) => set({ sessions: deleteSession(id) }),
  clearHistory: () => {
    clearSessions();
    set({ sessions: [] });
  },

  resetToCommit: () =>
    set((s) => ({
      phase: "commit",
      game: idleGameState(s.config),
      signal: emptySnapshot(),
      cameraError: null,
      simulated: false,
      compact: false,
      hidden: false,
      record: null,
      lastEvent: null,
      loadProgress: { face: false, pose: false, object: false },
    })),
}));
