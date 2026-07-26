import { describe, expect, it } from "vitest";

import { RECOMMENDED_CHARTS_FIXTURE } from "./fixtures";
import { applyBrandPackToSpecification } from "./brand-style";

describe("applyBrandPackToSpecification", () => {
  it("applies the project Brand Pack without mutating either input", () => {
    const preview = RECOMMENDED_CHARTS_FIXTURE.previews.find(
      (item) => item.chartType === "combo",
    )?.specification;
    expect(preview).not.toBeNull();
    if (!preview) return;

    const before = JSON.stringify(preview);
    const branded = applyBrandPackToSpecification(
      preview,
      RECOMMENDED_CHARTS_FIXTURE.brandPack,
    );

    expect(branded.style).toEqual({
      ...RECOMMENDED_CHARTS_FIXTURE.brandPack.chartDefaults,
      palette: RECOMMENDED_CHARTS_FIXTURE.brandPack.palette,
    });
    expect(branded.style.palette).not.toBe(
      RECOMMENDED_CHARTS_FIXTURE.brandPack.palette,
    );
    expect(JSON.stringify(preview)).toBe(before);
  });
});
