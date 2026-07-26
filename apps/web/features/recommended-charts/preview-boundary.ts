import type { ChartDataTable } from "@charto/chart-core";
import type { ChartSpecification, ChartType } from "@charto/contracts";

import type { RecommendationPreview } from "./types";

/**
 * Fail closed when preview material does not belong to the recommended chart
 * and immutable normalized dataset version.
 */
export function getCompatiblePreview(
  previews: RecommendationPreview[],
  chartType: ChartType,
  data: ChartDataTable,
  responseDatasetVersionId: string,
): ChartSpecification | null {
  if (data.datasetVersionId !== responseDatasetVersionId) return null;
  const specification = previews.find(
    (preview) => preview.chartType === chartType,
  )?.specification;
  if (
    !specification ||
    specification.chartType !== chartType ||
    specification.datasetVersionId !== responseDatasetVersionId
  ) {
    return null;
  }
  return specification;
}
