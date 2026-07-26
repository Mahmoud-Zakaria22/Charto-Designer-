export interface WorkspaceLocation {
  route: string;
  selectedElementId: string | null;
  selectedPanel: string | null;
  zoom: number;
}

export interface WorkspaceResourceReferences {
  brandPackVersionId: string | null;
  chartVersionIds: string[];
  cleaningRunIds: string[];
  dashboardIds: string[];
  datasetVersionIds: string[];
  exportJobIds: string[];
  presentationVersionIds: string[];
  uploadIds: string[];
}

export interface PersistedInsightPreference {
  approved: boolean;
  displayText: string;
  displayTitle: string;
  hidden: boolean;
  insightId: string;
  model: string | null;
  provider: "deterministic" | "local" | "remote";
}

export interface WorkspaceState {
  insights: PersistedInsightPreference[];
  location: WorkspaceLocation;
  resources: WorkspaceResourceReferences;
  schemaVersion: 1;
}

export interface WorkspaceStateRecord {
  projectId: string;
  revision: number;
  savedAt: string;
  savedBy: string;
  state: WorkspaceState;
}

export interface SaveWorkspaceStatePayload {
  checkpointLabel?: string;
  clientMutationId: string;
  expectedRevision: number;
  mode: "autosave" | "checkpoint";
  state: WorkspaceState;
}
