import { describe, expect, it } from "vitest";

import {
  createDemoCharts,
  DEMO_ALTERNATIVE_PALETTE,
  DEMO_BRAND_PALETTE,
  DEMO_CSV,
  DEMO_SOURCE_RANGE,
} from "./fixture";

const DATASET_VERSION_ID = "10000000-0000-4000-8000-000000000001";

describe("client demo fixture", () => {
  it("provides a bounded multi-measure regional dataset", () => {
    const rows = DEMO_CSV.trim().split("\n");

    expect(rows).toHaveLength(25);
    expect(rows[0]?.split(",")).toHaveLength(12);
    expect(DEMO_SOURCE_RANGE).toBe("A1:L25");
    expect(rows.at(-1)).toContain("West");
  });

  it("prepares eight saved charts with premium and alternative color stories", () => {
    const charts = createDemoCharts(DATASET_VERSION_ID);
    const types = charts.map((chart) => chart.specification.chartType);

    expect(charts).toHaveLength(8);
    expect(types).toEqual(
      expect.arrayContaining([
        "area",
        "bubble",
        "combo",
        "correlation",
        "groupedBar",
        "line",
        "radar",
        "stackedArea",
      ]),
    );
    expect(
      charts.every(
        (chart) =>
          chart.datasetVersionId === DATASET_VERSION_ID &&
          chart.specification.datasetVersionId === DATASET_VERSION_ID,
      ),
    ).toBe(true);
    expect(
      charts.find((chart) => chart.specification.chartType === "area")
        ?.editorState,
    ).toMatchObject({
      presentation: { colorStyle: "gradient", shadow: "cinematic" },
    });
    expect(
      charts.find((chart) => chart.specification.chartType === "bubble")
        ?.specification.style,
    ).toMatchObject({
      lockBrandColors: false,
      palette: [...DEMO_ALTERNATIVE_PALETTE],
    });
    expect(
      charts.find((chart) => chart.specification.chartType === "correlation")
        ?.specification.encoding.y,
    ).toEqual([
      { field: "MarketingSpend", type: "number" },
      { field: "Conversions", type: "number" },
    ]);
    expect(charts[0]?.specification.style.palette).toEqual([
      ...DEMO_BRAND_PALETTE,
    ]);
  });
});
