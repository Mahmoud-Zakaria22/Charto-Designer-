export type ProjectStatus = "active" | "archived";
export type ProjectStatusFilter = ProjectStatus | "all";
export type ProjectSort = "name" | "recent" | "updated";

export interface WorkspaceIdentity {
  email: string | null;
  userId: string;
}

export interface ProjectFolder {
  activeProjectCount: number;
  id: string;
  name: string;
}

export interface WorkspaceProject {
  createdAt: Date;
  description: string;
  folderId: string | null;
  folderName: string | null;
  id: string;
  lastOpenedAt: Date | null;
  name: string;
  status: ProjectStatus;
  updatedAt: Date;
  workspaceId: string;
}

export interface WorkspaceOverview {
  folders: ProjectFolder[];
  projects: WorkspaceProject[];
  workspace: {
    id: string;
    name: string;
    role: "editor" | "owner" | "viewer";
  };
}

export interface WorkspaceQuery {
  folderId?: string;
  search?: string;
  sort?: ProjectSort;
  status?: ProjectStatusFilter;
}
