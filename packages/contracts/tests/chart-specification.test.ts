import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  CHART_PRESETS,
  CHART_SPECIFICATION_VERSION,
  CHART_TYPES,
  chartSpecificationSchema,
  resolveChartStyle,
  type ChartSpecification,
  type DatasetFieldSchema,
} from "../src";

interface Fixture {
  registries: {
    chartTypes: string[];
    presets: string[];
  };
  bindingErrors: Array<{
    datasetSchema: DatasetFieldSchema[];
    expectedIssues: unknown[];
    name: string;
    spec: unknown;
  }>;
  invalid: Array<{ name: string; spec: unknown }>;
  valid: Array<{
    datasetSchema: DatasetFieldSchema[];
    name: string;
    spec: unknown;
  }>;
}

const fixture = JSON.parse(
  readFileSync(
    new URL("../fixtures/chart-specification.json", import.meta.url),
    "utf8",
  ),
) as Fixture;

describe("chartSpecificationSchema", () => {
  it("preserves every audited chart identifier under schema version 1", () => {
    expect(CHART_TYPES).toEqual(fixture.registries.chartTypes);
    expect(CHART_PRESETS).toEqual(fixture.registries.presets);
    expect(CHART_SPECIFICATION_VERSION).toBe(1);
  });

  for (const example of fixture.valid) {
    it(`accepts shared fixture: ${example.name}`, () => {
      expect(chartSpecificationSchema.parse(example.spec)).toEqual(
        example.spec,
      );
    });
  }

  for (const example of fixture.invalid) {
    it(`rejects shared fixture: ${example.name}`, () => {
      expect(chartSpecificationSchema.safeParse(example.spec).success).toBe(
        false,
      );
    });
  }
});

describe("resolveChartStyle", () => {
  it("applies chart overrides without mutating Brand Pack defaults", () => {
    const defaults = {
      lockBrandColors: true,
      palette: ["#014B63", "#087F86"],
      preset: "executive" as const,
      showGrid: false,
      showLabels: true,
      showLegend: false,
    };

    const resolved = resolveChartStyle(defaults, {
      palette: ["#CC2F67"],
      showLegend: true,
    });

    expect(resolved).toEqual({
      ...defaults,
      palette: ["#CC2F67"],
      showLegend: true,
    });
    expect(defaults.palette).toEqual(["#014B63", "#087F86"]);
    expect(resolved.palette).not.toBe(defaults.palette);
  });
});

export function parseFixtureSpecification(value: unknown): ChartSpecification {
  return chartSpecificationSchema.parse(value);
}
