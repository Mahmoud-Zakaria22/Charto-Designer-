import { resolveChartStyle, type ChartSpecification } from "@charto/contracts";

import type { BrandPackVersion } from "@/features/brand/types";

export function applyBrandPackToSpecification(
  specification: ChartSpecification,
  brandPack: Pick<BrandPackVersion, "chartDefaults" | "palette">,
): ChartSpecification {
  const chartOverride = brandPack.chartDefaults.lockBrandColors
    ? {
        ...specification.style,
        lockBrandColors: true,
        palette: brandPack.palette,
      }
    : specification.style;

  return {
    ...specification,
    encoding: {
      ...specification.encoding,
      series: specification.encoding.series
        ? { ...specification.encoding.series }
        : null,
      x: { ...specification.encoding.x },
      y: specification.encoding.y.map((field) => ({ ...field })),
    },
    style: resolveChartStyle(
      {
        ...brandPack.chartDefaults,
        palette: brandPack.palette,
      },
      chartOverride,
    ),
    content: { ...specification.content },
  };
}
