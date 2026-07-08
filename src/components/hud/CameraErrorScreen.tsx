"use client";

import { CameraOff, RotateCcw, Sparkles } from "lucide-react";
import { GlowButton } from "@/components/ui/GlowButton";
import { CAMERA_ERROR_HELP } from "@/lib/camera/camera";
import { useAuraStore } from "@/state/store";

interface Props {
  onRetry: () => void;
  onSimulate: () => void;
}

const TITLES: Record<string, string> = {
  denied: "Camera access blocked",
  "not-found": "No camera found",
  insecure: "Secure connection required",
  "in-use": "Camera is busy",
  unsupported: "Browser not supported",
  unknown: "Camera failed to start",
};

export function CameraErrorScreen({ onRetry, onSimulate }: Props) {
  const error = useAuraStore((s) => s.cameraError);
  const kind = error?.kind ?? "unknown";

  return (
    <div className="mx-auto grid w-full max-w-md place-items-center gap-5 py-10 text-center">
      <div className="grid h-20 w-20 place-items-center rounded-2xl border border-danger/30 bg-danger/10 text-danger">
        <CameraOff size={34} />
      </div>
      <div>
        <h2 className="font-display text-2xl font-extrabold text-white">{TITLES[kind]}</h2>
        <p className="mt-2 text-sm text-slate-400">{error?.message}</p>
        <p className="mt-3 rounded-lg border border-white/8 bg-white/[0.02] p-3 text-xs leading-relaxed text-slate-400">
          {CAMERA_ERROR_HELP[kind]}
        </p>
      </div>
      <div className="flex w-full flex-col gap-3 sm:flex-row">
        <GlowButton className="flex-1" onClick={onRetry}>
          <RotateCcw size={16} /> Retry camera
        </GlowButton>
        <GlowButton variant="ghost" onClick={onSimulate}>
          <Sparkles size={16} /> Simulation mode
        </GlowButton>
      </div>
    </div>
  );
}
