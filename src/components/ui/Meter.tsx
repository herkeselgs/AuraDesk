import { cn } from "@/lib/utils/cn";

interface MeterProps {
  value: number; // 0..100
  color?: string;
  label?: string;
  icon?: React.ReactNode;
  valueLabel?: string;
  className?: string;
  height?: number;
}

/** Horizontal segmented energy meter. */
export function Meter({
  value,
  color = "#38d8ff",
  label,
  icon,
  valueLabel,
  className,
  height = 8,
}: MeterProps) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("w-full", className)}>
      {(label || valueLabel) && (
        <div className="mb-1.5 flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-sans text-xs font-medium text-slate-300">
            {icon}
            {label}
          </span>
          {valueLabel && (
            <span className="font-mono text-xs font-semibold" style={{ color }}>
              {valueLabel}
            </span>
          )}
        </div>
      )}
      <div
        className="relative w-full overflow-hidden rounded-full bg-white/5"
        style={{ height }}
      >
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-300 ease-out"
          style={{
            width: `${pct}%`,
            background: `linear-gradient(90deg, ${color}55, ${color})`,
            boxShadow: `0 0 12px ${color}88`,
          }}
        />
        {/* moving sheen */}
        <div
          className="absolute inset-y-0 left-0 rounded-full opacity-40"
          style={{
            width: `${pct}%`,
            backgroundImage:
              "linear-gradient(90deg, transparent, rgba(255,255,255,0.5), transparent)",
            backgroundSize: "200% 100%",
            animation: "shimmer 2.5s linear infinite",
          }}
        />
      </div>
    </div>
  );
}
