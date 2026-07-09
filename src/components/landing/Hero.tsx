import Link from "next/link";
import { Play, Sparkles, ShieldCheck } from "lucide-react";
import { HudPreview } from "./HudPreview";

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-70" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-14 lg:grid-cols-[1fr_1.1fr] lg:pb-24 lg:pt-20">
        {/* Copy */}
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-aura-300/25 bg-aura-300/5 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-aura-200">
            <Sparkles size={12} /> Camera-based focus battle
          </span>
          <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.05] text-white sm:text-5xl lg:text-6xl">
            Make distraction a{" "}
            <span className="bg-gradient-to-r from-aura-200 via-aura-300 to-plasma-300 bg-clip-text text-transparent">
              monster you can beat.
            </span>
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-slate-300/90">
            AuraDesk reads your webcam in real time. Commit to a task, defend your shield, and the moment
            you pick up your phone a monster attacks and drains it. Stay present to build a combo and rank up.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/focus"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-aura-300 px-7 py-3.5 font-display text-base font-bold uppercase tracking-wider text-void-900 shadow-glow transition-all hover:bg-aura-200 hover:shadow-glow-lg"
            >
              <Play size={18} className="fill-current" /> Start Focus Battle
            </Link>
            <a
              href="#how"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-7 py-3.5 font-display text-base font-semibold uppercase tracking-wider text-slate-100 transition-colors hover:border-aura-300/50 hover:text-white"
            >
              How it works
            </a>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={15} className="text-focus" /> 100% on-device
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1 w-1 rounded-full bg-slate-600" /> No signup
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1 w-1 rounded-full bg-slate-600" /> Nothing uploaded
            </span>
          </div>
        </div>

        {/* Live preview */}
        <div className="relative">
          <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-tr from-aura-400/20 via-transparent to-plasma-500/20 blur-2xl" />
          <HudPreview />
          <p className="mt-3 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-slate-500">
            ↑ Live battle — the actual engine, watch the phone breach hit
          </p>
        </div>
      </div>
    </section>
  );
}
