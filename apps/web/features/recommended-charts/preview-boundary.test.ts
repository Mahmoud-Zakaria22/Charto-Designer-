import { describe, expect, it } from "vitest";

import { RECOMMENDED_CHARTS_FIXTURE } from "./fixtures";
import { getCompatiblePreview } from "./preview-boundary";

describe("getCompatiblePreview", () => {
  it("returns only an exact chart and dataset-version match", () => {
    expect(
      getCompatiblePreview(
        RECOMMENDED_CHARTS_FIXTURE.previews,
        "combo",
        RECOMMENDED_CHARTS_FIXTURE.data,
        RECOMMENDED_CHARTS_FIXTURE.response.datasetVersionId,
      )?.chartType,
    ).toBe("combo");
    expect(
      getCompatiblePreview(
        RECOMMENDED_CHARTS_FIXTURE.previews,
        "stacked100",
        RECOMMENDED_CHARTS_FIXTURE.data,
        RECOMMENDED_CHARTS_FIXTURE.response.datasetVersionId,
      ),
    ).toBeNull();
  });

  it("fails closed when the normalized dataset identity changes", () => {
    expect(
      getCompatiblePreview(
        RECOMMENDED_CHARTS_FIXTURE.previews,
        "combo",
        {
          ...RECOMMENDED_CHARTS_FIXTURE.data,
          datasetVersionId: "20000000-0000-4000-8000-000000000001",
        },
        RECOMMENDED_CHARTS_FIXTURE.response.datasetVersionId,
      ),
    ).toBeNull();
  });
});
