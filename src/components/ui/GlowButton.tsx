import { forwardRef } from "react";
import { cn } from "@/lib/utils/cn";

type Variant = "primary" | "plasma" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

interface GlowButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const base =
  "relative inline-flex items-center justify-center gap-2 rounded-xl font-display font-semibold uppercase tracking-[0.15em] transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aura-300/60 active:scale-[0.97]";

const variants: Record<Variant, string> = {
  primary:
    "bg-aura-300 text-void-900 shadow-glow hover:bg-aura-200 hover:shadow-glow-lg",
  plasma:
    "bg-plasma-400 text-white shadow-glow-plasma hover:bg-plasma-300",
  ghost:
    "border border-white/15 bg-white/5 text-slate-100 hover:border-aura-300/50 hover:bg-white/10 hover:text-white",
  danger:
    "border border-danger/40 bg-danger/10 text-danger hover:bg-danger/20",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-xs",
  md: "h-11 px-6 text-sm",
  lg: "h-14 px-8 text-base",
};

export const GlowButton = forwardRef<HTMLButtonElement, GlowButtonProps>(
  ({ className, variant = "primary", size = "md", children, ...props }, ref) => (
    <button ref={ref} className={cn(base, variants[variant], sizes[size], className)} {...props}>
      {children}
    </button>
  ),
);
GlowButton.displayName = "GlowButton";
