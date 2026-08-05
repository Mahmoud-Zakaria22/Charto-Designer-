import {
  DEFAULT_CHART_PRESENTATION,
  type ChartEditorSnapshot,
} from "@charto/chart-core";
import type {
  ChartEncoding,
  ChartPreset,
  ChartSpecification,
  ChartType,
} from "@charto/contracts";

import type {
  ChartVersionInput,
  JsonObject,
} from "@/features/saved-charts/types";

export const DEMO_PROJECT_NAME = "Charto Executive Showcase";
export const DEMO_PROJECT_DESCRIPTION =
  "Client demo · A presentation-ready growth story with prepared data, Brand Pack, saved charts, and an executive dashboard.";
export const DEMO_DASHBOARD_TITLE = "Executive growth command center";

export const DEMO_BRAND_PALETTE = [
  "#123B5D",
  "#2A9D8F",
  "#E9C46A",
  "#F4A261",
  "#E76F51",
  "#7B61FF",
] as const;

export const DEMO_ALTERNATIVE_PALETTE = [
  "#6C5CE7",
  "#00B894",
  "#0984E3",
  "#FD79A8",
  "#FDCB6E",
  "#E17055",
] as const;

export const DEMO_NUMERIC_FIELDS = [
  "Revenue",
  "Profit",
  "Margin",
  "CustomerSatisfaction",
  "MarketShare",
  "MarketingSpend",
  "Conversions",
  "GrowthRate",
  "RiskScore",
  "NPS",
] as const;

export const DEMO_CSV = `Month,Region,Revenue,Profit,Margin,CustomerSatisfaction,MarketShare,MarketingSpend,Conversions,GrowthRate,RiskScore,NPS
Jan,North,420,104,24.8,82,31,62,720,8.2,22,55
Jan,South,365,82,22.5,77,27,54,610,7.1,29,46
Jan,East,310,65,21.0,74,23,46,520,6.4,34,41
Jan,West,268,51,19.0,71,19,40,455,5.8,39,36
Feb,North,448,115,25.7,84,32,65,756,9.0,21,58
Feb,South,389,91,23.4,79,28,57,648,7.8,27,49
Feb,East,328,71,21.6,76,23,49,551,6.9,32,44
Feb,West,281,56,19.9,73,20,42,481,6.2,37,39
Mar,North,486,129,26.5,86,33,69,804,9.8,19,61
Mar,South,418,101,24.2,81,28,60,692,8.5,25,52
Mar,East,351,78,22.2,78,24,52,586,7.6,30,47
Mar,West,299,62,20.7,75,20,45,512,6.8,35,42
Apr,North,532,148,27.8,88,34,74,866,10.7,18,64
Apr,South,452,115,25.4,83,29,64,746,9.2,23,55
Apr,East,379,87,23.0,80,24,56,631,8.1,28,50
Apr,West,321,69,21.5,77,21,48,548,7.3,33,45
May,North,579,169,29.2,90,35,80,934,11.6,16,68
May,South,491,132,26.9,85,30,69,807,10.1,21,59
May,East,411,101,24.6,82,25,60,683,8.9,26,54
May,West,346,80,23.1,79,21,52,592,8.0,31,49
Jun,North,628,193,30.7,92,36,86,1012,12.5,14,72
Jun,South,534,153,28.7,88,30,75,875,11.0,19,63
Jun,East,446,118,26.5,85,26,65,741,9.8,24,58
Jun,West,374,94,25.1,82,22,57,642,8.8,29,53`;

export const DEMO_SOURCE_RANGE = "A1:L25";
export const DEMO_SOURCE_SHEET = "CSV";

interface DemoChartOptions {
  alternativeColors?: boolean;
  background?: string;
  chartType: ChartType;
  encoding: ChartEncoding;
  insight: string;
  name: string;
  preset?: ChartPreset;
  shadow?: NonNullable<ChartEditorSnapshot["presentation"]>["shadow"];
  showGrid?: boolean;
  showLabels?: boolean;
  showLegend?: boolean;
  subtitle: string;
}

function createDemoChart(
  datasetVersionId: string,
  options: DemoChartOptions,
): ChartVersionInput {
  const palette = options.alternativeColors
    ? DEMO_ALTERNATIVE_PALETTE
    : DEMO_BRAND_PALETTE;
  const specification: ChartSpecification = {
    chartType: options.chartType,
    content: {
      insight: options.insight,
      subtitle: options.subtitle,
      title: options.name,
    },
    datasetVersionId,
    encoding: options.encoding,
    style: {
      lockBrandColors: !options.alternativeColors,
      palette: [...palette],
      preset: options.preset ?? "executive",
      showGrid: options.showGrid ?? false,
      showLabels: options.showLabels ?? false,
      showLegend: options.showLegend ?? true,
    },
    version: 1,
  };
  const presentation: JsonObject = {
    ...DEFAULT_CHART_PRESENTATION,
    background: options.background ?? "#FFFFFF",
    colorStyle: options.chartType === "area" ? "gradient" : "solid",
    labelPosition: "outside",
    shadow: options.shadow ?? "floating",
  };

  return {
    datasetVersionId,
    editorState: {
      presentation,
      visibility: { hiddenDataIndices: [], hiddenParts: [] },
    },
    name: options.name,
    specification,
  };
}

export function createDemoCharts(
  datasetVersionId: string,
): ChartVersionInput[] {
  const monthRegion = {
    series: { field: "Region", type: "category" as const },
    x: { field: "Month", type: "temporal" as const },
  };

  return [
    createDemoChart(datasetVersionId, {
      chartType: "area",
      encoding: {
        ...monthRegion,
        y: [{ field: "Revenue", type: "number" }],
      },
      insight:
        "Every region accelerates through June, with North preserving the strongest revenue trajectory.",
      name: "Revenue momentum by region",
      shadow: "cinematic",
      showGrid: true,
      subtitle: "Six-month performance · soft gradient area",
    }),
    createDemoChart(datasetVersionId, {
      chartType: "line",
      encoding: {
        ...monthRegion,
        y: [{ field: "Profit", type: "number" }],
      },
      insight:
        "Profit expands consistently without a regional reversal, supporting a confident growth narrative.",
      name: "Profit trajectory",
      shadow: "floating",
      showGrid: true,
      subtitle: "Regional profit trend · monotone responsive lines",
    }),
    createDemoChart(datasetVersionId, {
      background: "#071427",
      chartType: "radar",
      encoding: {
        ...monthRegion,
        y: [{ field: "CustomerSatisfaction", type: "number" }],
      },
      insight:
        "Customer satisfaction rises across all regions while North maintains the widest lead.",
      name: "Customer experience radar",
      preset: "darkGlow",
      shadow: "neon",
      subtitle: "Monthly customer pulse · normalized radial comparison",
    }),
    createDemoChart(datasetVersionId, {
      alternativeColors: true,
      chartType: "bubble",
      encoding: {
        series: null,
        x: { field: "MarketingSpend", type: "number" },
        y: [
          { field: "Conversions", type: "number" },
          { field: "Revenue", type: "number" },
        ],
      },
      insight:
        "Higher marketing investment tracks with stronger conversion volume; bubble area communicates revenue scale.",
      name: "Growth opportunity map",
      preset: "boldPop",
      shadow: "glow",
      subtitle: "Spend vs. conversions · revenue-sized bubbles",
    }),
    createDemoChart(datasetVersionId, {
      chartType: "stackedArea",
      encoding: {
        ...monthRegion,
        y: [{ field: "MarketShare", type: "number" }],
      },
      insight:
        "The portfolio expands without sacrificing the regional mix, creating a stable market-share story.",
      name: "Market share composition",
      shadow: "soft",
      showGrid: true,
      subtitle: "Regional market-share evolution",
    }),
    createDemoChart(datasetVersionId, {
      chartType: "groupedBar",
      encoding: {
        ...monthRegion,
        y: [{ field: "Revenue", type: "number" }],
      },
      insight:
        "Grouped comparisons make the widening revenue contribution of every region immediately visible.",
      name: "Regional revenue comparison",
      shadow: "medium",
      showLabels: true,
      subtitle: "Month-by-month regional comparison",
    }),
    createDemoChart(datasetVersionId, {
      chartType: "combo",
      encoding: {
        series: null,
        x: { field: "MarketingSpend", type: "number" },
        y: [
          { field: "Revenue", type: "number" },
          { field: "Profit", type: "number" },
        ],
      },
      insight:
        "Revenue and profit move together, with the profit curve clarifying improving operating leverage.",
      name: "Revenue and profit story",
      shadow: "strong",
      showGrid: true,
      subtitle: "Performance by investment level · column-and-line comparison",
    }),
    createDemoChart(datasetVersionId, {
      alternativeColors: true,
      chartType: "correlation",
      encoding: {
        series: null,
        x: { field: "Region", type: "category" },
        y: [
          { field: "MarketingSpend", type: "number" },
          { field: "Conversions", type: "number" },
        ],
      },
      insight:
        "The positive relationship between spend and conversions creates a clear efficiency discussion.",
      name: "Marketing efficiency correlation",
      preset: "creativeLab",
      shadow: "cinematic",
      subtitle: "Investment efficiency · alternative presentation palette",
    }),
  ];
}
