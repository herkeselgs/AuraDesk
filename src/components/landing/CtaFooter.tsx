import Link from "next/link";
import { Play } from "lucide-react";
import { Logo } from "@/components/ui/Logo";

export function CtaFooter() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-radial-aura" />
        <div className="relative mx-auto max-w-3xl px-5 py-20 text-center lg:py-28">
          <h2 className="font-display text-3xl font-extrabold text-white text-glow sm:text-5xl">
            Your next focus run is a click away.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-slate-300/90">
            No setup. No account. Just you, your desk, and a companion that grows with your focus.
          </p>
          <Link
            href="/focus"
            className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-aura-300 px-8 py-4 font-display text-lg font-bold uppercase tracking-wider text-void-900 shadow-glow-lg transition-all hover:bg-aura-200"
          >
            <Play size={20} className="fill-current" /> Enter AuraDesk
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/5 bg-void-900">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 sm:flex-row">
          <Logo />
          <p className="font-mono text-xs text-slate-500">
            Built with Next.js · TypeScript · MediaPipe · On-device computer vision
          </p>
          <div className="flex gap-5 text-sm text-slate-400">
            <Link href="/focus" className="transition-colors hover:text-white">
              Start
            </Link>
            <Link href="/history" className="transition-colors hover:text-white">
              History
            </Link>
          </div>
        </div>
      </footer>
    </>
  );
}
