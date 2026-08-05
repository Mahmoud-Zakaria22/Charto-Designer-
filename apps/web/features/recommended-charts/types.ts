import type { ChartDataTable } from "@charto/chart-core";
import type { ChartSpecification, ChartType } from "@charto/contracts";

import type { BrandPackVersion } from "@/features/brand/types";

export interface RecommendationCandidate {
  chartType: ChartType;
  reason: string;
  score: number;
  warnings: string[];
}

export interface RecommendationProfileSummary {
  categoricalColumns: string[];
  missingRatio: number;
  numericColumns: string[];
  rowCount: number;
  sampleSize: number;
  temporalColumns: string[];
}

/**
 * Frontend projection of the approved Phase 11 response. Ranking rules remain
 * in Python; this interface only renders their output.
 */
export interface ChartRecommendationResponse {
  datasetVersionId: string;
  profile: RecommendationProfileSummary;
  recommendations: RecommendationCandidate[];
  rulesVersion: string;
}

export interface RecommendationPreview {
  chartType: ChartType;
  specification: ChartSpecification | null;
}

export interface RecommendedChartsModel {
  brandPack: BrandPackVersion;
  data: ChartDataTable;
  navigation?: {
    dataHref: string;
    editorHref: string;
    projectHref: string;
  };
  previews: RecommendationPreview[];
  project: {
    id: string;
    name: string;
  };
  response: ChartRecommendationResponse;
}

export interface SaveReadyChartDraft {
  datasetVersionId: string;
  specification: ChartSpecification;
  source: "recommendation";
}
