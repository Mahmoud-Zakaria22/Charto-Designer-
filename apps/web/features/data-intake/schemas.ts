import { z } from "zod";

const jsonScalarSchema = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.null(),
]);

const columnSchema = z.object({
  index: z.number().int().positive(),
  inferredType: z.enum([
    "empty",
    "boolean",
    "integer",
    "number",
    "date",
    "datetime",
    "text",
    "mixed",
  ]),
  name: z.string().max(120),
  nullable: z.boolean(),
  sampleValues: z.array(jsonScalarSchema).max(5),
});

const previewSchema = z.object({
  range: z.string().min(1),
  rows: z.array(z.array(jsonScalarSchema).max(25)).max(25),
  truncatedColumns: z.boolean(),
  truncatedRows: z.boolean(),
});

const regionSchema = z.object({
  columnCount: z.number().int().positive(),
  columns: z.array(columnSchema).max(128),
  headerRow: z.number().int().positive().nullable(),
  preview: previewSchema,
  range: z.string().min(1),
  rowCount: z.number().int().positive(),
});

const tableSchema = z.object({
  columnCount: z.number().int().positive(),
  headerRow: z.number().int().positive(),
  name: z.string().min(1),
  range: z.string().min(1),
  rowCount: z.number().int().nonnegative(),
});

export const workbookInspectionSchema = z.object({
  fileType: z.enum(["xlsx", "xls", "csv"]),
  limits: z.object({
    maxCellCharacters: z.number().int().positive(),
    maxPreviewColumns: z.number().int().positive(),
    maxPreviewRows: z.number().int().positive(),
    maxScanColumns: z.number().int().positive(),
    maxScanRows: z.number().int().positive(),
    maxSheets: z.number().int().positive(),
  }),
  namedRanges: z
    .array(
      z.object({
        destinations: z.array(z.string()).max(50),
        name: z.string().min(1),
      }),
    )
    .max(100),
  sheets: z
    .array(
      z.object({
        mergedCells: z.array(z.string()).max(100),
        name: z.string().min(1),
        regions: z.array(regionSchema).max(50),
        tables: z.array(tableSchema).max(50),
        visibility: z.enum(["visible", "hidden", "veryHidden"]),
        visible: z.boolean(),
        warnings: z.array(z.string()),
      }),
    )
    .max(50),
  uploadId: z.uuid(),
  warnings: z.array(z.string()),
});

export const uploadGrantRequestSchema = z.object({
  filename: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(128),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  sizeBytes: z.number().int().positive().max(20_971_520),
});

export const uploadGrantSchema = z.object({
  expiresAt: z.iso.datetime({ offset: true }),
  requiredMethod: z.literal("PUT"),
  uploadId: z.uuid(),
  uploadUrl: z.string().startsWith("/api/data/uploads/"),
});

export const pythonUploadGrantSchema = z.object({
  expiresAt: z.iso.datetime({ offset: true }),
  requiredMethod: z.literal("PUT"),
  uploadId: z.uuid(),
  uploadUrl: z.string().startsWith("/v1/uploads/"),
});

export const uploadIdSchema = z.uuid();

export const dataApiErrorSchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
});

export const prepareDatasetRequestSchema = z.object({
  headerRow: z.number().int().positive().nullable(),
  mapping: z.object({
    categoryColumn: z.number().int().positive(),
    seriesColumn: z.number().int().positive().nullable(),
    valueColumns: z.array(z.number().int().positive()).min(1).max(128),
  }),
  sourceRange: z.string().regex(/^[A-Z]{1,3}[1-9]\d*:[A-Z]{1,3}[1-9]\d*$/u),
  sourceSheet: z.string().trim().min(1).max(120),
  uploadId: z.uuid(),
});

export const datasetResponseSchema = z.object({
  datasetId: z.uuid(),
});

export const cleaningRunResponseSchema = z.object({
  cleaningRunId: z.uuid(),
  findings: z
    .array(
      z.object({
        actionable: z.boolean(),
        destructive: z.boolean(),
        id: z.uuid(),
        suggestedAction: z.string(),
      }),
    )
    .max(10_000),
});

export const preparedDatasetVersionSchema = z.object({
  datasetVersionId: z.uuid(),
  findingCount: z.number().int().nonnegative(),
  keptSourceValueCount: z.number().int().nonnegative(),
  rowCount: z.number().int().nonnegative(),
});
