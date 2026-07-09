"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Swords } from "lucide-react";

interface BattleStartOverlayProps {
  active: boolean;
  task: string;
  intensityLabel: string;
}

/** The battle-start cinematic shown while the shield charges (~2.4s). */
export function BattleStartOverlay({ active, task, intensityLabel }: BattleStartOverlayProps) {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.4 } }}
          className="pointer-events-none absolute inset-0 z-40 grid place-items-center bg-void-900/50 backdrop-blur-[2px]"
        >
          {/* Sweeping charge rings */}
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              initial={{ scale: 0.3, opacity: 0.6 }}
              animate={{ scale: 2.6 + i, opacity: 0 }}
              transition={{ duration: 1.6, delay: i * 0.25, repeat: Infinity, ease: "easeOut" }}
              className="absolute h-40 w-40 rounded-full border-2 border-aura-300"
            />
          ))}

          <div className="relative text-center">
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 14 }}
              className="mb-3 inline-flex items-center gap-3"
            >
              <Swords className="text-aura-300" size={30} />
              <span className="font-display text-4xl font-black uppercase tracking-[0.14em] text-white text-glow sm:text-6xl">
                Focus Battle
              </span>
            </motion.div>

            <motion.div
              initial={{ y: 14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="mx-auto max-w-md"
            >
              <div className="label-mono mb-1">Your mission</div>
              <div className="truncate px-4 font-display text-xl font-bold text-aura-200">
                “{task || "Stay focused"}”
              </div>
              <div className="mt-3 font-mono text-xs uppercase tracking-[0.3em] text-slate-300">
                {intensityLabel} · Defend your shield
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
