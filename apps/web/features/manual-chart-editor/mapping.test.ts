import { describe, expect, it } from "vitest";

import { MANUAL_EDITOR_FIXTURE } from "./fixtures";
import { validateManualMapping } from "./mapping";

describe("validateManualMapping", () => {
  it("accepts the normalized fixture mapping", () => {
    expect(
      validateManualMapping(
        MANUAL_EDITOR_FIXTURE.initialSnapshot.specification.encoding,
        MANUAL_EDITOR_FIXTURE.fields,
      ),
    ).toEqual([]);
  });

  it("rejects missing, duplicate, and nonnumeric measure mappings", () => {
    expect(
      validateManualMapping(
        {
          series: null,
          x: { field: "period", type: "category" },
          y: [{ field: "period", type: "number" }],
        },
        MANUAL_EDITOR_FIXTURE.fields,
      ),
    ).toEqual([
      "Each mapped field must have one role.",
      "period is not a numeric normalized measure.",
    ]);
  });
});
