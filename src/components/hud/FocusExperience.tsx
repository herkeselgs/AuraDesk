"use client";

import Link from "next/link";
import { History, Play, Square, EyeOff, Maximize2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { CameraStage } from "./CameraStage";
import { BattleHud } from "./BattleHud";
import { CompactHud } from "./CompactHud";
import { CommitScreen } from "./CommitScreen";
import { LoadingScreen } from "./LoadingScreen";
import { CameraErrorScreen } from "./CameraErrorScreen";
import { ResultsScreen } from "@/components/results/ResultsScreen";
import { Logo } from "@/components/ui/Logo";
import { GlowButton } from "@/components/ui/GlowButton";
import { useFocusSession } from "@/hooks/useFocusSession";
import { useAuraStore } from "@/state/store";
import { cn } from "@/lib/utils/cn";

export function FocusExperience() {
  const { videoRef, overlayRef, start, startSimulation, pause, resume, finish, retry } =
    useFocusSession();

  const phase = useAuraStore((s) => s.phase);
  const game = useAuraStore((s) => s.game);
  const signal = useAuraStore((s) => s.signal);
  const config = useAuraStore((s) => s.config);
  const simulated = useAuraStore((s) => s.simulated);
  const compact = useAuraStore((s) => s.compact);
  const record = useAuraStore((s) => s.record);
  const resetToCommit = useAuraStore((s) => s.resetToCommit);
  const setCompact = useAuraStore((s) => s.setCompact);

  const inRun = phase === "running" || phase === "paused";
  const showChrome = !inRun;
  const compactRun = inRun && compact;

  return (
    <div className="relative min-h-[100svh] w-full">
      {/* Dark backdrop (shown outside a full-screen run) */}
      {(!inRun || compactRun) && <div className="fixed inset-0 z-0 bg-void-900 bg-grid opacity-100" />}

      {/* Camera stage — same element throughout so the video ref is preserved.
          Full-screen during a run; a corner widget in compact mode. */}
      <div
        className={cn(
          "overflow-hidden",
          compactRun
            ? "fixed bottom-4 right-4 z-30 h-[210px] w-[370px] max-w-[92vw] rounded-2xl border border-aura-300/30 shadow-glow-lg"
            : "fixed inset-0 z-0",
        )}
      >
        <CameraStage
          videoRef={videoRef}
          overlayRef={overlayRef}
          mirror={config.mirror}
          simulated={simulated && inRun}
          dimmed={!inRun}
          distort={inRun ? game.battleState : null}
          className="h-full w-full"
        >
          {inRun && !compact && (
            <BattleHud
              game={game}
              signal={signal}
              intensity={config.intensity}
              task={config.task}
              onPause={pause}
              onResume={resume}
              onFinish={finish}
              onToggleCompact={() => setCompact(true)}
            />
          )}
          {compactRun && <CompactHud game={game} onExpand={() => setCompact(false)} onFinish={finish} />}
        </CameraStage>
      </div>

      {!inRun && <div className="fixed inset-0 z-0 bg-void-900/80 backdrop-blur-sm" />}

      {/* Compact-mode explainer occupying the emptied screen */}
      {compactRun && (
        <div className="fixed inset-0 z-10 grid place-items-center px-6 text-center">
          <div>
            <div className="label-mono">Focus Guard active</div>
            <h2 className="mt-2 font-display text-2xl font-bold text-white">Your battle runs in the corner →</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
              Shrink this window onto a second monitor, or expand back to the full arena. Keep the tab
              visible — camera tracking pauses when it's hidden.
            </p>
            <GlowButton className="mt-5" variant="ghost" onClick={() => setCompact(false)}>
              <Maximize2 size={15} /> Expand arena
            </GlowButton>
          </div>
        </div>
      )}

      {/* Paused / unverified overlay */}
      <AnimatePresence>
        {phase === "paused" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 grid place-items-center bg-void-900/70 backdrop-blur-md px-6"
          >
            <div className="glass-strong hud-corners max-w-md p-7 text-center">
              <div className="label-mono">Battle paused</div>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-white">Paused</h2>
              {game.unverified && (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-warn/30 bg-warn/10 p-3 text-left">
                  <EyeOff size={15} className="mt-0.5 shrink-0 text-warn" />
                  <p className="text-xs leading-relaxed text-slate-300">
                    This run was <span className="font-semibold text-warn">marked unverified</span> — the tab
                    was hidden, so camera tracking couldn't be trusted. On Hardcore, unverified runs are
                    rank-capped.
                  </p>
                </div>
              )}
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <GlowButton className="flex-1" onClick={resume}>
                  <Play size={16} className="fill-current" /> Resume
                </GlowButton>
                <GlowButton variant="danger" onClick={finish}>
                  <Square size={14} className="fill-current" /> End run
                </GlowButton>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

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

      {/* Phase overlays — only mounted outside a live run */}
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
              {phase === "commit" && <CommitScreen onStart={start} onSimulate={startSimulation} />}
              {phase === "requesting" && <LoadingScreen requesting />}
              {phase === "loading" && <LoadingScreen />}
              {phase === "error" && <CameraErrorScreen onRetry={retry} onSimulate={startSimulation} />}
              {phase === "finished" && record && <ResultsScreen record={record} onNewRun={resetToCommit} />}
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
