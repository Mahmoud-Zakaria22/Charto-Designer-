import { describe, expect, it } from "vitest";

import { createRecommendationPreview } from "./create-preview";
import type { ChartRecommendationResponse } from "./types";

const response: ChartRecommendationResponse = {
  datasetVersionId: "10000000-0000-4000-8000-000000000008",
  profile: {
    categoricalColumns: ["region"],
    missingRatio: 0,
    numericColumns: ["sales"],
    rowCount: 3,
    sampleSize: 3,
    temporalColumns: [],
  },
  recommendations: [],
  rulesVersion: "1.0.0",
};

const fields = [
  {
    inferredType: "text" as const,
    name: "region",
    nullable: false,
    sourceName: "Region",
  },
  {
    inferredType: "number" as const,
    name: "sales",
    nullable: false,
    sourceName: "Sales",
  },
];

describe("recommendation preview bridge", () => {
  it("binds a supported recommendation to normalized fields", () => {
    const preview = createRecommendationPreview(
      {
        chartType: "bar",
        reason: "A clear category comparison.",
        score: 0.86,
        warnings: [],
      },
      fields,
      response,
    );

    expect(preview.specification).toMatchObject({
      chartType: "bar",
      datasetVersionId: response.datasetVersionId,
      encoding: {
        x: { field: "region", type: "category" },
        y: [{ field: "sales", type: "number" }],
      },
    });
  });

  it("binds a second-wave recommendation to normalized fields", () => {
    const preview = createRecommendationPreview(
      {
        chartType: "waterfall",
        reason: "Ordered contributions build to a total.",
        score: 0.81,
        warnings: [],
      },
      fields,
      response,
    );

    expect(preview.specification).toMatchObject({
      chartType: "waterfall",
      encoding: {
        x: { field: "region", type: "category" },
        y: [{ field: "sales", type: "number" }],
      },
    });
  });

  it("binds a creative recommendation now that every chart type renders", () => {
    const preview = createRecommendationPreview(
      {
        chartType: "kpiTiles",
        reason: "A compact KPI view.",
        score: 0.96,
        warnings: [],
      },
      fields,
      response,
    );
    expect(preview.specification).toMatchObject({ chartType: "kpiTiles" });
  });

  it("still fails closed when no numeric measure is available", () => {
    const preview = createRecommendationPreview(
      {
        chartType: "bar",
        reason: "A clear category comparison.",
        score: 0.86,
        warnings: [],
      },
      [fields[0]!],
      { ...response, profile: { ...response.profile, numericColumns: [] } },
    );
    expect(preview.specification).toBeNull();
  });
});
