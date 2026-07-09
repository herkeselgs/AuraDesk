"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Smartphone,
  ShieldCheck,
  EyeOff,
  DoorOpen,
  LogIn,
  Droplets,
  Armchair,
  ArrowUpCircle,
  Zap,
  Swords,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";
import type { GameEvent, GameEventType, EventSeverity } from "@/lib/game/types";

const ICONS: Record<GameEventType, LucideIcon> = {
  battle_start: Swords,
  breach_start: Smartphone,
  breach_cleared: ShieldCheck,
  afk_danger: DoorOpen,
  afk_recovered: LogIn,
  drift_warning: EyeOff,
  combo_milestone: Zap,
  streak_milestone: Zap,
  hydration: Droplets,
  posture_warning: Armchair,
  level_up: ArrowUpCircle,
  corruption: ShieldAlert,
  shield_restored: ShieldCheck,
};

const SEVERITY: Record<EventSeverity, string> = {
  good: "#38ffce",
  info: "#7ce9ff",
  warn: "#ffcc33",
  danger: "#ff4d6d",
};

export function EventFeed({ events }: { events: GameEvent[] }) {
  const visible = events.slice(0, 5);
  return (
    <div className="flex flex-col gap-1.5">
      <AnimatePresence initial={false}>
        {visible.map((e) => {
          const Icon = ICONS[e.type] ?? Zap;
          const color = SEVERITY[e.severity];
          return (
            <motion.div
              key={e.id}
              layout
              initial={{ opacity: 0, x: -20, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, height: 0, marginBottom: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
              className="glass flex items-center gap-2.5 rounded-lg px-2.5 py-1.5"
              style={{ borderColor: `${color}33` }}
            >
              <span
                className="grid h-6 w-6 shrink-0 place-items-center rounded-md"
                style={{ background: `${color}1f`, color }}
              >
                <Icon size={13} strokeWidth={2.4} />
              </span>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-slate-100">{e.title}</div>
                {e.detail && (
                  <div className="truncate font-mono text-[10px] text-slate-400">{e.detail}</div>
                )}
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
