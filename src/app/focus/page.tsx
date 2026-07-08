"use client";

import dynamic from "next/dynamic";
import { LogoMark } from "@/components/ui/Logo";

// The focus experience is camera/vision-driven and must run client-only.
const FocusExperience = dynamic(
  () => import("@/components/hud/FocusExperience").then((m) => m.FocusExperience),
  {
    ssr: false,
    loading: () => (
      <div className="grid min-h-[100svh] place-items-center">
        <div className="flex flex-col items-center gap-3">
          <LogoMark className="h-12 w-12 animate-float" />
          <span className="label-mono animate-pulse">Booting AuraDesk…</span>
        </div>
      </div>
    ),
  },
);

export default function FocusPage() {
  return <FocusExperience />;
}
