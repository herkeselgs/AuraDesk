"use client";

import { forwardRef } from "react";
import { cn } from "@/lib/utils/cn";
import type { BattleState } from "@/lib/game/types";

interface CameraStageProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  overlayRef: React.RefObject<HTMLCanvasElement>;
  mirror: boolean;
  simulated: boolean;
  dimmed?: boolean;
  /** Battle state that drives camera-feed distortion (breach/afk/corrupted). */
  distort?: BattleState | null;
  className?: string;
  children?: React.ReactNode;
}

const DISTORT_CLASS: Partial<Record<BattleState, string>> = {
  breach: "fx-breach",
  afk: "fx-afk",
  corrupted: "fx-corrupted",
  drifting: "fx-drifting",
};

/**
 * The camera "viewport": the live video feed, the imperative overlay canvas,
 * and the framing chrome. The feed lives in an isolated "media layer" so battle
 * distortion (shake / hue / desaturate) only warps the video — HUD controls on
 * top stay crisp and clickable.
 */
export const CameraStage = forwardRef<HTMLDivElement, CameraStageProps>(function CameraStage(
  { videoRef, overlayRef, mirror, simulated, dimmed, distort, className, children },
  ref,
) {
  const distortClass = distort ? DISTORT_CLASS[distort] : undefined;

  return (
    <div ref={ref} className={cn("relative overflow-hidden bg-void-800 scanlines", className)}>
      {/* Media layer — distortion applies here only */}
      <div className={cn("absolute inset-0", distortClass)}>
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-500",
            mirror && "mirror-x",
            simulated ? "opacity-0" : "opacity-100",
            dimmed && "opacity-30 saturate-50",
          )}
        />
        {simulated && <SimulatedBackdrop />}
        <canvas ref={overlayRef} className="absolute inset-0 h-full w-full" />
      </div>

      {/* Cinematic vignette + gradients for legibility */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_120%_at_50%_10%,transparent_45%,rgba(3,4,10,0.75)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-void-900/80 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-void-900/85 to-transparent" />

      {/* HUD UI layer */}
      {children}
    </div>
  );
});

function SimulatedBackdrop() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_30%,rgba(56,216,255,0.12),transparent_70%)]" />
      <div className="absolute inset-0 bg-grid opacity-60" />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-void-900 via-void-800/80 to-transparent" />
      <div className="absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-plasma-500/10 blur-3xl" />
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 label-mono animate-flicker whitespace-nowrap text-plasma-300/70">
        ◇ Simulation Mode
      </div>
    </div>
  );
}
