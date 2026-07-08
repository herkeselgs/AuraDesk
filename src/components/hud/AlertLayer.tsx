"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import type { GameEvent } from "@/lib/game/types";
import { useAuraStore } from "@/state/store";

interface ActiveAlert {
  id: string;
  kind: "danger" | "level" | "evolution" | "streak";
  title: string;
  detail?: string;
}

const DURATION = 1800;

/** Full-screen transient FX driven by notable game events. */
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
    <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
      <AnimatePresence>
        {alert && (
          <motion.div
            key={alert.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0"
          >
            {alert.kind === "danger" && <DangerFx />}
            {(alert.kind === "level" || alert.kind === "evolution" || alert.kind === "streak") && (
              <BurstFx kind={alert.kind} />
            )}
            <Banner alert={alert} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Banner({ alert }: { alert: ActiveAlert }) {
  const color =
    alert.kind === "danger"
      ? "#ff4d6d"
      : alert.kind === "evolution"
        ? "#ff3fc4"
        : alert.kind === "streak"
          ? "#38ffce"
          : "#7ce9ff";
  return (
    <motion.div
      initial={{ y: -30, opacity: 0, scale: 0.9 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      exit={{ y: -20, opacity: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 22 }}
      className="absolute left-1/2 top-[18%] -translate-x-1/2 text-center"
    >
      <div
        className="rounded-xl border px-7 py-3 backdrop-blur-md"
        style={{ borderColor: `${color}66`, background: `${color}14`, boxShadow: `0 0 40px ${color}44` }}
      >
        <div
          className="font-display text-2xl font-extrabold uppercase tracking-[0.18em]"
          style={{ color, textShadow: `0 0 24px ${color}88` }}
        >
          {alert.title}
        </div>
        {alert.detail && (
          <div className="mt-1 font-mono text-xs uppercase tracking-widest text-slate-300">
            {alert.detail}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function DangerFx() {
  return (
    <>
      <motion.div
        initial={{ opacity: 0.65 }}
        animate={{ opacity: [0.65, 0.15, 0.4, 0] }}
        transition={{ duration: 1.6, times: [0, 0.2, 0.5, 1] }}
        className="absolute inset-0 bg-[radial-gradient(120%_120%_at_50%_50%,transparent_40%,rgba(255,77,109,0.55)_100%)]"
      />
      <div className="absolute inset-0 border-[3px] border-danger/50 animate-flicker" />
    </>
  );
}

function BurstFx({ kind }: { kind: ActiveAlert["kind"] }) {
  const color = kind === "evolution" ? "#ff3fc4" : kind === "streak" ? "#38ffce" : "#7ce9ff";
  return (
    <div className="absolute left-1/2 top-[24%] -translate-x-1/2">
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          initial={{ scale: 0.2, opacity: 0.7 }}
          animate={{ scale: 3 + i, opacity: 0 }}
          transition={{ duration: 1.4, delay: i * 0.12, ease: "easeOut" }}
          className="absolute h-24 w-24 rounded-full border-2"
          style={{ borderColor: color, marginLeft: -48, marginTop: -48 }}
        />
      ))}
    </div>
  );
}

function mapEvent(e: GameEvent): ActiveAlert | null {
  switch (e.type) {
    case "phone_detected":
      return { id: e.id, kind: "danger", title: "Distraction Attack", detail: e.detail };
    case "level_up":
      return { id: e.id, kind: "level", title: e.title, detail: e.detail };
    case "evolution":
      return { id: e.id, kind: "evolution", title: "Evolution!", detail: e.detail };
    case "streak_milestone":
      return { id: e.id, kind: "streak", title: e.title, detail: e.detail };
    default:
      return null;
  }
}
