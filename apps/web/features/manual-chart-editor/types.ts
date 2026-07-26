import type {
  ChartDataTable,
  ChartEditorSnapshot,
  ChartScalar,
} from "@charto/chart-core";
import type { DatasetFieldType } from "@charto/contracts";

export interface ManualEditorField {
  inferredType: DatasetFieldType;
  name: string;
  sourceName: string;
}

export interface ManualEditorModel {
  data: ChartDataTable;
  fields: ManualEditorField[];
  initialSnapshot: ChartEditorSnapshot;
  project: {
    id: string;
    name: string;
  };
}

export interface ManualChartVersion {
  datasetVersionId: string;
  editorState: {
    presentation: NonNullable<ChartEditorSnapshot["presentation"]>;
    visibility: ChartEditorSnapshot["visibility"];
  };
  revision: number;
  savedAt: string;
  specification: ChartEditorSnapshot["specification"];
  version: 1;
}

export type ManualRow = Readonly<Record<string, ChartScalar>>;
