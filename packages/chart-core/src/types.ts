import type { ChartPreset, ChartSpecification } from "@charto/contracts";

export type ChartScalar = boolean | number | string | null;

/**
 * Authorized, chart-ready rows projected from one immutable dataset version.
 * This boundary never accepts an upload, workbook, sheet, or cleaning action.
 */
export interface ChartDataTable {
  datasetVersionId: string;
  rows: ReadonlyArray<Readonly<Record<string, ChartScalar>>>;
}

export const TIER_1_CHART_TYPES = [
  "bar",
  "horizontalBar",
  "line",
  "area",
  "doughnut",
  "pie",
  "scatter",
  "bubble",
  "stackedBar",
  "combo",
  "radar",
  "polarArea",
  "treemap",
] as const;

export type Tier1ChartType = (typeof TIER_1_CHART_TYPES)[number];

/**
 * Second migration wave. Every entry renders through native Chart.js
 * controllers, derived datasets, or a bounded canvas overlay plugin, so no
 * chart in this list needs a full custom renderer.
 */
export const TIER_2_CHART_TYPES = [
  "groupedBar",
  "varianceBar",
  "percentChange",
  "spaghetti",
  "stackedArea",
  "stackedHorizontal",
  "stacked100",
  "semiDonut",
  "rosePie",
  "nestedDonut",
  "thinRing",
  "waterfall",
  "lollipop",
  "butterfly",
  "dumbbell",
  "bell",
  "bellArea",
  "histogram",
  "histogramBell",
] as const;

export type Tier2ChartType = (typeof TIER_2_CHART_TYPES)[number];

/**
 * Third and final migration wave. These charts have no native Chart.js
 * controller, so they render through the bounded Charto canvas overlay on top
 * of a hidden Chart.js scaffold, or through a native radial shell plus a
 * centred headline.
 */
export const TIER_3_CHART_TYPES = [
  "pareto",
  "bulletKpi",
  "marimekko",
  "bumpChart",
  "controlChart",
  "correlation",
  "quartileBox",
  "progressRing",
  "multiRing",
  "gaugeSpeedometer",
  "batteryKpi",
  "thermoKpi",
  "kpiTiles",
  "npsGauge",
  "genderPercent",
  "creativeArea",
  "sankeyFlow",
  "radialTreemap",
  "heatMap",
  "heatMapMatrix",
  "proHeatMap",
  "radialBurst",
  "radialRace",
  "spiralBar",
  "waffle",
  "orbitBubble",
  "funnel",
  "columnWave",
  "columnCapsule",
  "columnStackedCreative",
  "advancedPie",
  "matrixDots",
  "slopeRibbon",
] as const;

export type Tier3ChartType = (typeof TIER_3_CHART_TYPES)[number];

/**
 * Wave 3 charts drawn entirely by the Charto canvas overlay. `progressRing`,
 * `multiRing` and `gaugeSpeedometer` are excluded because a native Chart.js
 * doughnut still carries their geometry.
 */
export const CANVAS_CHART_TYPES = [
  "pareto",
  "bulletKpi",
  "marimekko",
  "bumpChart",
  "controlChart",
  "correlation",
  "quartileBox",
  "batteryKpi",
  "thermoKpi",
  "kpiTiles",
  "npsGauge",
  "genderPercent",
  "creativeArea",
  "sankeyFlow",
  "radialTreemap",
  "heatMap",
  "heatMapMatrix",
  "proHeatMap",
  "radialBurst",
  "radialRace",
  "spiralBar",
  "waffle",
  "orbitBubble",
  "funnel",
  "columnWave",
  "columnCapsule",
  "columnStackedCreative",
  "advancedPie",
  "matrixDots",
  "slopeRibbon",
] as const;

export type CanvasChartType = (typeof CANVAS_CHART_TYPES)[number];

/**
 * Wave 3 charts that respond to pointer hover with their own hit boxes.
 */
export const HOVERABLE_CANVAS_CHART_TYPES = [
  "creativeArea",
  "sankeyFlow",
  "radialTreemap",
  "heatMapMatrix",
  "proHeatMap",
  "genderPercent",
  "columnCapsule",
] as const;

export const SUPPORTED_CHART_TYPES = [
  ...TIER_1_CHART_TYPES,
  ...TIER_2_CHART_TYPES,
  ...TIER_3_CHART_TYPES,
] as const;

export type SupportedChartType =
  Tier1ChartType | Tier2ChartType | Tier3ChartType;

/** Charts drawn along a horizontal value axis. */
export const HORIZONTAL_CHART_TYPES = [
  "horizontalBar",
  "lollipop",
  "stackedHorizontal",
  "butterfly",
  "dumbbell",
] as const;

/** Charts that place values on a radial or area scale instead of x/y axes. */
export const RADIAL_CHART_TYPES = [
  "doughnut",
  "pie",
  "polarArea",
  "radar",
  "treemap",
  "semiDonut",
  "rosePie",
  "nestedDonut",
  "thinRing",
  "progressRing",
  "multiRing",
  "gaugeSpeedometer",
] as const;

/** Charts whose primary axis reads two numeric measures, not categories. */
export const NUMERIC_AXIS_CHART_TYPES = [
  "scatter",
  "bubble",
  "bell",
  "bellArea",
  "histogram",
  "histogramBell",
] as const;

/** Charts that read a second measure from `encoding.y[1]`. */
export const TWO_MEASURE_CHART_TYPES = [
  "bubble",
  "butterfly",
  "combo",
  "dumbbell",
  "groupedBar",
  "percentChange",
  "spaghetti",
  "stacked100",
  "stackedArea",
  "stackedBar",
  "stackedHorizontal",
  "varianceBar",
] as const;

export const CHART_ELEMENT_PARTS = [
  "title",
  "subtitle",
  "typeBadge",
  "xAxis",
  "yAxis",
  "legend",
  "labels",
  "grid",
] as const;

export type ChartElementPart = (typeof CHART_ELEMENT_PARTS)[number];

export interface ChartElementVisibility {
  hiddenDataIndices: number[];
  hiddenParts: ChartElementPart[];
}

export const CHART_SIZE_PRESETS = [
  "ppt169",
  "ppt43",
  "square",
  "story",
] as const;

export type ChartSizePreset = (typeof CHART_SIZE_PRESETS)[number];

export const AXIS_NUMBER_FORMATS = [
  "standard",
  "compact",
  "currency",
  "percent",
] as const;

export type AxisNumberFormat = (typeof AXIS_NUMBER_FORMATS)[number];

export const CHART_SHADOWS = [
  "none",
  "soft",
  "medium",
  "strong",
  "floating",
  "glow",
  "cinematic",
  "neon",
] as const;

export type ChartShadow = (typeof CHART_SHADOWS)[number];

/** Series fill treatment audited in the reference prototype. */
export const CHART_COLOR_STYLES = ["gradient", "solid"] as const;

export type ChartColorStyle = (typeof CHART_COLOR_STYLES)[number];

export const CHART_LABEL_POSITIONS = ["outside", "inside", "center"] as const;

export type ChartLabelPosition = (typeof CHART_LABEL_POSITIONS)[number];

export const CHART_LABEL_SHAPES = [
  "none",
  "card",
  "pill",
  "circle",
  "outline",
] as const;

export type ChartLabelShape = (typeof CHART_LABEL_SHAPES)[number];

export const CHART_LABEL_SHADOWS = ["none", "soft", "glow"] as const;

export type ChartLabelShadow = (typeof CHART_LABEL_SHADOWS)[number];

export const CHART_COLUMN_SHAPES = [
  "rounded",
  "square",
  "pill",
  "bevel",
  "tapered",
] as const;

export type ChartColumnShape = (typeof CHART_COLUMN_SHAPES)[number];

/**
 * Editor presentation values that are not part of shared chart specification
 * version 1. Phase 14 persists this envelope beside, never inside, the stable
 * engine-independent specification.
 */
export interface ChartPresentation {
  axisNumberFormat: AxisNumberFormat;
  background: string;
  barRadius: number;
  chartSize: ChartSizePreset;
  colorStyle?: ChartColorStyle;
  columnShape?: ChartColumnShape;
  columnWidth: number;
  labelPosition?: ChartLabelPosition;
  labelShadow?: ChartLabelShadow;
  labelShape?: ChartLabelShape;
  shadow: ChartShadow;
}

export interface ChartEditorSnapshot {
  presentation?: ChartPresentation;
  specification: ChartSpecification;
  visibility: ChartElementVisibility;
}

export interface ChartEditorHistory {
  cursor: number;
  snapshots: ChartEditorSnapshot[];
}

export interface ChartPresetDefinition {
  background: string;
  dark: boolean;
  id: Extract<
    ChartPreset,
    | "boldPop"
    | "creativeLab"
    | "darkGlow"
    | "editorial"
    | "executive"
    | "fintech"
    | "glassAqua"
    | "pastelModern"
    | "printMinimal"
  >;
  name: string;
  palette: readonly string[];
}

export interface AutoDesignResult {
  explanation: string;
  snapshot: ChartEditorSnapshot;
}

export interface ChartHelpEntry {
  avoid: string;
  family: string;
  format: string;
  name: string;
  read: string;
  sample: string;
  use: string;
  what: string;
}

export interface ChartRenderHandle {
  destroy(): void;
  resize(): void;
}
