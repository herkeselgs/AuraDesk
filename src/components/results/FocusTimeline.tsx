"use client";

import { useMemo } from "react";

interface FocusTimelineProps {
  /** Shield value 0..100 sampled ~1 Hz. */
  data: number[];
  /** Normalized 0..1 positions where breaches began. */
  breachMarks?: number[];
  color?: string;
  height?: number;
}

/**
 * The battle recap chart: shield-health over time as a gradient area, with red
 * markers where distraction breaches struck. Pure responsive SVG so it matches
 * the HUD exactly (no charting dependency).
 */
export function FocusTimeline({ data, breachMarks = [], color = "#38ffce", height = 150 }: FocusTimelineProps) {
  const W = 600;
  const H = height;
  const pad = { top: 10, right: 8, bottom: 18, left: 8 };

  const { line, area } = useMemo(() => {
    const pts = data.length ? data : [0, 0];
    const n = pts.length;
    const innerW = W - pad.left - pad.right;
    const innerH = H - pad.top - pad.bottom;
    const x = (i: number) => pad.left + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
    const y = (v: number) => pad.top + innerH * (1 - Math.max(0, Math.min(100, v)) / 100);

    let line = "";
    pts.forEach((v, i) => {
      line += `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
    });
    const area = `${line} L${x(n - 1).toFixed(1)},${(H - pad.bottom).toFixed(1)} L${x(0).toFixed(1)},${(H - pad.bottom).toFixed(1)} Z`;
    return { line, area };
  }, [data, H]);

  const gridY = [0, 50, 100];
  const innerH = H - pad.top - pad.bottom;
  const innerW = W - pad.left - pad.right;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" preserveAspectRatio="none" role="img" aria-label="Shield over time">
      <defs>
        <linearGradient id="tl-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.4" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {gridY.map((g) => {
        const yy = pad.top + innerH * (1 - g / 100);
        return (
          <g key={g}>
            <line x1={pad.left} x2={W - pad.right} y1={yy} y2={yy} stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="3 4" />
            <text x={pad.left} y={yy - 3} className="fill-slate-500" fontSize="9" fontFamily="ui-monospace, monospace">
              {g}
            </text>
          </g>
        );
      })}

      {/* Breach markers */}
      {breachMarks.map((m, i) => {
        const bx = pad.left + m * innerW;
        return (
          <g key={i}>
            <line x1={bx} x2={bx} y1={pad.top} y2={H - pad.bottom} stroke="#ff4d6d" strokeOpacity="0.55" strokeWidth="1.5" strokeDasharray="2 3" />
            <circle cx={bx} cy={pad.top} r="3.5" fill="#ff4d6d" />
          </g>
        );
      })}

      <path d={area} fill="url(#tl-fill)" />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 4px ${color}aa)` }} />
    </svg>
  );
}
