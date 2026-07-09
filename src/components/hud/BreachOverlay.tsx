"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Smartphone } from "lucide-react";

interface BreachOverlayProps {
  active: boolean;
  drainPerSecond: number;
}

/**
 * The DISTRACTION BREACH — a full-screen monster attack that appears the moment
 * a phone is detected and STAYS until the phone is gone. Central, loud, and
 * emotionally unmistakable: "damn, I got caught."
 */
export function BreachOverlay({ active, drainPerSecond }: BreachOverlayProps) {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center"
        >
          {/* Red danger vignette */}
          <div className="absolute inset-0 bg-[radial-gradient(120%_120%_at_50%_50%,transparent_30%,rgba(255,20,60,0.55)_100%)] [animation:breach-pulse_1.1s_ease-in-out_infinite]" />
          {/* Flashing warning frame */}
          <div className="absolute inset-0 border-[5px] border-danger/70 [animation:breach-pulse_0.5s_linear_infinite]" />
          {/* Corner alarm ticks */}
          <WarningBars />

          {/* Title */}
          <motion.div
            initial={{ y: -24, opacity: 0, scale: 0.8 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 18 }}
            className="relative mb-1 text-center"
          >
            <div className="font-display text-3xl font-black uppercase tracking-[0.14em] text-danger combo-glow sm:text-5xl">
              ⚠ Distraction Breach
            </div>
          </motion.div>

          {/* Monster */}
          <Monster />

          {/* Instruction + drain */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="relative mt-2 flex flex-col items-center gap-2 text-center"
          >
            <div className="flex items-center gap-2 rounded-full border border-danger/50 bg-danger/15 px-5 py-2 backdrop-blur-sm">
              <Smartphone size={18} className="text-danger" />
              <span className="font-display text-lg font-bold uppercase tracking-widest text-white">
                Put your phone down
              </span>
            </div>
            <div className="font-mono text-sm font-semibold uppercase tracking-[0.2em] text-danger [animation:breach-pulse_0.8s_ease-in-out_infinite]">
              ▼ Shield −{Math.round(drainPerSecond)}/s
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function WarningBars() {
  return (
    <>
      <div className="absolute left-0 right-0 top-6 mx-auto flex w-full justify-center gap-1">
        {Array.from({ length: 24 }).map((_, i) => (
          <span
            key={i}
            className="h-1.5 w-6 skew-x-[-20deg] bg-danger/70"
            style={{ animation: `breach-pulse 0.7s ease-in-out ${i * 0.04}s infinite` }}
          />
        ))}
      </div>
    </>
  );
}

/** The Glitch Wraith — an angular, writhing distraction monster. */
function Monster() {
  return (
    <motion.div
      initial={{ scale: 0.2, opacity: 0, rotate: -8 }}
      animate={{ scale: [1, 1.06, 1], opacity: 1, rotate: [0, -1.5, 1.5, 0] }}
      transition={{
        scale: { duration: 0.9, repeat: Infinity, ease: "easeInOut" },
        rotate: { duration: 0.35, repeat: Infinity, ease: "easeInOut" },
        opacity: { duration: 0.25 },
      }}
      className="relative"
    >
      <svg viewBox="0 0 240 240" width={260} height={260} className="drop-shadow-[0_0_40px_rgba(255,40,70,0.7)]">
        <defs>
          <radialGradient id="wraith-body" cx="50%" cy="42%" r="60%">
            <stop offset="0%" stopColor="#ff6b86" />
            <stop offset="55%" stopColor="#e11d48" />
            <stop offset="100%" stopColor="#3b0710" />
          </radialGradient>
          <radialGradient id="wraith-eye" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff" />
            <stop offset="40%" stopColor="#ffe14d" />
            <stop offset="100%" stopColor="#ff2d55" />
          </radialGradient>
        </defs>

        {/* Writhing tendrils */}
        {Array.from({ length: 8 }).map((_, i) => {
          const a = (i / 8) * Math.PI * 2;
          const cx = 120 + Math.cos(a) * 62;
          const cy = 120 + Math.sin(a) * 62;
          return (
            <motion.path
              key={i}
              d={`M120 120 Q ${120 + Math.cos(a) * 40} ${120 + Math.sin(a) * 40}, ${cx} ${cy}`}
              stroke="#e11d48"
              strokeWidth={6}
              strokeLinecap="round"
              fill="none"
              opacity={0.75}
              animate={{ pathLength: [0.7, 1, 0.7], opacity: [0.5, 0.85, 0.5] }}
              transition={{ duration: 0.6 + (i % 3) * 0.2, repeat: Infinity, ease: "easeInOut" }}
            />
          );
        })}

        {/* Spiked head */}
        <path
          d="M120 44 L150 70 L182 78 L166 112 L176 150 L138 158 L120 192 L102 158 L64 150 L74 112 L58 78 L90 70 Z"
          fill="url(#wraith-body)"
          stroke="#ff2d55"
          strokeWidth={2}
        />

        {/* Angry eyes */}
        <g>
          <polygon points="98,104 116,110 100,120" fill="url(#wraith-eye)" />
          <polygon points="142,104 124,110 140,120" fill="url(#wraith-eye)" />
          <motion.circle cx="106" cy="112" r="3" fill="#3b0710" animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 0.5, repeat: Infinity }} />
          <motion.circle cx="134" cy="112" r="3" fill="#3b0710" animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 0.5, repeat: Infinity }} />
        </g>

        {/* Jagged mouth */}
        <path
          d="M100 138 L108 148 L116 138 L124 148 L132 138 L140 148"
          stroke="#fff"
          strokeWidth={3}
          fill="none"
          strokeLinejoin="round"
        />
      </svg>
    </motion.div>
  );
}
