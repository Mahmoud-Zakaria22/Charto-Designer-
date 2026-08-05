import { CHART_TYPES, DATASET_FIELD_TYPES } from "@charto/contracts";
import { z } from "zod";

const scalarSchema = z.union([z.boolean(), z.number(), z.string(), z.null()]);

export const datasetVersionSchema = z.object({
  datasetVersionId: z.uuid(),
  rowCount: z.number().int().nonnegative(),
  schema: z.array(
    z.object({
      inferredType: z.enum(DATASET_FIELD_TYPES),
      name: z.string().min(1).max(120),
      nullable: z.boolean(),
      sourceName: z.string().min(1).max(120),
    }),
  ),
  preview: z.array(z.array(scalarSchema)),
});

export const chartRecommendationResponseSchema = z.object({
  datasetVersionId: z.uuid(),
  profile: z.object({
    categoricalColumns: z.array(z.string()),
    missingRatio: z.number().min(0).max(1),
    numericColumns: z.array(z.string()),
    rowCount: z.number().int().nonnegative(),
    sampleSize: z.number().int().nonnegative(),
    temporalColumns: z.array(z.string()),
  }),
  recommendations: z.array(
    z.object({
      chartType: z.enum(CHART_TYPES),
      reason: z.string().min(1).max(400),
      score: z.number().min(0).max(1),
      warnings: z.array(z.string()).max(8),
    }),
  ),
  rulesVersion: z.string().min(1),
});
