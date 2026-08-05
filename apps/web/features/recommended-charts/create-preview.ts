import {
  SUPPORTED_CHART_TYPES,
  TWO_MEASURE_CHART_TYPES,
} from "@charto/chart-core";
import type {
  ChartSpecification,
  ChartType,
  DatasetFieldSchema,
  EncodingType,
} from "@charto/contracts";

import type {
  ChartRecommendationResponse,
  RecommendationCandidate,
  RecommendationPreview,
} from "./types";

function isSupportedChartType(
  chartType: ChartType,
): chartType is (typeof SUPPORTED_CHART_TYPES)[number] {
  return SUPPORTED_CHART_TYPES.some((candidate) => candidate === chartType);
}

/** Charts that read more than one measure per row. */
const MULTI_MEASURE_CHART_TYPES: readonly ChartType[] = [
  "bulletKpi",
  "bumpChart",
  "correlation",
  "heatMapMatrix",
  "marimekko",
  "quartileBox",
  "radar",
  "slopeRibbon",
  "spaghetti",
  "stackedArea",
];

function measureLimit(chartType: ChartType): number {
  return TWO_MEASURE_CHART_TYPES.some((candidate) => candidate === chartType) ||
    MULTI_MEASURE_CHART_TYPES.includes(chartType)
    ? 6
    : 1;
}

function encodingType(
  field: DatasetFieldSchema,
  response: ChartRecommendationResponse,
): EncodingType {
  if (response.profile.temporalColumns.includes(field.name)) return "temporal";
  return ["integer", "number"].includes(field.inferredType)
    ? "number"
    : "category";
}

export function createRecommendationPreview(
  candidate: RecommendationCandidate,
  fields: DatasetFieldSchema[],
  response: ChartRecommendationResponse,
): RecommendationPreview {
  if (!isSupportedChartType(candidate.chartType)) {
    return { chartType: candidate.chartType, specification: null };
  }

  const numeric = fields.filter((field) =>
    ["integer", "number"].includes(field.inferredType),
  );
  const relationship = [
    "bubble",
    "scatter",
    "bell",
    "bellArea",
    "histogram",
    "histogramBell",
  ].includes(candidate.chartType);
  const x = relationship
    ? numeric[0]
    : (fields.find((field) =>
        response.profile.temporalColumns.includes(field.name),
      ) ??
      fields.find((field) =>
        response.profile.categoricalColumns.includes(field.name),
      ) ??
      fields.find(
        (field) => !["integer", "number"].includes(field.inferredType),
      ));
  const measures = numeric
    .filter((field) => field.name !== x?.name)
    .slice(0, measureLimit(candidate.chartType));

  if (!x || !measures.length) {
    return { chartType: candidate.chartType, specification: null };
  }

  const specification: ChartSpecification = {
    chartType: candidate.chartType,
    content: {
      insight: candidate.reason,
      subtitle: `Normalized dataset · ${response.profile.rowCount} rows`,
      title: `${measures.map((field) => field.sourceName).join(" and ")} by ${x.sourceName}`,
    },
    datasetVersionId: response.datasetVersionId,
    encoding: {
      series: null,
      x: { field: x.name, type: encodingType(x, response) },
      y: measures.map((field) => ({ field: field.name, type: "number" })),
    },
    style: {},
    version: 1,
  };
  return { chartType: candidate.chartType, specification };
}
