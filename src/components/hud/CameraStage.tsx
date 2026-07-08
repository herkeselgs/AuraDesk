"use client";

import { forwardRef } from "react";
import { cn } from "@/lib/utils/cn";

interface CameraStageProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  overlayRef: React.RefObject<HTMLCanvasElement>;
  mirror: boolean;
  simulated: boolean;
  dimmed?: boolean;
  className?: string;
  children?: React.ReactNode;
}

/**
 * The camera "viewport": the live video feed, the imperative overlay canvas,
 * and the framing chrome. In simulation mode the video is replaced by an
 * animated synthetic backdrop so the overlay still has a world to sit in.
 */
export const CameraStage = forwardRef<HTMLDivElement, CameraStageProps>(function CameraStage(
  { videoRef, overlayRef, mirror, simulated, dimmed, className, children },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn("relative overflow-hidden bg-void-800 scanlines", className)}
    >
      {/* Live feed */}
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

      {/* Synthetic backdrop for simulation mode */}
      {simulated && <SimulatedBackdrop />}

      {/* Imperative overlay (reticles, object boxes) */}
      <canvas ref={overlayRef} className="absolute inset-0 h-full w-full" />

      {/* Cinematic vignette + top gradient for legibility */}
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
      {/* faux desk silhouette */}
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-void-900 via-void-800/80 to-transparent" />
      <div className="absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-plasma-500/10 blur-3xl" />
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 label-mono animate-flicker whitespace-nowrap text-plasma-300/70">
        ◇ Simulation Mode
      </div>
    </div>
  );
}
