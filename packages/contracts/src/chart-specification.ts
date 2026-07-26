import { z } from "zod";

export const CHART_SPECIFICATION_VERSION = 1 as const;

/**
 * Stable product identifiers audited in Phase 0. Engine adapters may support
 * only a declared subset; the shared contract must not rename saved charts.
 */
export const CHART_TYPES = [
  "advancedPie",
  "area",
  "bar",
  "batteryKpi",
  "bell",
  "bellArea",
  "bubble",
  "bulletKpi",
  "bumpChart",
  "butterfly",
  "columnCapsule",
  "columnStackedCreative",
  "columnWave",
  "combo",
  "controlChart",
  "correlation",
  "creativeArea",
  "doughnut",
  "dumbbell",
  "funnel",
  "gaugeSpeedometer",
  "genderPercent",
  "groupedBar",
  "heatMap",
  "heatMapMatrix",
  "histogram",
  "histogramBell",
  "horizontalBar",
  "kpiTiles",
  "line",
  "lollipop",
  "marimekko",
  "matrixDots",
  "multiRing",
  "nestedDonut",
  "npsGauge",
  "orbitBubble",
  "pareto",
  "percentChange",
  "pie",
  "polarArea",
  "progressRing",
  "proHeatMap",
  "quartileBox",
  "radar",
  "radialBurst",
  "radialRace",
  "radialTreemap",
  "rosePie",
  "sankeyFlow",
  "scatter",
  "semiDonut",
  "slopeRibbon",
  "spaghetti",
  "spiralBar",
  "stacked100",
  "stackedArea",
  "stackedBar",
  "stackedHorizontal",
  "thermoKpi",
  "thinRing",
  "treemap",
  "varianceBar",
  "waffle",
  "waterfall",
] as const;

export const CHART_PRESETS = [
  "glassAqua",
  "executive",
  "editorial",
  "fintech",
  "pastelModern",
  "darkGlow",
  "printMinimal",
  "boldPop",
  "creativeLab",
  "bold",
  "minimal",
] as const;

export const ENCODING_TYPES = ["category", "number", "temporal"] as const;

export const DATASET_FIELD_TYPES = [
  "boolean",
  "integer",
  "number",
  "text",
] as const;

export type ChartType = (typeof CHART_TYPES)[number];
export type ChartPreset = (typeof CHART_PRESETS)[number];
export type EncodingType = (typeof ENCODING_TYPES)[number];
export type DatasetFieldType = (typeof DATASET_FIELD_TYPES)[number];

function hasControlCharacter(value: string, allowLineBreaks = false): boolean {
  return [...value].some((character) => {
    const codePoint = character.codePointAt(0) ?? 0;
    if (
      allowLineBreaks &&
      (codePoint === 9 || codePoint === 10 || codePoint === 13)
    ) {
      return false;
    }
    return codePoint < 32 || codePoint === 127;
  });
}

const fieldNameSchema = z
  .string()
  .min(1)
  .max(120)
  .refine(
    (value) => value === value.trim() && !hasControlCharacter(value),
    "Field names cannot have surrounding whitespace or control characters.",
  );

const contentTextSchema = z
  .string()
  .max(500)
  .refine(
    (value) => !hasControlCharacter(value, true),
    "Content cannot contain control characters.",
  );

export const chartFieldEncodingSchema = z.strictObject({
  field: fieldNameSchema,
  type: z.enum(ENCODING_TYPES),
});

export const chartEncodingSchema = z
  .strictObject({
    x: chartFieldEncodingSchema,
    y: z.array(chartFieldEncodingSchema).min(1).max(16),
    series: chartFieldEncodingSchema.nullable(),
  })
  .superRefine((encoding, context) => {
    const seen = new Map<string, string>([[encoding.x.field, "x"]]);
    encoding.y.forEach((field, index) => {
      const previous = seen.get(field.field);
      if (previous) {
        context.addIssue({
          code: "custom",
          message: `Field is already encoded as ${previous}.`,
          path: ["y", index, "field"],
        });
      } else {
        seen.set(field.field, `y[${index}]`);
      }
    });
    if (encoding.series) {
      const previous = seen.get(encoding.series.field);
      if (previous) {
        context.addIssue({
          code: "custom",
          message: `Field is already encoded as ${previous}.`,
          path: ["series", "field"],
        });
      }
    }
  });

const hexColorSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/u, "Colors must use six-digit HEX notation.");

export const chartStyleSchema = z.strictObject({
  lockBrandColors: z.boolean().optional(),
  palette: z.array(hexColorSchema).min(1).max(12).optional(),
  preset: z.enum(CHART_PRESETS).optional(),
  showGrid: z.boolean().optional(),
  showLabels: z.boolean().optional(),
  showLegend: z.boolean().optional(),
});

export const chartContentSchema = z.strictObject({
  insight: contentTextSchema,
  subtitle: contentTextSchema,
  title: contentTextSchema.min(1).max(200),
});

export const chartSpecificationSchema = z.strictObject({
  version: z.literal(CHART_SPECIFICATION_VERSION),
  chartType: z.enum(CHART_TYPES),
  datasetVersionId: z.uuid(),
  encoding: chartEncodingSchema,
  style: chartStyleSchema,
  content: chartContentSchema,
});

export type ChartFieldEncoding = z.infer<typeof chartFieldEncodingSchema>;
export type ChartEncoding = z.infer<typeof chartEncodingSchema>;
export type ChartStyle = z.infer<typeof chartStyleSchema>;
export type ChartContent = z.infer<typeof chartContentSchema>;
export type ChartSpecification = z.infer<typeof chartSpecificationSchema>;

export interface DatasetFieldSchema {
  inferredType: DatasetFieldType;
  name: string;
  nullable: boolean;
  sourceName: string;
}

export interface ChartStyleDefaults<TPreset extends ChartPreset = ChartPreset> {
  lockBrandColors: boolean;
  palette: readonly string[];
  preset: TPreset;
  showGrid: boolean;
  showLabels: boolean;
  showLegend: boolean;
}

export type ChartStyleOverride<TPreset extends ChartPreset = ChartPreset> =
  Partial<Omit<ChartStyleDefaults<TPreset>, "palette">> & {
    palette?: readonly string[];
  };

export interface ResolvedChartStyle<
  TPreset extends ChartPreset = ChartPreset,
> extends Omit<ChartStyleDefaults<TPreset>, "palette"> {
  palette: string[];
}

/**
 * Applies chart-local values over an immutable Brand Pack snapshot.
 * Arrays and the returned object are always cloned.
 */
export function resolveChartStyle<TPreset extends ChartPreset>(
  defaults: ChartStyleDefaults<TPreset>,
  override: ChartStyleOverride<TPreset> = {},
): ResolvedChartStyle<TPreset> {
  return {
    ...defaults,
    ...override,
    palette: [...(override.palette ?? defaults.palette)],
  };
}
