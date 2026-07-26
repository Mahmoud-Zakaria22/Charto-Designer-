export type JsonScalar = boolean | number | string | null;

export type InferredType =
  | "empty"
  | "boolean"
  | "integer"
  | "number"
  | "date"
  | "datetime"
  | "text"
  | "mixed";

export interface UploadGrant {
  expiresAt: string;
  requiredMethod: "PUT";
  uploadId: string;
  uploadUrl: string;
}

export interface ColumnInspection {
  index: number;
  inferredType: InferredType;
  name: string;
  nullable: boolean;
  sampleValues: JsonScalar[];
}

export interface PreviewInspection {
  range: string;
  rows: JsonScalar[][];
  truncatedColumns: boolean;
  truncatedRows: boolean;
}

export interface RegionInspection {
  columnCount: number;
  columns: ColumnInspection[];
  headerRow: number | null;
  preview: PreviewInspection;
  range: string;
  rowCount: number;
}

export interface TableInspection {
  columnCount: number;
  headerRow: number;
  name: string;
  range: string;
  rowCount: number;
}

export interface SheetInspection {
  mergedCells: string[];
  name: string;
  regions: RegionInspection[];
  tables: TableInspection[];
  visibility: "visible" | "hidden" | "veryHidden";
  visible: boolean;
  warnings: string[];
}

export interface NamedRangeInspection {
  destinations: string[];
  name: string;
}

export interface WorkbookInspection {
  fileType: "xlsx" | "xls" | "csv";
  limits: {
    maxCellCharacters: number;
    maxPreviewColumns: number;
    maxPreviewRows: number;
    maxScanColumns: number;
    maxScanRows: number;
    maxSheets: number;
  };
  namedRanges: NamedRangeInspection[];
  sheets: SheetInspection[];
  uploadId: string;
  warnings: string[];
}

export type UploadStage = "hashing" | "grant" | "uploading" | "inspecting";

export interface DataSourceOption {
  id: string;
  kind: "table" | "range" | "named-range";
  label: string;
  range: string;
}

export interface ColumnMapping {
  categoryColumn: number | null;
  seriesColumn: number | null;
  valueColumns: number[];
}
