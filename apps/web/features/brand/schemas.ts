import { z } from "zod";

import {
  BRAND_BODY_FONTS,
  BRAND_HEADING_FONTS,
  BRAND_PRESETS,
  LOGO_PLACEMENTS,
} from "@/features/brand/types";

export const MAX_BRAND_LOGO_BYTES = 2 * 1024 * 1024;

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Use a six-digit HEX color.")
  .transform((value) => value.toUpperCase());

function checkbox(value: unknown): boolean {
  return value === "on" || value === "true" || value === true;
}

export const brandPackFormSchema = z.object({
  bodyFont: z.enum(BRAND_BODY_FONTS),
  headingFont: z.enum(BRAND_HEADING_FONTS),
  lockBrandColors: z.preprocess(checkbox, z.boolean()),
  logoPlacement: z.enum(LOGO_PLACEMENTS),
  name: z.string().trim().min(1).max(80),
  palette: z.array(hexColorSchema).length(6),
  preset: z.enum(BRAND_PRESETS),
  projectId: z.uuid(),
  showGrid: z.preprocess(checkbox, z.boolean()),
  showLabels: z.preprocess(checkbox, z.boolean()),
  showLegend: z.preprocess(checkbox, z.boolean()),
});

export const brandRouteSchema = z.object({
  assetId: z.uuid(),
  projectId: z.uuid(),
});
