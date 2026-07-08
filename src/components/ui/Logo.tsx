import { cn } from "@/lib/utils/cn";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("h-8 w-8", className)} aria-hidden>
      <defs>
        <linearGradient id="aura-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7ce9ff" />
          <stop offset="1" stopColor="#ff3fc4" />
        </linearGradient>
      </defs>
      <path
        d="M24 3 41.5 13v22L24 45 6.5 35V13Z"
        fill="none"
        stroke="url(#aura-mark)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="24" r="7.5" fill="none" stroke="url(#aura-mark)" strokeWidth="2" />
      <circle cx="24" cy="24" r="2.6" fill="#7ce9ff" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="font-display text-lg font-extrabold tracking-[0.2em] text-white">
        AURA<span className="text-aura-300">DESK</span>
      </span>
    </span>
  );
}
