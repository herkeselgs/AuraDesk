"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import type { GameEvent } from "@/lib/game/types";
import { useAuraStore } from "@/state/store";

type AlertKind = "danger" | "repel" | "level" | "combo";

interface ActiveAlert {
  id: string;
  kind: AlertKind;
  title: string;
  detail?: string;
}

const DURATION = 1700;

const KIND_COLOR: Record<AlertKind, string> = {
  danger: "#ff4d6d",
  repel: "#38ffce",
  level: "#7ce9ff",
  combo: "#ff3fc4",
};

/**
 * Full-screen transient FX for punctuation moments. The persistent breach
 * monster is handled separately (BreachOverlay) — this handles the quick hits:
 * breach repelled, level up, combo milestones, corruption.
 */
export function AlertLayer() {
  const lastEvent = useAuraStore((s) => s.lastEvent);
  const [alert, setAlert] = useState<ActiveAlert | null>(null);

  useEffect(() => {
    if (!lastEvent) return;
    const mapped = mapEvent(lastEvent);
    if (!mapped) return;
    setAlert(mapped);
    const t = setTimeout(() => setAlert(null), DURATION);
    return () => clearTimeout(t);
  }, [lastEvent]);

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      <AnimatePresence>
        {alert && (
          <motion.div key={alert.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0">
            {alert.kind === "danger" && <DangerFx />}
            {alert.kind !== "danger" && <BurstFx color={KIND_COLOR[alert.kind]} />}
            <Banner alert={alert} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Banner({ alert }: { alert: ActiveAlert }) {
  const color = KIND_COLOR[alert.kind];
  return (
    <motion.div
      initial={{ y: -26, opacity: 0, scale: 0.9 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      exit={{ y: -18, opacity: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 22 }}
      className="absolute left-1/2 top-[16%] -translate-x-1/2 text-center"
    >
      <div
        className="rounded-xl border px-7 py-3 backdrop-blur-md"
        style={{ borderColor: `${color}66`, background: `${color}14`, boxShadow: `0 0 40px ${color}44` }}
      >
        <div className="font-display text-2xl font-extrabold uppercase tracking-[0.16em]" style={{ color, textShadow: `0 0 24px ${color}88` }}>
          {alert.title}
        </div>
        {alert.detail && (
          <div className="mt-1 font-mono text-xs uppercase tracking-widest text-slate-300">{alert.detail}</div>
        )}
      </div>
    </motion.div>
  );
}

function DangerFx() {
  return (
    <>
      <motion.div
        initial={{ opacity: 0.6 }}
        animate={{ opacity: [0.6, 0.15, 0.4, 0] }}
        transition={{ duration: 1.5, times: [0, 0.2, 0.5, 1] }}
        className="absolute inset-0 bg-[radial-gradient(120%_120%_at_50%_50%,transparent_40%,rgba(255,77,109,0.55)_100%)]"
      />
      <div className="absolute inset-0 border-[3px] border-danger/50 animate-flicker" />
    </>
  );
}

function BurstFx({ color }: { color: string }) {
  return (
    <div className="absolute left-1/2 top-[22%] -translate-x-1/2">
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          initial={{ scale: 0.2, opacity: 0.7 }}
          animate={{ scale: 3 + i, opacity: 0 }}
          transition={{ duration: 1.3, delay: i * 0.12, ease: "easeOut" }}
          className="absolute h-24 w-24 rounded-full border-2"
          style={{ borderColor: color, marginLeft: -48, marginTop: -48 }}
        />
      ))}
    </div>
  );
}

function mapEvent(e: GameEvent): ActiveAlert | null {
  switch (e.type) {
    case "breach_cleared":
      return { id: e.id, kind: "repel", title: "Breach Repelled", detail: e.detail };
    case "corruption":
      return { id: e.id, kind: "danger", title: "Shield Corrupted", detail: e.detail };
    case "level_up":
      return { id: e.id, kind: "level", title: e.title, detail: e.detail };
    case "combo_milestone":
      return { id: e.id, kind: "combo", title: e.title, detail: e.detail };
    case "streak_milestone":
      return { id: e.id, kind: "repel", title: e.title, detail: e.detail };
    default:
      return null;
  }
}
