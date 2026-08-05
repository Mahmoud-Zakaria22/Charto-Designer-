import {
  AXIS_NUMBER_FORMATS,
  CHART_COLOR_STYLES,
  CHART_COLUMN_SHAPES,
  CHART_ELEMENT_PARTS,
  CHART_LABEL_POSITIONS,
  CHART_LABEL_SHADOWS,
  CHART_LABEL_SHAPES,
  CHART_SHADOWS,
  CHART_SIZE_PRESETS,
} from "@charto/chart-core";
import { chartSpecificationSchema } from "@charto/contracts";
import { z } from "zod";

const chartPresentationSchema = z.strictObject({
  axisNumberFormat: z.enum(AXIS_NUMBER_FORMATS),
  background: z.string().regex(/^#[0-9A-Fa-f]{6}$/u),
  barRadius: z.number().min(0).max(28),
  chartSize: z.enum(CHART_SIZE_PRESETS),
  colorStyle: z.enum(CHART_COLOR_STYLES).optional(),
  columnShape: z.enum(CHART_COLUMN_SHAPES).optional(),
  columnWidth: z.number().min(20).max(100),
  labelPosition: z.enum(CHART_LABEL_POSITIONS).optional(),
  labelShadow: z.enum(CHART_LABEL_SHADOWS).optional(),
  labelShape: z.enum(CHART_LABEL_SHAPES).optional(),
  shadow: z.enum(CHART_SHADOWS),
});

export const chartEditorStateSchema = z.strictObject({
  presentation: chartPresentationSchema,
  visibility: z.strictObject({
    hiddenDataIndices: z.array(z.number().int().nonnegative()),
    hiddenParts: z.array(z.enum(CHART_ELEMENT_PARTS)),
  }),
});

export const manualChartVersionRequestSchema = z.strictObject({
  chartId: z.uuid().nullable(),
  editorState: chartEditorStateSchema,
  name: z.string().trim().min(1).max(120),
  specification: chartSpecificationSchema,
});

export const manualChartExportRequestSchema =
  manualChartVersionRequestSchema.extend({
    format: z.enum(["png", "pptx"]),
    transparentBackground: z.boolean(),
  });

export const exportJobResponseSchema = z.object({
  errorMessage: z.string().nullable().optional(),
  filename: z.string().nullable().optional(),
  id: z.uuid(),
  status: z.enum(["pending", "running", "completed", "failed"]),
  warnings: z.array(z.string()).default([]),
});

export type ManualChartVersionRequest = z.infer<
  typeof manualChartVersionRequestSchema
>;
export type ManualChartExportRequest = z.infer<
  typeof manualChartExportRequestSchema
>;
