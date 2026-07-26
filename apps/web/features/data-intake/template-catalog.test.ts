import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { DATA_TEMPLATES } from "@/features/data-intake/template-catalog";

describe("downloadable data templates", () => {
  it("provides every approved family as a nonempty CSV", () => {
    expect(DATA_TEMPLATES).toHaveLength(10);
    expect(new Set(DATA_TEMPLATES.map((template) => template.file)).size).toBe(
      10,
    );

    for (const template of DATA_TEMPLATES) {
      const content = readFileSync(
        resolve(process.cwd(), "public", "data-templates", template.file),
        "utf8",
      );
      const rows = content.trim().split(/\r?\n/);
      expect(template.file).toMatch(/\.csv$/);
      expect(rows.length).toBeGreaterThanOrEqual(3);
      expect(rows[0]).toContain(",");
    }
  });
});
