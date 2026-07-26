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
] as const;

export type ChartShadow = (typeof CHART_SHADOWS)[number];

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
  columnWidth: number;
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
