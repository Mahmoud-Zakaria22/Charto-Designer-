import {
  CHART_PRESET_DEFINITIONS,
  NUMERIC_AXIS_CHART_TYPES,
  RADIAL_CHART_TYPES,
  TWO_MEASURE_CHART_TYPES,
  type ChartDataTable,
  type ChartEditorSnapshot,
  type SupportedChartType,
} from "@charto/chart-core";
import type { ChartSpecification } from "@charto/contracts";

export const MIGRATION_DATASET_VERSION_ID =
  "550e8400-e29b-41d4-a716-446655440000";

export const MIGRATION_SAMPLE_DATA: ChartDataTable = {
  datasetVersionId: MIGRATION_DATASET_VERSION_ID,
  rows: [
    { category: "Jan", margin: 42, revenue: 220, share: 84, size: 12, x: 18 },
    { category: "Feb", margin: 46, revenue: 260, share: 76, size: 18, x: 29 },
    { category: "Mar", margin: 51, revenue: 310, share: 62, size: 24, x: 43 },
    { category: "Apr", margin: 54, revenue: 380, share: 48, size: 20, x: 57 },
    { category: "May", margin: 58, revenue: 430, share: 35, size: 28, x: 68 },
  ],
};

/** Wave 3 charts whose first measure is read as a 0–100 percentage. */
const PERCENT_CHART_TYPES: readonly SupportedChartType[] = [
  "batteryKpi",
  "columnCapsule",
  "gaugeSpeedometer",
  "genderPercent",
  "kpiTiles",
  "multiRing",
  "npsGauge",
  "progressRing",
  "thermoKpi",
  "waffle",
];

/** Wave 3 charts that read more than one measure per row. */
const MULTI_MEASURE_CHART_TYPES: readonly SupportedChartType[] = [
  "bulletKpi",
  "bumpChart",
  "correlation",
  "heatMapMatrix",
  "marimekko",
  "quartileBox",
  "slopeRibbon",
];

function includes(
  list: readonly SupportedChartType[] | readonly string[],
  chartType: SupportedChartType,
): boolean {
  return list.some((entry) => entry === chartType);
}

export function createMigrationSpecification(
  chartType: SupportedChartType,
  creative = false,
): ChartSpecification {
  const numericAxis = includes(NUMERIC_AXIS_CHART_TYPES, chartType);
  const multiple =
    includes(TWO_MEASURE_CHART_TYPES, chartType) ||
    includes(MULTI_MEASURE_CHART_TYPES, chartType);
  const percentage = includes(PERCENT_CHART_TYPES, chartType);
  const preset = creative
    ? CHART_PRESET_DEFINITIONS.creativeLab
    : CHART_PRESET_DEFINITIONS.executive;
  const primary = percentage ? "share" : "revenue";

  return {
    chartType,
    content: {
      insight: "Growth accelerated while margin remained resilient.",
      subtitle: "Normalized dataset version · FY26",
      title: chartType === "bar" ? "Revenue momentum" : preset.name,
    },
    datasetVersionId: MIGRATION_DATASET_VERSION_ID,
    encoding: {
      series: null,
      x: {
        field: numericAxis ? "x" : "category",
        type: numericAxis ? "number" : "category",
      },
      y: [
        { field: primary, type: "number" },
        ...(multiple
          ? [
              {
                field: chartType === "bubble" ? "size" : "margin",
                type: "number" as const,
              },
            ]
          : []),
      ],
    },
    style: {
      lockBrandColors: true,
      palette: [...preset.palette],
      preset: preset.id,
      showGrid: !includes(RADIAL_CHART_TYPES, chartType),
      showLabels: true,
      showLegend: multiple,
    },
    version: 1,
  };
}

export function createMigrationSnapshot(
  chartType: SupportedChartType = "bar",
  creative = false,
): ChartEditorSnapshot {
  return {
    specification: createMigrationSpecification(chartType, creative),
    visibility: { hiddenDataIndices: [], hiddenParts: [] },
  };
}
