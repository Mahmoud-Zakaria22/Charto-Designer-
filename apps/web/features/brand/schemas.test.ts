import { describe, expect, it } from "vitest";

import { brandPackFormSchema } from "@/features/brand/schemas";
import { DEFAULT_BRAND_PALETTE } from "@/features/brand/types";

const validInput = {
  bodyFont: "Inter",
  headingFont: "Inter Tight",
  lockBrandColors: "on",
  logoPlacement: "top-left",
  name: "Northwind Brand",
  palette: [...DEFAULT_BRAND_PALETTE],
  preset: "executive",
  projectId: "8f9ea9f4-8bed-43cb-b4e5-d38dd11f7aa6",
  showGrid: null,
  showLabels: "on",
  showLegend: null,
};

describe("brandPackFormSchema", () => {
  it("normalizes colors and checkbox defaults", () => {
    const parsed = brandPackFormSchema.parse({
      ...validInput,
      palette: DEFAULT_BRAND_PALETTE.map((color) => color.toLowerCase()),
    });

    expect(parsed.palette).toEqual(DEFAULT_BRAND_PALETTE);
    expect(parsed.lockBrandColors).toBe(true);
    expect(parsed.showGrid).toBe(false);
    expect(parsed.showLabels).toBe(true);
    expect(parsed.showLegend).toBe(false);
  });

  it("rejects unsafe fonts, incomplete palettes, and invalid projects", () => {
    expect(
      brandPackFormSchema.safeParse({
        ...validInput,
        headingFont: "url(javascript:bad)",
      }).success,
    ).toBe(false);
    expect(
      brandPackFormSchema.safeParse({
        ...validInput,
        palette: ["#014B63"],
      }).success,
    ).toBe(false);
    expect(
      brandPackFormSchema.safeParse({
        ...validInput,
        projectId: "not-a-project",
      }).success,
    ).toBe(false);
  });
});
