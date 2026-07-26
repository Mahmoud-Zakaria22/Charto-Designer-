import { describe, expect, it } from "vitest";

import {
  uploadGrantRequestSchema,
  workbookInspectionSchema,
} from "@/features/data-intake/schemas";
import { WORKBOOK_FIXTURE } from "@/features/data-intake/test-fixture";

describe("Data Setup contracts", () => {
  it("accepts the bounded Phase 6 workbook response", () => {
    expect(workbookInspectionSchema.parse(WORKBOOK_FIXTURE)).toEqual(
      WORKBOOK_FIXTURE,
    );
  });

  it("rejects oversized grants and previews", () => {
    expect(
      uploadGrantRequestSchema.safeParse({
        filename: "large.xlsx",
        mimeType:
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        sha256: "a".repeat(64),
        sizeBytes: 20_971_521,
      }).success,
    ).toBe(false);

    const oversized = structuredClone(WORKBOOK_FIXTURE);
    oversized.sheets[0]!.regions[0]!.preview.rows = Array.from(
      { length: 26 },
      () => ["unsafe"],
    );
    expect(workbookInspectionSchema.safeParse(oversized).success).toBe(false);
  });
});
