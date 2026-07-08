"use client";

import Link from "next/link";
import { History } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { CameraStage } from "./CameraStage";
import { HudOverlay } from "./HudOverlay";
import { SetupScreen } from "./SetupScreen";
import { LoadingScreen } from "./LoadingScreen";
import { CameraErrorScreen } from "./CameraErrorScreen";
import { ResultsScreen } from "@/components/results/ResultsScreen";
import { Logo } from "@/components/ui/Logo";
import { useFocusSession } from "@/hooks/useFocusSession";
import { useAuraStore } from "@/state/store";

export function FocusExperience() {
  const { videoRef, overlayRef, start, startSimulation, pause, resume, finish, retry } =
    useFocusSession();

  const phase = useAuraStore((s) => s.phase);
  const game = useAuraStore((s) => s.game);
  const signal = useAuraStore((s) => s.signal);
  const config = useAuraStore((s) => s.config);
  const simulated = useAuraStore((s) => s.simulated);
  const record = useAuraStore((s) => s.record);
  const resetToSetup = useAuraStore((s) => s.resetToSetup);

  const inRun = phase === "running" || phase === "paused";
  const showChrome = !inRun;

  return (
    <div className="relative min-h-[100svh] w-full">
      {/* Full-viewport camera stage (always mounted so the video ref exists) */}
      <div className="fixed inset-0 z-0">
        <CameraStage
          videoRef={videoRef}
          overlayRef={overlayRef}
          mirror={config.mirror}
          simulated={simulated && inRun}
          dimmed={!inRun}
          className="h-full w-full"
        >
          {inRun && (
            <HudOverlay game={game} signal={signal} onPause={pause} onResume={resume} onFinish={finish} />
          )}
        </CameraStage>
        {!inRun && <div className="absolute inset-0 bg-void-900/80 backdrop-blur-sm" />}
        {!inRun && <div className="absolute inset-0 bg-grid opacity-40" />}
      </div>

      {/* Chrome header for non-run phases */}
      {showChrome && (
        <header className="relative z-20 mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <Link href="/" aria-label="Home">
            <Logo />
          </Link>
          <Link
            href="/history"
            className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm font-semibold text-slate-300 transition-colors hover:border-aura-300/40 hover:text-white"
          >
            <History size={15} /> History
          </Link>
        </header>
      )}

      {/* Phase overlays — only mounted outside a live run so the empty wrapper
          never sits on top of the HUD and steals its pointer events. */}
      {!inRun && (
        <div className="relative z-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={phase}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="mx-auto flex min-h-[70vh] w-full max-w-6xl items-center justify-center px-4 pb-14"
            >
              {phase === "setup" && <SetupScreen onStart={start} onSimulate={startSimulation} />}
              {phase === "requesting" && <LoadingScreen requesting />}
              {phase === "loading" && <LoadingScreen />}
              {phase === "error" && <CameraErrorScreen onRetry={retry} onSimulate={startSimulation} />}
              {phase === "finished" && record && (
                <ResultsScreen record={record} onNewRun={resetToSetup} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
