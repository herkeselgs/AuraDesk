/**
 * localStorage-backed session history. Deliberately tiny and defensive: any
 * parse/quota error degrades to "no history" rather than throwing into the UI.
 */
import type { SessionRecord } from "../game/types";

const KEY = "auradesk.sessions.v1";
const MAX_SESSIONS = 100;

export function loadSessions(): SessionRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidRecord);
  } catch {
    return [];
  }
}

export function saveSession(record: SessionRecord): SessionRecord[] {
  const existing = loadSessions();
  const next = [record, ...existing].slice(0, MAX_SESSIONS);
  persist(next);
  return next;
}

export function clearSessions(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function deleteSession(id: string): SessionRecord[] {
  const next = loadSessions().filter((s) => s.id !== id);
  persist(next);
  return next;
}

export function updateSession(id: string, patch: Partial<SessionRecord>): SessionRecord[] {
  const next = loadSessions().map((s) => (s.id === id ? { ...s, ...patch } : s));
  persist(next);
  return next;
}

function persist(records: SessionRecord[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(records));
  } catch {
    /* quota / private mode — silently drop */
  }
}

function isValidRecord(r: unknown): r is SessionRecord {
  return (
    !!r &&
    typeof r === "object" &&
    typeof (r as SessionRecord).id === "string" &&
    typeof (r as SessionRecord).rank === "string"
  );
}

export interface HistoryStats {
  totalSessions: number;
  totalFocusMinutes: number;
  avgFocusRatio: number; // 0..100
  totalBreaches: number;
  bestStreakSeconds: number;
  totalXp: number;
}

export function computeHistoryStats(records: SessionRecord[]): HistoryStats {
  if (!records.length) {
    return {
      totalSessions: 0,
      totalFocusMinutes: 0,
      avgFocusRatio: 0,
      totalBreaches: 0,
      bestStreakSeconds: 0,
      totalXp: 0,
    };
  }
  const totalFocusMs = records.reduce((sum, r) => sum + r.durationMs * r.focusedRatio, 0);
  const avgRatio = records.reduce((sum, r) => sum + r.focusedRatio, 0) / records.length;
  const bestStreak = records.reduce((m, r) => Math.max(m, r.bestStreakSeconds), 0);
  const totalXp = records.reduce((sum, r) => sum + r.xpEarned, 0);
  const totalBreaches = records.reduce((sum, r) => sum + r.breaches, 0);
  return {
    totalSessions: records.length,
    totalFocusMinutes: Math.round(totalFocusMs / 60000),
    avgFocusRatio: Math.round(avgRatio * 100),
    totalBreaches,
    bestStreakSeconds: bestStreak,
    totalXp,
  };
}
