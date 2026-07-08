"use client";

import { motion } from "framer-motion";
import { useMemo } from "react";
import { MOOD_META } from "@/lib/game/companion";
import type { CompanionMood, CompanionStage } from "@/lib/game/types";
import { cn } from "@/lib/utils/cn";

interface CompanionProps {
  mood: CompanionMood;
  stage: CompanionStage;
  energy: number; // 0..100
  size?: number;
  className?: string;
}

/**
 * The AuraDesk companion — an evolving energy-core creature. Its color,
 * expression, motion and particle density all read directly off the live game
 * state, so it always looks like it's *reacting* rather than looping.
 */
export function Companion({ mood, stage, energy, size = 190, className }: CompanionProps) {
  const meta = MOOD_META[mood];
  const color = meta.color;

  // Motion character per mood.
  const bob = mood === "sleeping" ? 2 : mood === "alert" ? 10 : 6;
  const bobDur = mood === "alert" ? 0.5 : mood === "charging" ? 1.6 : 3;
  const shake = mood === "alert" ? 3 : mood === "worried" ? 1.5 : 0;

  const rings = stage + 1;
  const energyGlow = 0.35 + (energy / 100) * 0.5;

  const particles = useMemo(() => makeParticles(stage, mood), [stage, mood]);

  return (
    <div className={cn("relative grid place-items-center", className)} style={{ width: size, height: size }}>
      <motion.div
        animate={{ y: [0, -bob, 0], x: shake ? [0, -shake, shake, 0] : 0 }}
        transition={{
          y: { duration: bobDur, repeat: Infinity, ease: "easeInOut" },
          x: { duration: 0.25, repeat: shake ? Infinity : 0, ease: "easeInOut" },
        }}
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 200 200" width={size} height={size}>
          <defs>
            <radialGradient id={`core-${mood}`} cx="42%" cy="38%" r="65%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="35%" stopColor={color} stopOpacity="0.95" />
              <stop offset="100%" stopColor={color} stopOpacity="0.35" />
            </radialGradient>
            <filter id="soft-glow">
              <feGaussianBlur stdDeviation="4" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Ambient glow */}
          <circle cx="100" cy="100" r="70" fill={color} opacity={energyGlow * 0.25}>
            <animate
              attributeName="r"
              values="66;74;66"
              dur={`${bobDur * 1.3}s`}
              repeatCount="indefinite"
            />
          </circle>

          {/* Orbit rings — one per evolution stage */}
          {Array.from({ length: rings }).map((_, i) => {
            const rr = 44 + i * 15;
            const dur = 8 + i * 4;
            const dir = i % 2 === 0 ? 1 : -1;
            return (
              <g key={i} style={{ transformOrigin: "100px 100px" }}>
                <motion.ellipse
                  cx="100"
                  cy="100"
                  rx={rr}
                  ry={rr * 0.42}
                  fill="none"
                  stroke={color}
                  strokeWidth={1.4}
                  strokeOpacity={0.4}
                  transform={`rotate(${i * 60})`}
                  animate={{ rotate: [i * 60, i * 60 + 360 * dir] }}
                  transition={{ duration: dur, repeat: Infinity, ease: "linear" }}
                  style={{ transformOrigin: "100px 100px" }}
                />
                {/* orbiting satellite (stage 2+) */}
                {stage >= 2 && (
                  <motion.circle
                    r={2.6}
                    fill={color}
                    animate={{ rotate: [0, 360 * dir] }}
                    transition={{ duration: dur, repeat: Infinity, ease: "linear" }}
                    style={{ transformOrigin: "100px 100px" }}
                    cx={100 + rr}
                    cy={100}
                  />
                )}
              </g>
            );
          })}

          {/* Outer halo hexagon (stage 3) */}
          {stage >= 3 && (
            <motion.path
              d={hexPath(100, 100, 82)}
              fill="none"
              stroke={color}
              strokeWidth={1}
              strokeOpacity={0.3}
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
              style={{ transformOrigin: "100px 100px" }}
            />
          )}

          {/* Core body */}
          <motion.circle
            cx="100"
            cy="100"
            r="30"
            fill={`url(#core-${mood})`}
            filter="url(#soft-glow)"
            animate={{ scale: mood === "sleeping" ? [1, 1.02, 1] : [1, 1.06, 1] }}
            transition={{ duration: bobDur, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformOrigin: "100px 100px" }}
          />

          {/* Face */}
          <Face mood={mood} color={color} />

          {/* Particles — animate transform (x/y) rather than cx/cy attributes */}
          {particles.map((p, i) => (
            <motion.circle
              key={i}
              cx={p.x}
              cy={p.y}
              r={p.r}
              fill={p.color ?? color}
              initial={{ opacity: 0, x: 0, y: 0 }}
              animate={{ x: [0, p.dx], y: [0, p.dy], opacity: [0, 0.9, 0] }}
              transition={{ duration: p.dur, repeat: Infinity, ease: "easeOut", delay: p.delay }}
            />
          ))}
        </svg>
      </motion.div>
    </div>
  );
}

function Face({ mood, color }: { mood: CompanionMood; color: string }) {
  const eyeY = 96;
  const dark = "#03040a";

  if (mood === "sleeping") {
    return (
      <g stroke={dark} strokeWidth={3} strokeLinecap="round">
        <path d="M86 96 q6 5 12 0" fill="none" />
        <path d="M102 96 q6 5 12 0" fill="none" />
      </g>
    );
  }

  if (mood === "alert") {
    return (
      <g fill={dark}>
        <circle cx="90" cy={eyeY} r="4.5" />
        <circle cx="110" cy={eyeY} r="4.5" />
        <rect x="97" y="104" width="6" height="7" rx="3" fill={dark} />
        {/* alert spark */}
        <path d="M100 60 l-4 12 h8 z" fill={color} opacity="0.9">
          <animate attributeName="opacity" values="0.3;1;0.3" dur="0.4s" repeatCount="indefinite" />
        </path>
      </g>
    );
  }

  if (mood === "worried") {
    return (
      <g fill={dark}>
        <ellipse cx="90" cy={eyeY} rx="3.5" ry="5" />
        <ellipse cx="110" cy={eyeY} rx="3.5" ry="5" />
        <path d="M92 110 q8 -5 16 0" stroke={dark} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </g>
    );
  }

  // idle / charging / happy — bright, blinking eyes + smile
  const smile = mood === "happy" ? "M90 106 q10 9 20 0" : "M92 107 q8 4 16 0";
  return (
    <g fill={dark}>
      <motion.ellipse
        cx="90"
        cy={eyeY}
        rx="3.6"
        ry="6"
        animate={{ scaleY: [1, 1, 0.1, 1] }}
        transition={{ duration: 4, repeat: Infinity, times: [0, 0.92, 0.96, 1] }}
        style={{ transformOrigin: `90px ${eyeY}px` }}
      />
      <motion.ellipse
        cx="110"
        cy={eyeY}
        rx="3.6"
        ry="6"
        animate={{ scaleY: [1, 1, 0.1, 1] }}
        transition={{ duration: 4, repeat: Infinity, times: [0, 0.92, 0.96, 1] }}
        style={{ transformOrigin: `110px ${eyeY}px` }}
      />
      <path d={smile} stroke={dark} strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </g>
  );
}

interface Particle {
  x: number;
  y: number;
  dx: number;
  dy: number;
  r: number;
  dur: number;
  delay: number;
  color?: string;
}

function makeParticles(stage: CompanionStage, mood: CompanionMood): Particle[] {
  if (mood === "sleeping") {
    // floating "z" dots
    return [0, 1, 2].map((i) => ({
      x: 120 + i * 6,
      y: 78 - i * 6,
      dx: 10,
      dy: -18,
      r: 2 - i * 0.4,
      dur: 3,
      delay: i * 0.8,
      color: "#5b6b9a",
    }));
  }
  if (mood === "happy" || mood === "charging") {
    const n = 4 + stage * 2;
    return Array.from({ length: n }).map((_, i) => {
      const a = (i / n) * Math.PI * 2;
      return {
        x: 100 + Math.cos(a) * 32,
        y: 100 + Math.sin(a) * 32,
        dx: Math.cos(a) * 26,
        dy: Math.sin(a) * 26 - 6,
        r: 1.6 + Math.random(),
        dur: 1.6 + Math.random(),
        delay: i * 0.18,
      };
    });
  }
  return [];
}

function hexPath(cx: number, cy: number, r: number): string {
  const pts = Array.from({ length: 6 }).map((_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
  });
  return `M${pts.join(" L")} Z`;
}
