import type { Sql } from "postgres";

import type { WorkspaceIdentity } from "@/features/workspace/types";

export class PostgresChartWorkflowRepository {
  constructor(private readonly sql: Sql) {}

  async resolveDatasetVersionId(
    identity: WorkspaceIdentity,
    projectId: string,
    requestedVersionId?: string,
  ): Promise<string | null> {
    if (requestedVersionId) {
      const [row] = await this.sql<{ id: string }[]>`
        SELECT dv.id
        FROM dataset_versions dv
        JOIN datasets d ON d.id = dv.dataset_id
        JOIN projects p ON p.id = d.project_id
        JOIN workspace_memberships m
          ON m.workspace_id = p.workspace_id
          AND m.user_id = ${identity.userId}::uuid
        WHERE p.id = ${projectId}::uuid
          AND p.status = 'active'
          AND dv.id = ${requestedVersionId}::uuid
      `;
      return row?.id ?? null;
    }

    const [latest] = await this.sql<{ id: string }[]>`
      SELECT dv.id
      FROM dataset_versions dv
      JOIN datasets d ON d.id = dv.dataset_id
      JOIN projects p ON p.id = d.project_id
      JOIN workspace_memberships m
        ON m.workspace_id = p.workspace_id
        AND m.user_id = ${identity.userId}::uuid
      WHERE p.id = ${projectId}::uuid
        AND p.status = 'active'
      ORDER BY dv.created_at DESC
      LIMIT 1
    `;
    return latest?.id ?? null;
  }
}
