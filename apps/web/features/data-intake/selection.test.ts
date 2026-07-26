import { describe, expect, it } from "vitest";

import {
  createDefaultMapping,
  getSourceOptions,
  mappingStorageKey,
  resolveRegion,
} from "@/features/data-intake/selection";
import { WORKBOOK_FIXTURE } from "@/features/data-intake/test-fixture";

describe("workbook review selection", () => {
  it("exposes table, detected range, and named range choices", () => {
    const sheet = WORKBOOK_FIXTURE.sheets[0]!;
    const options = getSourceOptions(WORKBOOK_FIXTURE, sheet);

    expect(options.map((option) => option.kind)).toEqual([
      "table",
      "range",
      "named-range",
    ]);
    expect(resolveRegion(sheet, options[0])?.range).toBe("A1:C4");
  });

  it("creates deterministic mapping defaults from server-inferred types", () => {
    const sheet = WORKBOOK_FIXTURE.sheets[0]!;
    const option = getSourceOptions(WORKBOOK_FIXTURE, sheet)[0];
    const region = resolveRegion(sheet, option);

    expect(createDefaultMapping(region)).toEqual({
      categoryColumn: 1,
      seriesColumn: null,
      valueColumns: [2, 3],
    });
    expect(mappingStorageKey(sheet, option)).toContain("Sales:table:");
  });
});
