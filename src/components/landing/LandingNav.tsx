import Link from "next/link";
import { Play } from "lucide-react";
import { Logo } from "@/components/ui/Logo";

export function LandingNav() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-void-900/70 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
        <Link href="/" aria-label="AuraDesk home">
          <Logo />
        </Link>
        <div className="hidden items-center gap-7 text-sm font-medium text-slate-300 md:flex">
          <a href="#how" className="transition-colors hover:text-white">
            How it works
          </a>
          <a href="#features" className="transition-colors hover:text-white">
            Features
          </a>
          <Link href="/history" className="transition-colors hover:text-white">
            History
          </Link>
        </div>
        <Link
          href="/focus"
          className="inline-flex items-center gap-2 rounded-xl bg-aura-300 px-4 py-2 font-display text-sm font-bold uppercase tracking-wider text-void-900 shadow-glow transition-all hover:bg-aura-200 hover:shadow-glow-lg"
        >
          <Play size={15} className="fill-current" /> Start
        </Link>
      </nav>
    </header>
  );
}
