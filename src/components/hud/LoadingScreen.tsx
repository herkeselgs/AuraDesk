"use client";

import { motion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import { useAuraStore } from "@/state/store";

const STEPS = [
  { key: "face" as const, label: "Face & gaze optics" },
  { key: "pose" as const, label: "Posture skeleton" },
  { key: "object" as const, label: "Object scanner" },
];

export function LoadingScreen({ requesting }: { requesting?: boolean }) {
  const progress = useAuraStore((s) => s.loadProgress);
  const config = useAuraStore((s) => s.config);

  const active = STEPS.filter(
    (s) => s.key === "face" || (s.key === "pose" && config.detectPose) || (s.key === "object" && config.detectObjects),
  );

  return (
    <div className="mx-auto grid w-full max-w-md place-items-center gap-6 py-10 text-center">
      <div className="relative grid h-28 w-28 place-items-center">
        <div className="absolute inset-0 animate-spin-slow rounded-full border-2 border-aura-300/30 border-t-aura-300" />
        <div className="absolute inset-3 animate-pulse rounded-full border border-plasma-400/40" />
        <div className="font-display text-xs font-bold uppercase tracking-widest text-aura-200">
          {requesting ? "Camera" : "Boot"}
        </div>
      </div>

      <div>
        <h2 className="font-display text-2xl font-extrabold text-white text-glow">
          {requesting ? "Requesting camera…" : "Calibrating optics"}
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          {requesting
            ? "Allow camera access to enter your desk-world."
            : "Loading on-device vision models. First run may take a moment."}
        </p>
      </div>

      {!requesting && (
        <div className="w-full space-y-2">
          {active.map((step, i) => {
            const done = progress[step.key];
            return (
              <motion.div
                key={step.key}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 }}
                className="glass flex items-center gap-3 rounded-xl px-4 py-2.5"
              >
                <span
                  className={
                    done
                      ? "grid h-6 w-6 place-items-center rounded-full bg-focus/20 text-focus"
                      : "grid h-6 w-6 place-items-center rounded-full bg-white/5 text-aura-300"
                  }
                >
                  {done ? <Check size={14} /> : <Loader2 size={14} className="animate-spin" />}
                </span>
                <span className="text-sm font-medium text-slate-200">{step.label}</span>
                <span className="ml-auto font-mono text-[10px] uppercase tracking-widest text-slate-500">
                  {done ? "Online" : "…"}
                </span>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
