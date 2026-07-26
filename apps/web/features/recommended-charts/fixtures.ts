import type { ChartSpecification } from "@charto/contracts";

import type { RecommendedChartsModel } from "./types";

const DATASET_VERSION_ID = "10000000-0000-4000-8000-000000000008";
const PROJECT_ID = "8f9ea9f4-8bed-43cb-b4e5-d38dd11f7aa6";

function createPreviewSpecification(
  chartType: "combo" | "stackedBar",
): ChartSpecification {
  return {
    chartType,
    content: {
      insight: "Mobile leads in four of five segments.",
      subtitle: "Normalized audience mix · current dataset version",
      title: "Device mix by customer segment",
    },
    datasetVersionId: DATASET_VERSION_ID,
    encoding: {
      series: null,
      x: { field: "segment", type: "category" },
      y: [
        { field: "mobile_share", type: "number" },
        { field: "desktop_share", type: "number" },
      ],
    },
    style: {},
    version: 1,
  };
}

/**
 * Visual-review fixture copied from the approved Phase 11 percentage case.
 * It is not a second recommendation engine.
 */
export const RECOMMENDED_CHARTS_FIXTURE: RecommendedChartsModel = {
  brandPack: {
    chartDefaults: {
      lockBrandColors: true,
      preset: "executive",
      showGrid: false,
      showLabels: true,
      showLegend: true,
    },
    createdAt: new Date("2026-07-26T12:00:00.000Z"),
    id: "30000000-0000-4000-8000-000000000001",
    logo: null,
    logoPlacement: "footer-right",
    name: "Northstar Brand Pack",
    palette: ["#014B63", "#2ED0BF", "#FFCB1E", "#CC2F67", "#FF8707"],
    projectId: PROJECT_ID,
    typography: {
      bodyFont: "Inter",
      headingFont: "Inter Tight",
    },
    version: 3,
  },
  data: {
    datasetVersionId: DATASET_VERSION_ID,
    rows: [
      { desktop_share: 0.38, mobile_share: 0.62, segment: "Enterprise" },
      { desktop_share: 0.46, mobile_share: 0.54, segment: "Growth" },
      { desktop_share: 0.29, mobile_share: 0.71, segment: "Digital" },
      { desktop_share: 0.53, mobile_share: 0.47, segment: "Retail" },
      { desktop_share: 0.34, mobile_share: 0.66, segment: "Partner" },
    ],
  },
  previews: [
    { chartType: "stacked100", specification: null },
    { chartType: "groupedBar", specification: null },
    {
      chartType: "combo",
      specification: createPreviewSpecification("combo"),
    },
    {
      chartType: "stackedBar",
      specification: createPreviewSpecification("stackedBar"),
    },
  ],
  project: {
    id: PROJECT_ID,
    name: "Audience Mix Story",
  },
  response: {
    datasetVersionId: DATASET_VERSION_ID,
    profile: {
      categoricalColumns: ["segment"],
      missingRatio: 0,
      numericColumns: ["mobile_share", "desktop_share"],
      rowCount: 5,
      sampleSize: 5,
      temporalColumns: [],
    },
    recommendations: [
      {
        chartType: "stacked100",
        reason:
          "2 percentage fields across categories are suited to a 100% stacked comparison.",
        score: 0.97,
        warnings: [
          "Verify that each category's percentages use the same denominator.",
        ],
      },
      {
        chartType: "groupedBar",
        reason:
          "A categorical field and 2 numeric measures compare cleanly as grouped bars.",
        score: 0.95,
        warnings: [],
      },
      {
        chartType: "combo",
        reason:
          "The 2 measures can use a combo chart when one series needs stronger emphasis.",
        score: 0.88,
        warnings: [],
      },
      {
        chartType: "stackedBar",
        reason:
          "All 2 measures are non-negative, so stacked bars can compare totals and composition.",
        score: 0.84,
        warnings: [],
      },
    ],
    rulesVersion: "1.0.0",
  },
};
