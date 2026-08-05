import {
  DEFAULT_CHART_PRESENTATION,
  type ChartDataTable,
} from "@charto/chart-core";

import type { ManualEditorModel } from "./types";

const DATASET_VERSION_ID = "10000000-0000-4000-8000-000000000013";

const data: ChartDataTable = {
  datasetVersionId: DATASET_VERSION_ID,
  rows: [
    { margin: 0.42, period: "Jan", region: "North", revenue: 220 },
    { margin: 0.46, period: "Feb", region: "North", revenue: 260 },
    { margin: 0.51, period: "Mar", region: "South", revenue: 310 },
    { margin: 0.54, period: "Apr", region: "South", revenue: 380 },
    { margin: 0.58, period: "May", region: "West", revenue: 430 },
  ],
};

export const MANUAL_EDITOR_FIXTURE: ManualEditorModel = {
  brandPack: {
    lockBrandColors: true,
    name: "Revenue Story Brand",
    palette: ["#014B63", "#2ED0BF", "#FFCB1E", "#CC2F67", "#FF8707"],
    version: 3,
  },
  data,
  fields: [
    {
      inferredType: "text",
      name: "period",
      sourceName: "Period",
    },
    {
      inferredType: "text",
      name: "region",
      sourceName: "Region",
    },
    {
      inferredType: "number",
      name: "revenue",
      sourceName: "Revenue",
    },
    {
      inferredType: "number",
      name: "margin",
      sourceName: "Margin",
    },
  ],
  initialSnapshot: {
    presentation: {
      ...DEFAULT_CHART_PRESENTATION,
      colorStyle: "solid",
    },
    specification: {
      chartType: "combo",
      content: {
        insight: "Revenue growth accelerated into May.",
        subtitle: "Normalized dataset version · FY26",
        title: "Revenue momentum",
      },
      datasetVersionId: DATASET_VERSION_ID,
      encoding: {
        series: null,
        x: { field: "period", type: "category" },
        y: [
          { field: "revenue", type: "number" },
          { field: "margin", type: "number" },
        ],
      },
      style: {
        lockBrandColors: true,
        palette: ["#014B63", "#2ED0BF", "#FFCB1E", "#CC2F67", "#FF8707"],
        preset: "executive",
        showGrid: false,
        showLabels: true,
        showLegend: true,
      },
      version: 1,
    },
    visibility: { hiddenDataIndices: [], hiddenParts: [] },
  },
  project: {
    id: "8f9ea9f4-8bed-43cb-b4e5-d38dd11f7aa6",
    name: "Revenue Story",
  },
};
