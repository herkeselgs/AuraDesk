"use client";

import { useMemo } from "react";

interface FocusTimelineProps {
  data: number[]; // focus score 0..100 sampled ~1 Hz
  color?: string;
  height?: number;
}

/**
 * A compact focus-over-time area chart, drawn as a single responsive SVG so it
 * matches the HUD aesthetic exactly (no charting dependency). Uses a 0/50/100
 * reference grid and a gradient fill under the focus line.
 */
export function FocusTimeline({ data, color = "#38ffce", height = 150 }: FocusTimelineProps) {
  const W = 600;
  const H = height;
  const pad = { top: 10, right: 8, bottom: 18, left: 8 };

  const { line, area, avg } = useMemo(() => {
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
    const avg = pts.reduce((s, v) => s + v, 0) / pts.length;
    return { line, area, avg };
  }, [data, H]);

  const gridY = [0, 50, 100];
  const innerH = H - pad.top - pad.bottom;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" preserveAspectRatio="none" role="img" aria-label="Focus over time">
      <defs>
        <linearGradient id="focus-fill" x1="0" y1="0" x2="0" y2="1">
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

      {/* average reference */}
      <line
        x1={pad.left}
        x2={W - pad.right}
        y1={pad.top + innerH * (1 - avg / 100)}
        y2={pad.top + innerH * (1 - avg / 100)}
        stroke={color}
        strokeOpacity="0.35"
        strokeWidth="1"
        strokeDasharray="2 3"
      />

      <path d={area} fill="url(#focus-fill)" />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 4px ${color}aa)` }} />
    </svg>
  );
}
