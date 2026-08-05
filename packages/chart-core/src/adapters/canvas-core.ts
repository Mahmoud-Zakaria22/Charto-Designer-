/**
 * Shared drawing primitives for the Charto canvas overlay. Every wave 3 chart
 * receives one immutable payload derived from the authorized dataset version, so
 * a renderer never reads the DOM, global state, or the shared specification.
 */

export interface CanvasRect {
  h: number;
  w: number;
  x: number;
  y: number;
}

export interface CanvasPlotArea {
  bottom: number;
  left: number;
  right: number;
  top: number;
}

/** Immutable, engine-independent view of the data a canvas renderer may read. */
export interface CanvasChartPayload {
  barRadius: number;
  chartType: string;
  dark: boolean;
  /** All measures per row, in encoding order. */
  matrix: ReadonlyArray<readonly number[]>;
  labels: readonly string[];
  mutedColor: string;
  palette: readonly string[];
  seriesLabels: readonly string[];
  showLabels: boolean;
  textColor: string;
  /** First measure per row, clamped to zero for magnitude-based renderers. */
  values: readonly number[];
}

export interface CanvasRenderContext {
  area: CanvasPlotArea;
  centerX: number;
  centerY: number;
  ctx: CanvasRenderingContext2D;
  height: number;
  /** Index of the hovered hit box, or -1. */
  hover: number;
  /** Renderers append their own hit boxes; the plugin reads them back. */
  hitboxes: CanvasRect[];
  max: number;
  payload: CanvasChartPayload;
  width: number;
}

export type CanvasRenderer = (context: CanvasRenderContext) => void;

export const CANVAS_FONT = "Inter, Segoe UI, Arial, sans-serif";

export function font(weight: number, size: number): string {
  return `${weight} ${size}px ${CANVAS_FONT}`;
}

export function rgba(color: string, alpha: number): string {
  const value = String(color ?? "").trim();
  if (!/^#[0-9a-fA-F]{6}$/u.test(value))
    return value || `rgba(1,75,99,${alpha})`;
  const numeric = Number.parseInt(value.slice(1), 16);
  return `rgba(${(numeric >> 16) & 255},${(numeric >> 8) & 255},${numeric & 255},${alpha})`;
}

export function pick(palette: readonly string[], index: number): string {
  return (
    palette[((index % palette.length) + palette.length) % palette.length] ??
    "#014B63"
  );
}

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fill: boolean,
  stroke: boolean,
): void {
  let left = x;
  let top = y;
  let w = width;
  let h = height;
  if (w < 0) {
    left += w;
    w = Math.abs(w);
  }
  if (h < 0) {
    top += h;
    h = Math.abs(h);
  }
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(left + r, top);
  ctx.arcTo(left + w, top, left + w, top + h, r);
  ctx.arcTo(left + w, top + h, left, top + h, r);
  ctx.arcTo(left, top + h, left, top, r);
  ctx.arcTo(left, top, left + w, top, r);
  ctx.closePath();
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}

export function compactNumber(value: number): string {
  if (!Number.isFinite(value)) return "";
  const magnitude = Math.abs(value);
  const digits = magnitude >= 100 ? 0 : magnitude >= 10 ? 1 : 2;
  return value.toLocaleString("en-US", { maximumFractionDigits: digits });
}

export function truncate(value: unknown, max: number): string {
  const text = String(value ?? "");
  return text.length > max ? `${text.slice(0, Math.max(1, max - 1))}…` : text;
}

export function quantile(values: readonly number[], q: number): number {
  const sorted = [...values].sort((left, right) => left - right);
  if (!sorted.length) return 0;
  const position = (sorted.length - 1) * q;
  const base = Math.floor(position);
  const rest = position - base;
  const lower = sorted[base] ?? 0;
  const upper = sorted[base + 1];
  return upper === undefined ? lower : lower + rest * (upper - lower);
}

export function mean(values: readonly number[]): number {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function standardDeviation(values: readonly number[]): number {
  if (values.length < 2) return 1;
  const average = mean(values);
  const variance =
    values.reduce((sum, value) => sum + (value - average) ** 2, 0) /
    values.length;
  return Math.sqrt(variance) || 1;
}

export function mixHex(from: string, to: string, ratio: number): string {
  const clamp = Math.max(0, Math.min(1, ratio));
  const parse = (color: string, fallback: string): [number, number, number] => {
    const value = /^#[0-9a-fA-F]{6}$/u.test(color) ? color : fallback;
    const numeric = Number.parseInt(value.slice(1), 16);
    return [(numeric >> 16) & 255, (numeric >> 8) & 255, numeric & 255];
  };
  const [ar, ag, ab] = parse(from, "#DDEEFF");
  const [br, bg, bb] = parse(to, "#6627D9");
  return `rgb(${Math.round(ar + (br - ar) * clamp)},${Math.round(
    ag + (bg - ag) * clamp,
  )},${Math.round(ab + (bb - ab) * clamp)})`;
}

/**
 * Reserves the padded plotting box the analytical renderers share, so axis
 * labels and legends never collide with the drawn marks.
 */
export function insetArea(
  area: CanvasPlotArea,
  padding: { bottom: number; left: number; right: number; top: number },
): CanvasPlotArea {
  return {
    bottom: area.bottom - padding.bottom,
    left: area.left + padding.left,
    right: area.right - padding.right,
    top: area.top + padding.top,
  };
}

export function drawHorizontalGrid(
  context: CanvasRenderContext,
  plot: CanvasPlotArea,
  from: number,
  to: number,
  steps = 4,
): void {
  const { ctx, payload } = context;
  ctx.strokeStyle = payload.dark
    ? "rgba(255,255,255,.10)"
    : "rgba(16,32,51,.10)";
  ctx.lineWidth = 1;
  ctx.font = font(700, 10);
  ctx.fillStyle = payload.mutedColor;
  for (let index = 0; index <= steps; index += 1) {
    const y = plot.top + ((plot.bottom - plot.top) * index) / steps;
    ctx.beginPath();
    ctx.moveTo(plot.left, y);
    ctx.lineTo(plot.right, y);
    ctx.stroke();
    ctx.textAlign = "right";
    ctx.fillText(
      compactNumber(to - ((to - from) * index) / steps),
      plot.left - 8,
      y + 3,
    );
  }
}

export function drawEmptyState(
  context: CanvasRenderContext,
  message: string,
): void {
  const { ctx, centerX, centerY, payload } = context;
  ctx.textAlign = "center";
  ctx.fillStyle = payload.mutedColor;
  ctx.font = font(800, 13);
  ctx.fillText(message, centerX, centerY);
}
