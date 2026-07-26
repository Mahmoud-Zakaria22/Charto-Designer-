import { describe, expect, it } from "vitest";

import {
  DEFAULT_BRAND_PALETTE,
  DEFAULT_BRAND_TYPOGRAPHY,
  DEFAULT_CHART_DEFAULTS,
  resolveChartBrandDefaults,
  type BrandPackVersion,
} from "@/features/brand/types";

const brandPack: BrandPackVersion = {
  chartDefaults: DEFAULT_CHART_DEFAULTS,
  createdAt: new Date("2026-07-26T00:00:00Z"),
  id: "brand-version",
  logo: null,
  logoPlacement: "top-left",
  name: "Charto Brand",
  palette: [...DEFAULT_BRAND_PALETTE],
  projectId: "project",
  typography: DEFAULT_BRAND_TYPOGRAPHY,
  version: 1,
};

describe("resolveChartBrandDefaults", () => {
  it("inherits the Brand Pack when a chart has no overrides", () => {
    expect(resolveChartBrandDefaults(brandPack)).toEqual({
      ...DEFAULT_CHART_DEFAULTS,
      palette: DEFAULT_BRAND_PALETTE,
    });
  });

  it("allows chart-level colors without mutating the Brand Pack", () => {
    const chartPalette = ["#6A4BBC", ...DEFAULT_BRAND_PALETTE.slice(1)];
    const resolved = resolveChartBrandDefaults(brandPack, {
      palette: chartPalette,
      showLegend: true,
    });

    expect(resolved.palette).toEqual(chartPalette);
    expect(resolved.showLegend).toBe(true);
    expect(brandPack.palette).toEqual(DEFAULT_BRAND_PALETTE);
    expect(brandPack.chartDefaults.showLegend).toBe(false);
  });
});
