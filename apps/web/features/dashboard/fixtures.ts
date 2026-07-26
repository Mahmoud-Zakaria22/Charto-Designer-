import type { ChartEditorSnapshot } from "@charto/chart-core";

import { MANUAL_EDITOR_FIXTURE } from "@/features/manual-chart-editor/fixtures";

export const DASHBOARD_DATA = MANUAL_EDITOR_FIXTURE.data;

export interface SavedChartFixture {
  id: string;
  name: string;
  snapshot: ChartEditorSnapshot;
  versions: number;
}

function snapshot(
  chartType: "bar" | "doughnut" | "line",
  title: string,
  palette: string[],
): ChartEditorSnapshot {
  return {
    presentation: {
      axisNumberFormat: "standard",
      background: "#FFFFFF",
      barRadius: 10,
      chartSize: "ppt169",
      columnWidth: 70,
      shadow: "soft",
    },
    specification: {
      ...MANUAL_EDITOR_FIXTURE.initialSnapshot.specification,
      chartType,
      content: {
        insight: "",
        subtitle: "Saved normalized dataset version",
        title,
      },
      encoding: {
        series: null,
        x: { field: "period", type: "category" },
        y: [{ field: "revenue", type: "number" }],
      },
      style: {
        ...MANUAL_EDITOR_FIXTURE.initialSnapshot.specification.style,
        palette,
        showLegend: chartType === "doughnut",
      },
    },
    visibility: { hiddenDataIndices: [], hiddenParts: [] },
  };
}

export const SAVED_CHART_FIXTURES: SavedChartFixture[] = [
  {
    id: "chart-1",
    name: "Revenue momentum",
    snapshot: snapshot("bar", "Revenue momentum", [
      "#014B63",
      "#2ED0BF",
      "#FFCB1E",
    ]),
    versions: 3,
  },
  {
    id: "chart-2",
    name: "Monthly trajectory",
    snapshot: snapshot("line", "Monthly trajectory", [
      "#CC2F67",
      "#FF8707",
      "#FFCB1E",
    ]),
    versions: 2,
  },
  {
    id: "chart-3",
    name: "Period contribution",
    snapshot: snapshot("doughnut", "Period contribution", [
      "#014B63",
      "#087F86",
      "#2ED0BF",
      "#FFCB1E",
      "#CC2F67",
    ]),
    versions: 1,
  },
];
