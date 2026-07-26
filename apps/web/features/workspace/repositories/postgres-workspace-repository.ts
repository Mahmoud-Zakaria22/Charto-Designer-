import type { Sql } from "postgres";

import type {
  ProjectFolder,
  ProjectStatus,
  WorkspaceIdentity,
  WorkspaceOverview,
  WorkspaceProject,
  WorkspaceQuery,
} from "@/features/workspace/types";

interface WorkspaceRow {
  id: string;
  name: string;
  role: "editor" | "owner" | "viewer";
}

interface ProjectRow {
  created_at: Date;
  description: string;
  folder_id: string | null;
  folder_name: string | null;
  id: string;
  last_opened_at: Date | null;
  name: string;
  status: ProjectStatus;
  updated_at: Date;
  workspace_id: string;
}

interface FolderRow {
  active_project_count: number;
  id: string;
  name: string;
}

function mapProject(row: ProjectRow): WorkspaceProject {
  return {
    createdAt: row.created_at,
    description: row.description,
    folderId: row.folder_id,
    folderName: row.folder_name,
    id: row.id,
    lastOpenedAt: row.last_opened_at,
    name: row.name,
    status: row.status,
    updatedAt: row.updated_at,
    workspaceId: row.workspace_id,
  };
}

export class PostgresWorkspaceRepository {
  constructor(private readonly sql: Sql) {}

  async ensurePersonalWorkspace(
    identity: WorkspaceIdentity,
  ): Promise<WorkspaceRow> {
    return this.sql.begin(async (transaction) => {
      await transaction`
        INSERT INTO app_users (id, email)
        VALUES (${identity.userId}::uuid, ${identity.email})
        ON CONFLICT (id) DO UPDATE
        SET email = EXCLUDED.email, updated_at = NOW()
      `;

      const [workspace] = await transaction<WorkspaceRow[]>`
        INSERT INTO workspaces (name, owner_id)
        VALUES ('My Co-Workspace', ${identity.userId}::uuid)
        ON CONFLICT (owner_id) DO UPDATE
        SET updated_at = workspaces.updated_at
        RETURNING id, name, 'owner'::text AS role
      `;

      if (!workspace) throw new Error("Workspace provisioning failed.");

      await transaction`
        INSERT INTO workspace_memberships (workspace_id, user_id, role)
        VALUES (${workspace.id}::uuid, ${identity.userId}::uuid, 'owner')
        ON CONFLICT (workspace_id, user_id) DO UPDATE SET role = 'owner'
      `;

      return workspace;
    });
  }

  async getOverview(
    identity: WorkspaceIdentity,
    query: WorkspaceQuery,
  ): Promise<WorkspaceOverview> {
    const workspace = await this.ensurePersonalWorkspace(identity);
    const status = query.status ?? "active";
    const sort = query.sort ?? "recent";
    const search = query.search?.trim();

    const statusClause =
      status === "all" ? this.sql`` : this.sql`AND p.status = ${status}`;
    const folderClause = query.folderId
      ? this.sql`AND p.folder_id = ${query.folderId}::uuid`
      : this.sql``;
    const searchClause = search
      ? this
          .sql`AND (p.name ILIKE ${`%${search}%`} OR p.description ILIKE ${`%${search}%`})`
      : this.sql``;
    const orderClause =
      sort === "name"
        ? this.sql`p.name ASC, p.updated_at DESC`
        : sort === "updated"
          ? this.sql`p.updated_at DESC, p.name ASC`
          : this
              .sql`p.last_opened_at DESC NULLS LAST, p.updated_at DESC, p.name ASC`;

    const [folders, projects] = await Promise.all([
      this.sql<FolderRow[]>`
        SELECT
          f.id,
          f.name,
          COUNT(p.id) FILTER (WHERE p.status = 'active')::int AS active_project_count
        FROM project_folders f
        JOIN workspace_memberships m
          ON m.workspace_id = f.workspace_id
          AND m.user_id = ${identity.userId}::uuid
        LEFT JOIN projects p ON p.folder_id = f.id
        WHERE f.workspace_id = ${workspace.id}::uuid
        GROUP BY f.id, f.name, f.created_at
        ORDER BY f.name ASC
      `,
      this.sql<ProjectRow[]>`
        SELECT
          p.id,
          p.workspace_id,
          p.folder_id,
          p.name,
          p.description,
          p.status,
          p.last_opened_at,
          p.created_at,
          p.updated_at,
          f.name AS folder_name
        FROM projects p
        JOIN workspace_memberships m
          ON m.workspace_id = p.workspace_id
          AND m.user_id = ${identity.userId}::uuid
        LEFT JOIN project_folders f ON f.id = p.folder_id
        WHERE p.workspace_id = ${workspace.id}::uuid
          ${statusClause}
          ${folderClause}
          ${searchClause}
        ORDER BY ${orderClause}
      `,
    ]);

    return {
      folders: folders.map((folder): ProjectFolder => ({
        activeProjectCount: folder.active_project_count,
        id: folder.id,
        name: folder.name,
      })),
      projects: projects.map(mapProject),
      workspace,
    };
  }

  async createFolder(
    identity: WorkspaceIdentity,
    name: string,
  ): Promise<string> {
    const workspace = await this.ensurePersonalWorkspace(identity);
    const [folder] = await this.sql<{ id: string }[]>`
      INSERT INTO project_folders (workspace_id, name)
      SELECT ${workspace.id}::uuid, ${name}
      WHERE EXISTS (
        SELECT 1
        FROM workspace_memberships
        WHERE workspace_id = ${workspace.id}::uuid
          AND user_id = ${identity.userId}::uuid
          AND role IN ('owner', 'editor')
      )
      ON CONFLICT (workspace_id, name) DO UPDATE SET updated_at = NOW()
      RETURNING id
    `;

    if (!folder) throw new Error("Folder creation was not authorized.");
    return folder.id;
  }

  async createProject(
    identity: WorkspaceIdentity,
    input: { description: string; folderId: string | null; name: string },
  ): Promise<string> {
    const workspace = await this.ensurePersonalWorkspace(identity);
    const [project] = await this.sql<{ id: string }[]>`
      INSERT INTO projects (workspace_id, folder_id, name, description)
      SELECT
        ${workspace.id}::uuid,
        CASE
          WHEN ${input.folderId}::text IS NULL THEN NULL
          ELSE ${input.folderId}::uuid
        END,
        ${input.name},
        ${input.description}
      WHERE EXISTS (
        SELECT 1
        FROM workspace_memberships
        WHERE workspace_id = ${workspace.id}::uuid
          AND user_id = ${identity.userId}::uuid
          AND role IN ('owner', 'editor')
      )
      AND (
        ${input.folderId}::text IS NULL
        OR EXISTS (
          SELECT 1 FROM project_folders
          WHERE id = ${input.folderId}::uuid
            AND workspace_id = ${workspace.id}::uuid
        )
      )
      RETURNING id
    `;

    if (!project) throw new Error("Project creation was not authorized.");
    return project.id;
  }

  async renameProject(
    identity: WorkspaceIdentity,
    projectId: string,
    name: string,
  ): Promise<boolean> {
    const rows = await this.sql`
      UPDATE projects p
      SET name = ${name}, updated_at = NOW()
      WHERE p.id = ${projectId}::uuid
        AND EXISTS (
          SELECT 1
          FROM workspace_memberships m
          WHERE m.workspace_id = p.workspace_id
            AND m.user_id = ${identity.userId}::uuid
            AND m.role IN ('owner', 'editor')
        )
      RETURNING p.id
    `;
    return rows.length === 1;
  }

  async duplicateProject(
    identity: WorkspaceIdentity,
    projectId: string,
  ): Promise<string | null> {
    return this.sql.begin(async (transaction) => {
      const [project] = await transaction<{ id: string }[]>`
        INSERT INTO projects (workspace_id, folder_id, name, description)
        SELECT
          p.workspace_id,
          p.folder_id,
          CONCAT(p.name, ' — Copy'),
          p.description
        FROM projects p
        JOIN workspace_memberships m
          ON m.workspace_id = p.workspace_id
          AND m.user_id = ${identity.userId}::uuid
          AND m.role IN ('owner', 'editor')
        WHERE p.id = ${projectId}::uuid
        RETURNING id
      `;
      if (!project) return null;

      const copied = await transaction`
        INSERT INTO project_workspace_states (
          project_id, revision, state_json, last_mutation_id, updated_by
        )
        SELECT
          ${project.id}::uuid, 1, state_json, gen_random_uuid(),
          ${identity.userId}::uuid
        FROM project_workspace_states
        WHERE project_id = ${projectId}::uuid
        RETURNING project_id
      `;
      if (copied.length) {
        await transaction`
          INSERT INTO project_activity_events (
            project_id, action, actor_id, revision, metadata_json
          )
          VALUES (
            ${project.id}::uuid, 'duplicate', ${identity.userId}::uuid, 1,
            jsonb_build_object('sourceProjectId', ${projectId})
          )
        `;
      }
      return project.id;
    });
  }

  async setProjectStatus(
    identity: WorkspaceIdentity,
    projectId: string,
    status: ProjectStatus,
  ): Promise<boolean> {
    const rows = await this.sql`
      UPDATE projects p
      SET status = ${status}, updated_at = NOW()
      WHERE p.id = ${projectId}::uuid
        AND EXISTS (
          SELECT 1
          FROM workspace_memberships m
          WHERE m.workspace_id = p.workspace_id
            AND m.user_id = ${identity.userId}::uuid
            AND m.role IN ('owner', 'editor')
        )
      RETURNING p.id
    `;
    return rows.length === 1;
  }

  async openProject(
    identity: WorkspaceIdentity,
    projectId: string,
  ): Promise<WorkspaceProject | null> {
    const [row] = await this.sql<ProjectRow[]>`
      UPDATE projects p
      SET last_opened_at = NOW(), updated_at = p.updated_at
      FROM workspace_memberships m
      WHERE p.id = ${projectId}::uuid
        AND p.status = 'active'
        AND m.workspace_id = p.workspace_id
        AND m.user_id = ${identity.userId}::uuid
      RETURNING
        p.id,
        p.workspace_id,
        p.folder_id,
        p.name,
        p.description,
        p.status,
        p.last_opened_at,
        p.created_at,
        p.updated_at,
        (
          SELECT name FROM project_folders WHERE id = p.folder_id
        ) AS folder_name
    `;
    return row ? mapProject(row) : null;
  }

  async getResumeLocation(
    identity: WorkspaceIdentity,
    projectId: string,
  ): Promise<string | null> {
    const [row] = await this.sql<{ route: string | null }[]>`
      SELECT s.state_json->'location'->>'route' AS route
      FROM project_workspace_states s
      JOIN projects p ON p.id = s.project_id
      JOIN workspace_memberships m
        ON m.workspace_id = p.workspace_id
        AND m.user_id = ${identity.userId}::uuid
      WHERE s.project_id = ${projectId}::uuid
        AND p.status = 'active'
    `;
    const route = row?.route;
    return route?.startsWith(`/projects/${projectId}`) ? route : null;
  }
}
