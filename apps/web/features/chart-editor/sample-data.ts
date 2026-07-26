import {
  CHART_PRESET_DEFINITIONS,
  type ChartDataTable,
  type ChartEditorSnapshot,
  type Tier1ChartType,
} from "@charto/chart-core";
import type { ChartSpecification } from "@charto/contracts";

export const MIGRATION_DATASET_VERSION_ID =
  "550e8400-e29b-41d4-a716-446655440000";

export const MIGRATION_SAMPLE_DATA: ChartDataTable = {
  datasetVersionId: MIGRATION_DATASET_VERSION_ID,
  rows: [
    { category: "Jan", margin: 42, revenue: 220, size: 12, x: 18 },
    { category: "Feb", margin: 46, revenue: 260, size: 18, x: 29 },
    { category: "Mar", margin: 51, revenue: 310, size: 24, x: 43 },
    { category: "Apr", margin: 54, revenue: 380, size: 20, x: 57 },
    { category: "May", margin: 58, revenue: 430, size: 28, x: 68 },
  ],
};

export function createMigrationSpecification(
  chartType: Tier1ChartType,
  creative = false,
): ChartSpecification {
  const relationship = chartType === "scatter" || chartType === "bubble";
  const multiple =
    chartType === "bubble" ||
    chartType === "combo" ||
    chartType === "stackedBar";
  const preset = creative
    ? CHART_PRESET_DEFINITIONS.creativeLab
    : CHART_PRESET_DEFINITIONS.executive;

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
        field: relationship ? "x" : "category",
        type: relationship ? "number" : "category",
      },
      y: [
        { field: "revenue", type: "number" },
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
      showGrid: !["doughnut", "pie", "polarArea", "treemap"].includes(
        chartType,
      ),
      showLabels: true,
      showLegend: multiple,
    },
    version: 1,
  };
}

export function createMigrationSnapshot(
  chartType: Tier1ChartType = "bar",
  creative = false,
): ChartEditorSnapshot {
  return {
    specification: createMigrationSpecification(chartType, creative),
    visibility: { hiddenDataIndices: [], hiddenParts: [] },
  };
}
