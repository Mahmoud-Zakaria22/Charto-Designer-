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
  brandPack: {
    lockBrandColors: boolean;
    name: string;
    palette: string[];
    version: number;
  };
  data: ChartDataTable;
  fields: ManualEditorField[];
  initialSnapshot: ChartEditorSnapshot;
  navigation?: {
    projectHref: string;
    recommendationsHref: string;
  };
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
