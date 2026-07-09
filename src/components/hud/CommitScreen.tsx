"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Swords, Sparkles, Lock, Shield, Smartphone, Zap, Flame, Coffee, Skull } from "lucide-react";
import { Companion } from "./Companion";
import { GlowButton } from "@/components/ui/GlowButton";
import { INTENSITY } from "@/lib/game";
import type { Intensity } from "@/lib/game/types";
import { cn } from "@/lib/utils/cn";
import { useAuraStore } from "@/state/store";

interface CommitScreenProps {
  onStart: () => void;
  onSimulate: () => void;
}

const DURATIONS = [
  { min: 10, label: "Sprint" },
  { min: 25, label: "Battle" },
  { min: 45, label: "Deep" },
];

const INTENSITY_ICON: Record<Intensity, typeof Flame> = {
  chill: Coffee,
  normal: Flame,
  hardcore: Skull,
};

export function CommitScreen({ onStart, onSimulate }: CommitScreenProps) {
  const config = useAuraStore((s) => s.config);
  const setConfig = useAuraStore((s) => s.setConfig);
  const [custom, setCustom] = useState(!DURATIONS.some((d) => d.min === config.goalMinutes));

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto grid w-full max-w-5xl gap-6 lg:grid-cols-[1.25fr_0.75fr]"
    >
      {/* Commitment form */}
      <div className="glass-strong hud-corners p-6 md:p-7">
        <div className="flex items-center gap-2 text-aura-300">
          <Swords size={16} />
          <span className="label-mono">Commit to the battle</span>
        </div>

        {/* Task — the commitment */}
        <div className="mt-4">
          <label className="mb-1.5 block font-display text-lg font-bold text-white">
            What are you working on?
          </label>
          <input
            value={config.task}
            onChange={(e) => setConfig({ task: e.target.value.slice(0, 80) })}
            className="w-full rounded-xl border border-white/10 bg-void-800/70 px-4 py-3 text-base text-white outline-none transition-colors placeholder:text-slate-500 focus:border-aura-300/60"
            placeholder="e.g. Finish the physics problem set"
            autoFocus
          />
          <p className="mt-1.5 text-xs text-slate-500">
            You're committing to this one task. The battle holds you to it.
          </p>
        </div>

        {/* Duration */}
        <div className="mt-5">
          <div className="label-mono mb-2">Duration</div>
          <div className="grid grid-cols-4 gap-2">
            {DURATIONS.map((d) => (
              <button
                key={d.min}
                onClick={() => {
                  setCustom(false);
                  setConfig({ goalMinutes: d.min });
                }}
                className={cn(
                  "rounded-xl border py-2.5 text-center transition-all",
                  !custom && config.goalMinutes === d.min
                    ? "border-aura-300 bg-aura-300/15 text-aura-200 shadow-glow"
                    : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25",
                )}
              >
                <div className="font-display text-lg font-bold">{d.min}</div>
                <div className="text-[10px] uppercase tracking-widest text-slate-400">{d.label}</div>
              </button>
            ))}
            <button
              onClick={() => setCustom(true)}
              className={cn(
                "rounded-xl border py-2.5 text-center transition-all",
                custom
                  ? "border-aura-300 bg-aura-300/15 text-aura-200 shadow-glow"
                  : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25",
              )}
            >
              <div className="font-display text-lg font-bold">{custom ? config.goalMinutes : "··"}</div>
              <div className="text-[10px] uppercase tracking-widest text-slate-400">Custom</div>
            </button>
          </div>
          {custom && (
            <input
              type="range"
              min={5}
              max={120}
              step={5}
              value={config.goalMinutes}
              onChange={(e) => setConfig({ goalMinutes: Number(e.target.value) })}
              className="mt-3 w-full accent-aura-400"
            />
          )}
        </div>

        {/* Intensity */}
        <div className="mt-5">
          <div className="label-mono mb-2">Battle intensity</div>
          <div className="grid gap-2 sm:grid-cols-3">
            {(Object.keys(INTENSITY) as Intensity[]).map((key) => {
              const spec = INTENSITY[key];
              const Icon = INTENSITY_ICON[key];
              const active = config.intensity === key;
              const accent = key === "chill" ? "#7ce9ff" : key === "normal" ? "#38ffce" : "#ff4d6d";
              return (
                <button
                  key={key}
                  onClick={() => setConfig({ intensity: key })}
                  className={cn(
                    "rounded-xl border p-3 text-left transition-all",
                    active ? "bg-white/[0.06]" : "border-white/10 bg-white/[0.02] hover:border-white/25",
                  )}
                  style={active ? { borderColor: `${accent}88`, boxShadow: `0 0 20px -6px ${accent}` } : undefined}
                >
                  <div className="flex items-center gap-2" style={{ color: accent }}>
                    <Icon size={16} />
                    <span className="font-display text-sm font-bold uppercase tracking-wider">{spec.label}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-slate-400">{spec.blurb}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Companion name + toggles (compact) */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="label-mono">Companion</span>
          <input
            value={config.companionName}
            onChange={(e) => setConfig({ companionName: e.target.value.slice(0, 12).toUpperCase() })}
            className="w-28 rounded-lg border border-white/10 bg-void-800/70 px-3 py-1.5 font-display text-sm font-bold tracking-widest text-white outline-none focus:border-aura-300/60"
            placeholder="AURA"
          />
          <MiniToggle label="Mirror" checked={config.mirror} onChange={(v) => setConfig({ mirror: v })} />
          <MiniToggle label="Posture" checked={config.detectPose} onChange={(v) => setConfig({ detectPose: v })} />
          <MiniToggle label="Objects" checked={config.detectObjects} onChange={(v) => setConfig({ detectObjects: v })} />
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <GlowButton size="lg" className="flex-1" onClick={onStart}>
            <Swords size={18} /> Start Focus Battle
          </GlowButton>
          <GlowButton size="lg" variant="ghost" onClick={onSimulate}>
            <Sparkles size={16} /> Demo
          </GlowButton>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-lg border border-white/5 bg-white/[0.02] p-3">
          <Lock size={14} className="mt-0.5 shrink-0 text-focus" />
          <p className="text-xs leading-relaxed text-slate-400">
            <span className="font-semibold text-slate-300">100% on-device.</span> Your camera is analyzed
            in your browser and never uploaded. Tracking works best with the tab visible — hidden tabs are
            marked unverified.
          </p>
        </div>
      </div>

      {/* Companion + rules preview */}
      <div className="flex flex-col gap-4">
        <div className="glass flex flex-col items-center p-5 text-center">
          <div className="label-mono mb-1">Your companion</div>
          <Companion mood="charging" stage={0} energy={55} size={150} />
          <div className="font-display text-lg font-extrabold tracking-widest text-white">
            {config.companionName || "AURA"}
          </div>
        </div>
        <div className="glass p-4">
          <div className="label-mono mb-3">The battle</div>
          <Rule icon={<Shield size={15} />} color="#38ffce" text="Stay present to hold your shield & build a combo." />
          <Rule icon={<Smartphone size={15} />} color="#ff4d6d" text="A phone spawns a monster that drains your shield." />
          <Rule icon={<Zap size={15} />} color="#a78bfa" text="Higher combo = higher rank. Don't break the chain." />
        </div>
      </div>
    </motion.div>
  );
}

function Rule({ icon, color, text }: { icon: React.ReactNode; color: string; text: string }) {
  return (
    <div className="flex items-start gap-2.5 py-1.5">
      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg" style={{ background: `${color}18`, color }}>
        {icon}
      </span>
      <span className="text-sm leading-snug text-slate-300">{text}</span>
    </div>
  );
}

function MiniToggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={cn(
        "rounded-lg border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest transition-colors",
        checked ? "border-aura-300/50 bg-aura-300/10 text-aura-200" : "border-white/10 bg-white/[0.02] text-slate-500",
      )}
    >
      {label}
    </button>
  );
}
