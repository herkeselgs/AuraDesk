/**
 * Imperative canvas overlay: the "AR" geometry that tracks the real scene —
 * the face-lock reticle and object callout boxes. This is drawn directly in the
 * animation loop (not via React) so it stays glued to the video at full frame
 * rate. Everything cosmetic and static lives in DOM/SVG instead.
 */
import type { GameState, SignalSnapshot } from "@/lib/game/types";

interface DrawParams {
  signal: SignalSnapshot;
  game: GameState;
  width: number; // CSS px
  height: number;
  mirror: boolean;
  time: number;
}

import type { BattleState } from "@/lib/game/types";

const COLORS = {
  focused: "#38ffce",
  charging: "#38d8ff",
  recovering: "#7ce9ff",
  drifting: "#ffcc33",
  afk: "#5b6b9a",
  breach: "#ff4d6d",
  corrupted: "#ff3fc4",
  danger: "#ff4d6d",
  drink: "#7ce9ff",
  work: "#4a5a86",
};

const RETICLE_COLOR: Record<BattleState, string> = {
  focused: COLORS.focused,
  charging: COLORS.charging,
  recovering: COLORS.recovering,
  drifting: COLORS.drifting,
  afk: COLORS.afk,
  breach: COLORS.breach,
  corrupted: COLORS.corrupted,
};

export function drawOverlay(ctx: CanvasRenderingContext2D, p: DrawParams) {
  const { signal, width, height, mirror, time } = p;
  ctx.clearRect(0, 0, width, height);
  if (!signal.present && signal.objects.length === 0 && !signal.faceBox) return;

  const mx = (x: number) => (mirror ? 1 - x : x);

  // --- Face lock reticle ---------------------------------------------------
  if (signal.faceBox && signal.present) {
    const b = signal.faceBox;
    const bx = mirror ? mx(b.x + b.width) : b.x;
    const x = bx * width;
    const y = b.y * height;
    const w = b.width * width;
    const h = b.height * height;
    const color = RETICLE_COLOR[p.game.battleState] ?? COLORS.focused;
    drawReticle(ctx, x, y, w, h, color, signal.attention, time);
  }

  // --- Object callouts -----------------------------------------------------
  for (const obj of signal.objects) {
    const b = obj.box;
    const bx = mirror ? mx(b.x + b.width) : b.x;
    const x = bx * width;
    const y = b.y * height;
    const w = b.width * width;
    const h = b.height * height;
    const color =
      obj.kind === "phone" ? COLORS.danger : obj.kind === "drink" ? COLORS.drink : COLORS.work;
    const pulse = obj.kind === "phone" ? 0.5 + 0.5 * Math.sin(time / 120) : 1;
    drawObjectBox(ctx, x, y, w, h, color, `${obj.label} ${Math.round(obj.score * 100)}%`, pulse);
  }
}

function drawReticle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  attention: number,
  time: number,
) {
  const corner = Math.min(w, h) * 0.22;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";

  const corners: [number, number, number, number][] = [
    [x, y + corner, x, y],
    [x, y, x + corner, y],
    [x + w - corner, y, x + w, y],
    [x + w, y, x + w, y + corner],
    [x + w, y + h - corner, x + w, y + h],
    [x + w, y + h, x + w - corner, y + h],
    [x + corner, y + h, x, y + h],
    [x, y + h, x, y + h - corner],
  ];
  ctx.beginPath();
  for (let i = 0; i < corners.length; i += 2) {
    const [x1, y1] = corners[i];
    const [x2, y2] = corners[i + 1];
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.stroke();

  // Sweeping focus line inside the frame.
  ctx.shadowBlur = 6;
  ctx.globalAlpha = 0.35;
  const sweep = y + ((Math.sin(time / 900) * 0.5 + 0.5) * h);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 3, sweep);
  ctx.lineTo(x + w - 3, sweep);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Attention tag.
  ctx.shadowBlur = 0;
  const label = `LOCK ${Math.round(attention * 100)}%`;
  ctx.font = "600 11px ui-monospace, monospace";
  const tw = ctx.measureText(label).width;
  ctx.fillStyle = "rgba(3,4,10,0.75)";
  ctx.fillRect(x, y - 20, tw + 12, 16);
  ctx.fillStyle = color;
  ctx.fillText(label, x + 6, y - 8);
  ctx.restore();
}

function drawObjectBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  label: string,
  pulse: number,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 10 * pulse;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 8);
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.font = "600 11px ui-monospace, monospace";
  const tw = ctx.measureText(label).width;
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.9 * pulse + 0.1;
  ctx.fillRect(x, y - 18, tw + 12, 16);
  ctx.fillStyle = "#03040a";
  ctx.globalAlpha = 1;
  ctx.fillText(label, x + 6, y - 6);
  ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}
