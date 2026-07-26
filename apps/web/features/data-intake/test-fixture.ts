import type { WorkbookInspection } from "@/features/data-intake/types";

export const WORKBOOK_FIXTURE: WorkbookInspection = {
  fileType: "xlsx",
  limits: {
    maxCellCharacters: 256,
    maxPreviewColumns: 25,
    maxPreviewRows: 25,
    maxScanColumns: 128,
    maxScanRows: 2_000,
    maxSheets: 50,
  },
  namedRanges: [
    {
      destinations: ["Sales!$A$1:$C$4"],
      name: "QuarterlySales",
    },
  ],
  sheets: [
    {
      mergedCells: ["E1:F1"],
      name: "Sales",
      regions: [
        {
          columnCount: 3,
          columns: [
            {
              index: 1,
              inferredType: "text",
              name: "Region",
              nullable: false,
              sampleValues: ["North", "South", "East"],
            },
            {
              index: 2,
              inferredType: "integer",
              name: "Revenue",
              nullable: false,
              sampleValues: [120, 98, 134],
            },
            {
              index: 3,
              inferredType: "integer",
              name: "Target",
              nullable: true,
              sampleValues: [110, 105, 125],
            },
          ],
          headerRow: 1,
          preview: {
            range: "A1:C4",
            rows: [
              ["Region", "Revenue", "Target"],
              ["North", 120, 110],
              ["South", 98, 105],
              ["East", 134, 125],
            ],
            truncatedColumns: false,
            truncatedRows: false,
          },
          range: "A1:C4",
          rowCount: 4,
        },
      ],
      tables: [
        {
          columnCount: 3,
          headerRow: 1,
          name: "SalesTable",
          range: "A1:C4",
          rowCount: 3,
        },
      ],
      visibility: "visible",
      visible: true,
      warnings: [],
    },
    {
      mergedCells: [],
      name: "Archive",
      regions: [
        {
          columnCount: 2,
          columns: [
            {
              index: 1,
              inferredType: "date",
              name: "Date",
              nullable: false,
              sampleValues: ["2025-01-01"],
            },
            {
              index: 2,
              inferredType: "number",
              name: "Value",
              nullable: false,
              sampleValues: [80],
            },
          ],
          headerRow: 1,
          preview: {
            range: "A1:B2",
            rows: [
              ["Date", "Value"],
              ["2025-01-01", 80],
            ],
            truncatedColumns: false,
            truncatedRows: false,
          },
          range: "A1:B2",
          rowCount: 2,
        },
      ],
      tables: [],
      visibility: "hidden",
      visible: false,
      warnings: ["LEGACY_SOURCE_NOTICE"],
    },
  ],
  uploadId: "57e3a360-37c5-42ad-b41f-7d4178ab03ee",
  warnings: [],
};
