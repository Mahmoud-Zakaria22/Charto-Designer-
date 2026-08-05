import type {
  ChartColumnShape,
  ChartLabelPosition,
  ChartLabelShadow,
  ChartLabelShape,
  ChartPresentation,
  ChartShadow,
  SupportedChartType,
} from "../types";
import {
  HORIZONTAL_CHART_TYPES,
  NUMERIC_AXIS_CHART_TYPES,
  RADIAL_CHART_TYPES,
} from "../types";

/**
 * Presentation helpers ported from the audited reference prototype. These
 * functions describe how a Charto chart looks; they never read, derive, or
 * mutate the shared chart specification or its dataset version.
 */

export const CHART_TEXT_FAMILY = "Inter, Segoe UI, Arial, sans-serif";

/**
 * Structural subset of the Chart.js scriptable context. Using a local shape
 * keeps these helpers usable from every controller without threading the
 * Chart.js chart-type generic through the whole module.
 */
export interface GradientContext {
  chart: {
    chartArea?: {
      bottom: number;
      left: number;
      right: number;
      top: number;
    } | null;
    ctx: CanvasRenderingContext2D;
  };
  dataIndex?: number;
}

export function isHorizontalChart(chartType: SupportedChartType): boolean {
  return HORIZONTAL_CHART_TYPES.some((entry) => entry === chartType);
}

export function isRadialChart(chartType: SupportedChartType): boolean {
  return RADIAL_CHART_TYPES.some((entry) => entry === chartType);
}

export function isNumericAxisChart(chartType: SupportedChartType): boolean {
  return NUMERIC_AXIS_CHART_TYPES.some((entry) => entry === chartType);
}

export function hexToRgba(color: string, alpha: number): string {
  const value = color.trim();
  if (!/^#[0-9a-fA-F]{6}$/u.test(value)) return value;
  const numeric = Number.parseInt(value.slice(1), 16);
  const red = (numeric >> 16) & 255;
  const green = (numeric >> 8) & 255;
  const blue = numeric & 255;
  return `rgba(${red},${green},${blue},${alpha})`;
}

/**
 * The reference prototype fills bars and areas with a bottom-to-top gradient
 * between two neighbouring palette colors. Chart.js resolves this lazily so the
 * chart area is measured before the gradient is created.
 */
export function verticalGradient(
  context: GradientContext,
  from: string,
  to: string,
): CanvasGradient | string {
  const area = context.chart.chartArea;
  if (!area || area.bottom === area.top) return hexToRgba(from, 0.86);
  const gradient = context.chart.ctx.createLinearGradient(
    0,
    area.bottom,
    0,
    area.top,
  );
  gradient.addColorStop(0, hexToRgba(from, 0.28));
  gradient.addColorStop(1, hexToRgba(to, 0.95));
  return gradient;
}

export function horizontalGradient(
  context: GradientContext,
  from: string,
  to: string,
): CanvasGradient | string {
  const area = context.chart.chartArea;
  if (!area || area.right === area.left) return hexToRgba(from, 0.86);
  const gradient = context.chart.ctx.createLinearGradient(
    area.left,
    0,
    area.right,
    0,
  );
  gradient.addColorStop(0, hexToRgba(from, 0.32));
  gradient.addColorStop(1, hexToRgba(to, 0.95));
  return gradient;
}

/** A quieter translucent fill keeps multiple area series readable together. */
export function softAreaGradient(
  context: GradientContext,
  color: string,
): CanvasGradient | string {
  const area = context.chart.chartArea;
  if (!area || area.bottom === area.top) return hexToRgba(color, 0.2);
  const gradient = context.chart.ctx.createLinearGradient(
    0,
    area.bottom,
    0,
    area.top,
  );
  gradient.addColorStop(0, hexToRgba(color, 0.03));
  gradient.addColorStop(0.55, hexToRgba(color, 0.13));
  gradient.addColorStop(1, hexToRgba(color, 0.34));
  return gradient;
}

/**
 * Builds a scriptable series fill honoring the requested color style and axis
 * direction. `solid` reproduces the prototype's flat 86% opacity fill.
 */
export function seriesFill(
  palette: readonly string[],
  index: number,
  options: {
    colorStyle: "gradient" | "solid";
    horizontal: boolean;
  },
): (context: GradientContext) => CanvasGradient | string {
  const from = palette[index % palette.length] ?? "#014B63";
  const to = palette[(index + 1) % palette.length] ?? from;
  if (options.colorStyle === "solid") {
    return () => hexToRgba(from, 0.86);
  }
  return (context) =>
    options.horizontal
      ? horizontalGradient(context, from, to)
      : verticalGradient(context, from, to);
}

export function paletteColor(
  palette: readonly string[],
  index: number,
): string {
  return palette[index % palette.length] ?? "#014B63";
}

export function fitLabel(value: unknown, max = 14): string {
  const text = String(value ?? "");
  return text.length > max ? `${text.slice(0, Math.max(1, max - 1))}…` : text;
}

export function axisLabelLimit(count: number, horizontal = false): number {
  if (horizontal) return count > 12 ? 18 : 24;
  if (count > 16) return 7;
  if (count > 10) return 9;
  return 14;
}

/** Adaptive precision so small values keep decimals and large values stay short. */
export function formatChartNumber(value: unknown, percent = false): string {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "";
  const magnitude = Math.abs(numeric);
  const digits = percent ? 1 : magnitude >= 100 ? 0 : magnitude >= 10 ? 1 : 2;
  return numeric.toLocaleString("en-US", { maximumFractionDigits: digits });
}

/** Dense charts hide point labels rather than overlapping them. */
export function shouldShowPointLabels(
  chartType: SupportedChartType,
  count: number,
): boolean {
  if (isNumericAxisChart(chartType)) return false;
  if (isRadialChart(chartType) && chartType !== "radar") return count <= 10;
  return count <= 12;
}

export interface ChartDensityProfile {
  bottomPadding: number;
  dataLabelFontSize: number;
  dense: boolean;
  longestLabel: number;
  pointCount: number;
  tickFontSize: number;
  veryDense: boolean;
  xLabelRotation: number;
}

/**
 * Scales fonts, rotation, and padding to the amount of plotted data. This is
 * the single largest reason the reference charts stay legible as rows grow.
 */
export function chartDensityProfile(
  chartType: SupportedChartType,
  labels: readonly string[],
): ChartDensityProfile {
  const pointCount = labels.length;
  const dense = pointCount > 10;
  const veryDense = pointCount > 18;
  const horizontal = isHorizontalChart(chartType);
  const longestLabel = labels.reduce(
    (longest, label) => Math.max(longest, String(label ?? "").length),
    0,
  );
  const tickFontSize =
    pointCount > 24 ? 8 : pointCount > 16 ? 9 : pointCount > 10 ? 10 : 11;
  const dataLabelFontSize =
    pointCount > 20 ? 9 : pointCount > 14 ? 10 : pointCount > 9 ? 11 : 13;
  const xLabelRotation =
    horizontal || pointCount <= 5
      ? 0
      : pointCount > 12 || longestLabel > 9
        ? veryDense
          ? 60
          : 45
        : 0;
  return {
    bottomPadding:
      xLabelRotation >= 45 ? Math.min(58, 22 + longestLabel * 2) : 0,
    dataLabelFontSize,
    dense,
    longestLabel,
    pointCount,
    tickFontSize,
    veryDense,
    xLabelRotation,
  };
}

export interface ColumnGeometry {
  barPercentage: number;
  borderRadius: number;
  categoryPercentage: number;
  maxBarThickness: number;
}

/**
 * Reproduces the prototype's column shaping: a width ratio drives both bar
 * percentage and the maximum thickness so single-category charts never render
 * one enormous slab.
 */
export function columnGeometry(
  chartType: SupportedChartType,
  presentation: ChartPresentation | undefined,
  density: ChartDensityProfile,
): ColumnGeometry {
  const widthRatio = Math.max(
    0.2,
    Math.min(1.4, (presentation?.columnWidth ?? 72) / 100),
  );
  const baseRadius = presentation?.barRadius ?? 8;
  const shape: ChartColumnShape = presentation?.columnShape ?? "rounded";
  const radiusByShape: Record<ChartColumnShape, number> = {
    bevel: Math.max(baseRadius, 8),
    pill: 999,
    rounded: baseRadius,
    square: 0,
    tapered: Math.max(baseRadius, 10),
  };
  const maxThickness = isHorizontalChart(chartType)
    ? Math.round(16 + widthRatio * 58)
    : Math.round(14 + widthRatio * 68);
  return {
    barPercentage: widthRatio,
    borderRadius: radiusByShape[shape],
    categoryPercentage: Math.min(widthRatio, density.dense ? 0.72 : 1),
    maxBarThickness: Math.min(maxThickness, density.dense ? 28 : maxThickness),
  };
}

export interface LabelBadgeStyle {
  backgroundColor?: string;
  borderColor?: string;
  borderRadius?: number;
  borderWidth?: number;
  padding?: { bottom: number; left: number; right: number; top: number };
  textShadowBlur?: number;
  textShadowColor?: string;
}

export function labelBadgeStyle(
  presentation: ChartPresentation | undefined,
  options: { accent: string; dark: boolean },
): LabelBadgeStyle {
  const shape: ChartLabelShape = presentation?.labelShape ?? "none";
  if (shape === "none") return {};
  const shadow: ChartLabelShadow = presentation?.labelShadow ?? "none";
  return {
    backgroundColor:
      shape === "outline"
        ? "rgba(255,255,255,.72)"
        : options.dark
          ? "rgba(7,20,39,.78)"
          : "rgba(255,255,255,.88)",
    borderColor: shape === "outline" ? options.accent : "rgba(255,255,255,.40)",
    borderRadius: shape === "circle" || shape === "pill" ? 999 : 7,
    borderWidth: shape === "outline" ? 2 : 1,
    padding:
      shape === "circle"
        ? { bottom: 7, left: 8, right: 8, top: 7 }
        : { bottom: 4, left: 7, right: 7, top: 4 },
    textShadowBlur: shadow === "none" ? 0 : shadow === "glow" ? 8 : 3,
    textShadowColor:
      shadow === "none"
        ? "transparent"
        : shadow === "glow"
          ? hexToRgba(options.accent, 0.8)
          : "rgba(16,32,51,.25)",
  };
}

export interface LabelPlacement {
  align: "center" | "end";
  anchor: "center" | "end";
  color: string;
}

export function labelPlacement(
  presentation: ChartPresentation | undefined,
  textColor: string,
): LabelPlacement {
  const position: ChartLabelPosition = presentation?.labelPosition ?? "outside";
  if (position === "inside") {
    return { align: "center", anchor: "center", color: "#FFFFFF" };
  }
  if (position === "center") {
    return { align: "center", anchor: "center", color: textColor };
  }
  return { align: "end", anchor: "end", color: textColor };
}

const SHADOW_FILTERS: Record<ChartShadow, string> = {
  cinematic:
    "drop-shadow(0 24px 24px rgba(16,32,51,.20)) drop-shadow(0 52px 62px rgba(16,32,51,.18))",
  floating:
    "drop-shadow(0 14px 18px rgba(1,75,99,.16)) drop-shadow(0 34px 42px rgba(20,40,80,.16))",
  glow: "drop-shadow(0 20px 34px rgba(46,91,255,.30))",
  medium: "drop-shadow(0 20px 28px rgba(20,40,80,.18))",
  neon: "drop-shadow(0 0 14px rgba(46,208,191,.55)) drop-shadow(0 18px 34px rgba(204,47,103,.22))",
  none: "none",
  soft: "drop-shadow(0 12px 18px rgba(20,40,80,.12))",
  strong: "drop-shadow(0 26px 38px rgba(20,40,80,.28))",
};

/** CSS filter for the canvas wrapper; matches the prototype shadow menu. */
export function chartShadowFilter(shadow: ChartShadow | undefined): string {
  return SHADOW_FILTERS[shadow ?? "soft"];
}
