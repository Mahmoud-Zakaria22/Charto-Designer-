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

  it("keeps a locked Brand Pack authoritative over chart-local colors", () => {
    const preview = RECOMMENDED_CHARTS_FIXTURE.previews.find(
      (item) => item.chartType === "combo",
    )?.specification;
    expect(preview).not.toBeNull();
    if (!preview) return;

    const branded = applyBrandPackToSpecification(
      {
        ...preview,
        style: {
          ...preview.style,
          palette: ["#111111", "#222222"],
          preset: "boldPop",
        },
      },
      {
        ...RECOMMENDED_CHARTS_FIXTURE.brandPack,
        chartDefaults: {
          ...RECOMMENDED_CHARTS_FIXTURE.brandPack.chartDefaults,
          lockBrandColors: true,
        },
      },
    );

    expect(branded.style.palette).toEqual(
      RECOMMENDED_CHARTS_FIXTURE.brandPack.palette,
    );
    expect(branded.style.preset).toBe("boldPop");
  });
});
