"use client";

import { motion } from "framer-motion";
import { Camera, Cpu, Lock, Sparkles, MonitorSmartphone } from "lucide-react";
import { Companion } from "./Companion";
import { GlowButton } from "@/components/ui/GlowButton";
import { cn } from "@/lib/utils/cn";
import { useAuraStore } from "@/state/store";

interface SetupScreenProps {
  onStart: () => void;
  onSimulate: () => void;
}

const GOALS = [15, 25, 45, 60];

export function SetupScreen({ onStart, onSimulate }: SetupScreenProps) {
  const config = useAuraStore((s) => s.config);
  const setConfig = useAuraStore((s) => s.setConfig);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto grid w-full max-w-4xl gap-6 md:grid-cols-[1.15fr_0.85fr]"
    >
      {/* Config */}
      <div className="glass-strong hud-corners p-6 md:p-7">
        <div className="label-mono">Pre-flight</div>
        <h2 className="mt-1 font-display text-2xl font-extrabold text-white">Configure your run</h2>

        <div className="mt-6">
          <div className="label-mono mb-2">Session goal</div>
          <div className="grid grid-cols-4 gap-2">
            {GOALS.map((g) => (
              <button
                key={g}
                onClick={() => setConfig({ goalMinutes: g })}
                className={cn(
                  "rounded-xl border py-3 font-display font-bold transition-all",
                  config.goalMinutes === g
                    ? "border-aura-300 bg-aura-300/15 text-aura-200 shadow-glow"
                    : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25",
                )}
              >
                {g}
                <span className="ml-0.5 text-xs font-normal text-slate-400">m</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <div className="label-mono mb-2">Companion name</div>
          <input
            value={config.companionName}
            onChange={(e) => setConfig({ companionName: e.target.value.slice(0, 12).toUpperCase() })}
            className="w-full rounded-xl border border-white/10 bg-void-800/70 px-4 py-2.5 font-display font-bold tracking-widest text-white outline-none transition-colors focus:border-aura-300/60"
            placeholder="AURA"
          />
        </div>

        <div className="mt-5 space-y-2">
          <Toggle
            icon={<MonitorSmartphone size={15} />}
            label="Object detection"
            hint="Phone & drink callouts"
            checked={config.detectObjects}
            onChange={(v) => setConfig({ detectObjects: v })}
          />
          <Toggle
            icon={<Cpu size={15} />}
            label="Posture tracking"
            hint="Slouch detection (loads pose model)"
            checked={config.detectPose}
            onChange={(v) => setConfig({ detectPose: v })}
          />
          <Toggle
            icon={<Camera size={15} />}
            label="Mirror camera"
            hint="Flip the feed like a selfie"
            checked={config.mirror}
            onChange={(v) => setConfig({ mirror: v })}
          />
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <GlowButton size="lg" className="flex-1" onClick={onStart}>
            <Camera size={18} /> Start Focus Run
          </GlowButton>
          <GlowButton size="lg" variant="ghost" onClick={onSimulate}>
            <Sparkles size={16} /> Demo
          </GlowButton>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-lg border border-white/5 bg-white/[0.02] p-3">
          <Lock size={14} className="mt-0.5 shrink-0 text-focus" />
          <p className="text-xs leading-relaxed text-slate-400">
            <span className="font-semibold text-slate-300">100% on-device.</span> Your camera feed is
            analyzed in your browser and never leaves your machine — nothing is uploaded or recorded.
          </p>
        </div>
      </div>

      {/* Companion preview */}
      <div className="glass flex flex-col items-center justify-center p-6 text-center">
        <div className="label-mono mb-2">Your companion awaits</div>
        <Companion mood="idle" stage={0} energy={30} size={200} />
        <div className="mt-2 font-display text-xl font-extrabold tracking-widest text-white">
          {config.companionName || "AURA"}
        </div>
        <p className="mt-2 max-w-[15rem] text-sm text-slate-400">
          Stay focused to charge its energy core, level it up, and watch it evolve.
        </p>
      </div>
    </motion.div>
  );
}

function Toggle({
  icon,
  label,
  hint,
  checked,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className="flex w-full items-center gap-3 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2.5 text-left transition-colors hover:border-white/20"
    >
      <span className={cn("grid h-8 w-8 place-items-center rounded-lg", checked ? "bg-aura-300/15 text-aura-300" : "bg-white/5 text-slate-500")}>
        {icon}
      </span>
      <span className="flex-1">
        <span className="block text-sm font-semibold text-slate-200">{label}</span>
        <span className="block text-xs text-slate-500">{hint}</span>
      </span>
      <span
        className={cn(
          "relative h-6 w-11 rounded-full transition-colors",
          checked ? "bg-aura-400/80" : "bg-white/10",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform",
            checked ? "translate-x-[22px]" : "translate-x-0.5",
          )}
        />
      </span>
    </button>
  );
}
