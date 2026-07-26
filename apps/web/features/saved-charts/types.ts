import type { ChartSpecification } from "@charto/contracts";

export type ChartStatus = "active" | "archived";
export type DashboardLayout = "auto" | "two" | "three" | "four";
export type JsonValue =
  boolean | number | string | null | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };

export interface ChartVersionRecord {
  chartId: string;
  createdAt: Date;
  datasetVersionId: string;
  editorState: JsonObject;
  id: string;
  specification: ChartSpecification;
  version: number;
}

export interface SavedChartRecord {
  currentVersion: ChartVersionRecord;
  id: string;
  name: string;
  projectId: string;
  status: ChartStatus;
  updatedAt: Date;
  versions: ChartVersionRecord[];
}

export interface ChartVersionInput {
  datasetVersionId: string;
  editorState: JsonObject;
  name: string;
  specification: ChartSpecification;
}

export interface DashboardItemInput {
  chartVersionId: string;
  height: number;
  position: number;
  width: number;
}

export interface DashboardItemRecord extends DashboardItemInput {
  chartId: string;
  chartName: string;
  chartType: string;
  id: string;
}

export interface DashboardRecord {
  id: string;
  items: DashboardItemRecord[];
  layout: DashboardLayout;
  projectId: string;
  title: string;
  updatedAt: Date;
}

export interface DashboardExportManifest {
  dashboardId: string;
  generatedAt: string;
  layout: DashboardLayout;
  projectId: string;
  title: string;
  version: 1;
  charts: Array<{
    chartId: string;
    chartName: string;
    chartVersionId: string;
    specification: ChartSpecification;
  }>;
}
