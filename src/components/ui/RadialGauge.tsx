import { cn } from "@/lib/utils/cn";

interface RadialGaugeProps {
  value: number; // 0..100
  size?: number;
  stroke?: number;
  color?: string;
  trackColor?: string;
  label?: string;
  sublabel?: string;
  className?: string;
}

/** Circular focus gauge — the hero readout of the HUD. */
export function RadialGauge({
  value,
  size = 150,
  stroke = 10,
  color = "#38ffce",
  trackColor = "rgba(255,255,255,0.08)",
  label,
  sublabel,
  className,
}: RadialGaugeProps) {
  const pct = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const gap = c * 0.28; // leave a 28% gap at the bottom for a "speedometer" look
  const arc = c - gap;
  const offset = arc * (1 - pct / 100);
  const rotation = 90 + (gap / c) * 180;

  return (
    <div className={cn("relative inline-grid place-items-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <g transform={`rotate(${rotation} ${size / 2} ${size / 2})`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={trackColor}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${arc} ${c}`}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${arc} ${c}`}
            strokeDashoffset={offset}
            style={{
              transition: "stroke-dashoffset 0.4s ease-out, stroke 0.4s ease",
              filter: `drop-shadow(0 0 6px ${color})`,
            }}
          />
        </g>
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div
            className="font-display text-4xl font-extrabold leading-none"
            style={{ color, textShadow: `0 0 22px ${color}66` }}
          >
            {Math.round(pct)}
          </div>
          {label && <div className="label-mono mt-1.5">{label}</div>}
          {sublabel && <div className="mt-0.5 font-sans text-xs text-slate-400">{sublabel}</div>}
        </div>
      </div>
    </div>
  );
}
