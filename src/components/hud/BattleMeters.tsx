"use client";

import { motion } from "framer-motion";
import { Shield, Zap } from "lucide-react";
import { cn } from "@/lib/utils/cn";

function shieldColor(value: number, corrupted: boolean): string {
  if (corrupted) return "#ff3fc4";
  if (value >= 60) return "#38ffce";
  if (value >= 30) return "#ffcc33";
  return "#ff4d6d";
}

interface ShieldBarProps {
  value: number; // 0..100
  draining: boolean;
  corrupted: boolean;
  compact?: boolean;
}

/** The hero health bar — the thing the player is defending. */
export function ShieldBar({ value, draining, corrupted, compact }: ShieldBarProps) {
  const color = shieldColor(value, corrupted);
  const segments = compact ? 14 : 24;
  const filled = Math.round((value / 100) * segments);

  return (
    <div className={cn("w-full", draining && "[animation:hud-shake_0.3s_infinite]")}>
      <div className="mb-1 flex items-center justify-between">
        <span className="flex items-center gap-1.5" style={{ color }}>
          <Shield size={compact ? 12 : 14} className={draining ? "animate-pulse" : ""} />
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em]">
            {corrupted ? "Corrupted" : "Shield"}
          </span>
        </span>
        <span className="font-display text-sm font-extrabold tabular-nums" style={{ color }}>
          {Math.round(value)}
          <span className="text-[10px] font-normal text-slate-500">/100</span>
        </span>
      </div>
      <div className="flex gap-[3px]">
        {Array.from({ length: segments }).map((_, i) => {
          const on = i < filled;
          return (
            <div
              key={i}
              className="h-2.5 flex-1 rounded-[2px] transition-colors duration-200"
              style={{
                background: on ? color : "rgba(255,255,255,0.06)",
                boxShadow: on ? `0 0 8px ${color}99` : "none",
              }}
            />
          );
        })}
      </div>
      {draining && (
        <div className="mt-1 text-center font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-danger [animation:breach-pulse_0.6s_infinite]">
          ▼ Under attack
        </div>
      )}
    </div>
  );
}

interface ComboMeterProps {
  combo: number; // seconds
  multiplier: number;
  compact?: boolean;
}

/** Combo counter — the streak you want to protect. Glows harder as it climbs. */
export function ComboMeter({ combo, multiplier, compact }: ComboMeterProps) {
  const color = multiplier >= 3 ? "#ff3fc4" : multiplier >= 2 ? "#38ffce" : multiplier >= 1.5 ? "#7ce9ff" : "#8291b5";
  const active = combo > 1;
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-xl border px-3 py-2 transition-colors",
        active ? "border-white/10 bg-white/[0.04]" : "border-white/5 bg-white/[0.02]",
      )}
      style={active ? { borderColor: `${color}55` } : undefined}
    >
      <Zap size={compact ? 14 : 16} style={{ color }} className={active ? "animate-pulse" : "opacity-50"} />
      <div className="leading-none">
        <motion.div
          key={multiplier}
          initial={active ? { scale: 1.4 } : false}
          animate={{ scale: 1 }}
          className={cn("font-display font-extrabold combo-glow", compact ? "text-lg" : "text-2xl")}
          style={{ color: active ? color : "#8291b5" }}
        >
          ×{multiplier.toFixed(multiplier % 1 === 0 ? 0 : 1)}
        </motion.div>
        <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-slate-400">
          {Math.floor(combo)}s combo
        </div>
      </div>
    </div>
  );
}
