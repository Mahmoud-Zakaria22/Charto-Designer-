import { readFileSync } from "node:fs";

import {
  chartSpecificationSchema,
  type DatasetFieldSchema,
} from "@charto/contracts";
import { describe, expect, it } from "vitest";

import { validateChartDatasetBindings } from "../src";

interface Fixture {
  bindingErrors: Array<{
    datasetSchema: DatasetFieldSchema[];
    expectedIssues: unknown[];
    name: string;
    spec: unknown;
  }>;
  valid: Array<{
    datasetSchema: DatasetFieldSchema[];
    name: string;
    spec: unknown;
  }>;
}

const fixture = JSON.parse(
  readFileSync(
    new URL(
      "../../contracts/fixtures/chart-specification.json",
      import.meta.url,
    ),
    "utf8",
  ),
) as Fixture;

describe("validateChartDatasetBindings", () => {
  for (const example of fixture.valid) {
    it(`accepts shared fixture bindings: ${example.name}`, () => {
      const specification = chartSpecificationSchema.parse(example.spec);
      expect(
        validateChartDatasetBindings(specification, example.datasetSchema),
      ).toEqual([]);
    });
  }

  for (const example of fixture.bindingErrors) {
    it(`reports shared fixture bindings: ${example.name}`, () => {
      const specification = chartSpecificationSchema.parse(example.spec);
      expect(
        validateChartDatasetBindings(specification, example.datasetSchema),
      ).toEqual(example.expectedIssues);
    });
  }
});
