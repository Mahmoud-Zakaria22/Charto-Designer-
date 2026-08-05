import { chartSpecificationSchema } from "@charto/contracts";
import type { Sql } from "postgres";

import type { WorkspaceIdentity } from "@/features/workspace/types";

import type {
  ChartStatus,
  ChartVersionInput,
  ChartVersionRecord,
  DashboardExportManifest,
  DashboardItemInput,
  DashboardItemRecord,
  DashboardLayout,
  DashboardRecord,
  JsonObject,
  SavedChartRecord,
} from "../types";

interface ChartRow {
  current_version_id: string;
  id: string;
  name: string;
  project_id: string;
  status: ChartStatus;
  updated_at: Date;
}

interface VersionRow {
  chart_id: string;
  created_at: Date;
  dataset_version_id: string;
  editor_state_json: JsonObject;
  id: string;
  specification_json: unknown;
  version: number;
}

interface DashboardRow {
  id: string;
  layout: DashboardLayout;
  project_id: string;
  title: string;
  updated_at: Date;
}

interface DashboardItemRow {
  chart_id: string;
  chart_name: string;
  chart_type: string;
  chart_version_id: string;
  height: number;
  id: string;
  position: number;
  width: number;
}

function mapVersion(row: VersionRow): ChartVersionRecord {
  return {
    chartId: row.chart_id,
    createdAt: row.created_at,
    datasetVersionId: row.dataset_version_id,
    editorState: row.editor_state_json,
    id: row.id,
    specification: chartSpecificationSchema.parse(row.specification_json),
    version: row.version,
  };
}

export class PostgresChartRepository {
  constructor(private readonly sql: Sql) {}

  async createChart(
    identity: WorkspaceIdentity,
    projectId: string,
    input: ChartVersionInput,
  ): Promise<string | null> {
    const specification = chartSpecificationSchema.parse(input.specification);
    if (specification.datasetVersionId !== input.datasetVersionId) return null;

    return this.sql.begin(async (transaction) => {
      const [chart] = await transaction<{ id: string }[]>`
        INSERT INTO charts (project_id, name, created_by)
        SELECT p.id, ${input.name}, ${identity.userId}::uuid
        FROM projects p
        JOIN workspace_memberships m
          ON m.workspace_id = p.workspace_id
          AND m.user_id = ${identity.userId}::uuid
          AND m.role IN ('owner', 'editor')
        JOIN datasets d ON d.project_id = p.id
        JOIN dataset_versions dv
          ON dv.dataset_id = d.id
          AND dv.id = ${input.datasetVersionId}::uuid
        WHERE p.id = ${projectId}::uuid
          AND p.status = 'active'
        RETURNING id
      `;
      if (!chart) return null;

      const [version] = await transaction<{ id: string }[]>`
        INSERT INTO chart_versions (
          chart_id,
          dataset_version_id,
          version,
          specification_json,
          editor_state_json,
          created_by
        )
        VALUES (
          ${chart.id}::uuid,
          ${input.datasetVersionId}::uuid,
          1,
          ${transaction.json(specification)},
          ${transaction.json(input.editorState)},
          ${identity.userId}::uuid
        )
        RETURNING id
      `;
      if (!version) throw new Error("Chart version creation failed.");

      await transaction`
        UPDATE charts
        SET current_version_id = ${version.id}::uuid, updated_at = NOW()
        WHERE id = ${chart.id}::uuid
      `;
      return chart.id;
    });
  }

  async saveVersion(
    identity: WorkspaceIdentity,
    chartId: string,
    input: Omit<ChartVersionInput, "name">,
  ): Promise<string | null> {
    const specification = chartSpecificationSchema.parse(input.specification);
    if (specification.datasetVersionId !== input.datasetVersionId) return null;

    return this.sql.begin(async (transaction) => {
      const [authorized] = await transaction<{ id: string }[]>`
        SELECT c.id
        FROM charts c
        JOIN projects p ON p.id = c.project_id
        JOIN workspace_memberships m
          ON m.workspace_id = p.workspace_id
          AND m.user_id = ${identity.userId}::uuid
          AND m.role IN ('owner', 'editor')
        JOIN datasets d ON d.project_id = p.id
        JOIN dataset_versions dv
          ON dv.dataset_id = d.id
          AND dv.id = ${input.datasetVersionId}::uuid
        WHERE c.id = ${chartId}::uuid
          AND c.status = 'active'
        FOR UPDATE OF c
      `;
      if (!authorized) return null;
      const [nextVersionRow] = await transaction<{ next_version: number }[]>`
        SELECT COALESCE(MAX(version), 0)::int + 1 AS next_version
        FROM chart_versions
        WHERE chart_id = ${chartId}::uuid
      `;
      if (!nextVersionRow) return null;
      const nextVersion = nextVersionRow.next_version;

      const [version] = await transaction<{ id: string }[]>`
        INSERT INTO chart_versions (
          chart_id,
          dataset_version_id,
          version,
          specification_json,
          editor_state_json,
          created_by
        )
        VALUES (
          ${chartId}::uuid,
          ${input.datasetVersionId}::uuid,
          ${nextVersion},
          ${transaction.json(specification)},
          ${transaction.json(input.editorState)},
          ${identity.userId}::uuid
        )
        RETURNING id
      `;
      if (!version) return null;
      await transaction`
        UPDATE charts
        SET current_version_id = ${version.id}::uuid, updated_at = NOW()
        WHERE id = ${chartId}::uuid
      `;
      return version.id;
    });
  }

  async listCharts(
    identity: WorkspaceIdentity,
    projectId: string,
    status: ChartStatus = "active",
  ): Promise<SavedChartRecord[]> {
    const charts = await this.sql<ChartRow[]>`
      SELECT c.id, c.project_id, c.name, c.status, c.current_version_id, c.updated_at
      FROM charts c
      JOIN projects p ON p.id = c.project_id
      JOIN workspace_memberships m
        ON m.workspace_id = p.workspace_id
        AND m.user_id = ${identity.userId}::uuid
      WHERE c.project_id = ${projectId}::uuid
        AND c.status = ${status}
      ORDER BY c.updated_at DESC, c.name ASC
    `;
    if (!charts.length) return [];
    const versions = await this.sql<VersionRow[]>`
      SELECT
        cv.id,
        cv.chart_id,
        cv.dataset_version_id,
        cv.version,
        cv.specification_json,
        cv.editor_state_json,
        cv.created_at
      FROM chart_versions cv
      JOIN charts c ON c.id = cv.chart_id
      JOIN projects p ON p.id = c.project_id
      JOIN workspace_memberships m
        ON m.workspace_id = p.workspace_id
        AND m.user_id = ${identity.userId}::uuid
      WHERE c.project_id = ${projectId}::uuid
      ORDER BY cv.chart_id, cv.version DESC
    `;
    const versionsByChart = new Map<string, ChartVersionRecord[]>();
    for (const row of versions) {
      const current = versionsByChart.get(row.chart_id) ?? [];
      current.push(mapVersion(row));
      versionsByChart.set(row.chart_id, current);
    }
    return charts.flatMap((chart) => {
      const chartVersions = versionsByChart.get(chart.id) ?? [];
      const current = chartVersions.find(
        (version) => version.id === chart.current_version_id,
      );
      return current
        ? [
            {
              currentVersion: current,
              id: chart.id,
              name: chart.name,
              projectId: chart.project_id,
              status: chart.status,
              updatedAt: chart.updated_at,
              versions: chartVersions,
            },
          ]
        : [];
    });
  }

  async renameChart(
    identity: WorkspaceIdentity,
    chartId: string,
    name: string,
  ): Promise<boolean> {
    const result = await this.sql`
      UPDATE charts c
      SET name = ${name}, updated_at = NOW()
      FROM projects p, workspace_memberships m
      WHERE c.id = ${chartId}::uuid
        AND p.id = c.project_id
        AND m.workspace_id = p.workspace_id
        AND m.user_id = ${identity.userId}::uuid
        AND m.role IN ('owner', 'editor')
    `;
    return result.count === 1;
  }

  async setChartStatus(
    identity: WorkspaceIdentity,
    chartId: string,
    status: ChartStatus,
  ): Promise<boolean> {
    const result = await this.sql`
      UPDATE charts c
      SET status = ${status}, updated_at = NOW()
      FROM projects p, workspace_memberships m
      WHERE c.id = ${chartId}::uuid
        AND p.id = c.project_id
        AND m.workspace_id = p.workspace_id
        AND m.user_id = ${identity.userId}::uuid
        AND m.role IN ('owner', 'editor')
    `;
    return result.count === 1;
  }

  async duplicateChart(
    identity: WorkspaceIdentity,
    chartId: string,
  ): Promise<string | null> {
    return this.sql.begin(async (transaction) => {
      const [source] = await transaction<
        Array<
          VersionRow & {
            name: string;
            project_id: string;
          }
        >
      >`
        SELECT
          c.name,
          c.project_id,
          cv.id,
          cv.chart_id,
          cv.dataset_version_id,
          cv.version,
          cv.specification_json,
          cv.editor_state_json,
          cv.created_at
        FROM charts c
        JOIN chart_versions cv ON cv.id = c.current_version_id
        JOIN projects p ON p.id = c.project_id
        JOIN workspace_memberships m
          ON m.workspace_id = p.workspace_id
          AND m.user_id = ${identity.userId}::uuid
          AND m.role IN ('owner', 'editor')
        WHERE c.id = ${chartId}::uuid
          AND c.status = 'active'
      `;
      if (!source) return null;
      const [copy] = await transaction<{ id: string }[]>`
        INSERT INTO charts (project_id, name, created_by)
        VALUES (
          ${source.project_id}::uuid,
          ${`${source.name} Copy`},
          ${identity.userId}::uuid
        )
        RETURNING id
      `;
      if (!copy) return null;
      const [version] = await transaction<{ id: string }[]>`
        INSERT INTO chart_versions (
          chart_id,
          dataset_version_id,
          version,
          specification_json,
          editor_state_json,
          created_by
        )
        VALUES (
          ${copy.id}::uuid,
          ${source.dataset_version_id}::uuid,
          1,
          ${transaction.json(
            chartSpecificationSchema.parse(source.specification_json),
          )},
          ${transaction.json(source.editor_state_json)},
          ${identity.userId}::uuid
        )
        RETURNING id
      `;
      if (!version) return null;
      await transaction`
        UPDATE charts SET current_version_id = ${version.id}::uuid
        WHERE id = ${copy.id}::uuid
      `;
      return copy.id;
    });
  }

  async createDashboard(
    identity: WorkspaceIdentity,
    projectId: string,
    title: string,
    layout: DashboardLayout,
  ): Promise<string | null> {
    const [dashboard] = await this.sql<{ id: string }[]>`
      INSERT INTO dashboards (project_id, title, layout, created_by)
      SELECT p.id, ${title}, ${layout}, ${identity.userId}::uuid
      FROM projects p
      JOIN workspace_memberships m
        ON m.workspace_id = p.workspace_id
        AND m.user_id = ${identity.userId}::uuid
        AND m.role IN ('owner', 'editor')
      WHERE p.id = ${projectId}::uuid
        AND p.status = 'active'
      RETURNING id
    `;
    return dashboard?.id ?? null;
  }

  async findDashboardByTitle(
    identity: WorkspaceIdentity,
    projectId: string,
    title: string,
  ): Promise<DashboardRecord | null> {
    const [dashboard] = await this.sql<{ id: string }[]>`
      SELECT d.id
      FROM dashboards d
      JOIN projects p ON p.id = d.project_id
      JOIN workspace_memberships m
        ON m.workspace_id = p.workspace_id
        AND m.user_id = ${identity.userId}::uuid
      WHERE d.project_id = ${projectId}::uuid
        AND d.title = ${title}
      ORDER BY d.updated_at DESC
      LIMIT 1
    `;
    return dashboard ? this.getDashboard(identity, dashboard.id) : null;
  }

  async saveDashboardItems(
    identity: WorkspaceIdentity,
    dashboardId: string,
    layout: DashboardLayout,
    items: DashboardItemInput[],
  ): Promise<boolean> {
    return this.sql.begin(async (transaction) => {
      const [dashboard] = await transaction<
        {
          id: string;
          project_id: string;
        }[]
      >`
        SELECT d.id, d.project_id
        FROM dashboards d
        JOIN projects p ON p.id = d.project_id
        JOIN workspace_memberships m
          ON m.workspace_id = p.workspace_id
          AND m.user_id = ${identity.userId}::uuid
          AND m.role IN ('owner', 'editor')
        WHERE d.id = ${dashboardId}::uuid
        FOR UPDATE OF d
      `;
      if (!dashboard) return false;

      const versionIds = items.map((item) => item.chartVersionId);
      if (versionIds.length) {
        const [countRow] = await transaction<{ count: number }[]>`
          SELECT COUNT(*)::int AS count
          FROM chart_versions cv
          JOIN charts c ON c.id = cv.chart_id
          WHERE cv.id = ANY(${versionIds}::uuid[])
            AND c.project_id = ${dashboard.project_id}::uuid
            AND c.status = 'active'
        `;
        if (!countRow || countRow.count !== new Set(versionIds).size)
          return false;
      }

      await transaction`
        DELETE FROM dashboard_items WHERE dashboard_id = ${dashboardId}::uuid
      `;
      for (const item of [...items].sort(
        (left, right) => left.position - right.position,
      )) {
        await transaction`
          INSERT INTO dashboard_items (
            dashboard_id,
            chart_version_id,
            position,
            width,
            height
          )
          VALUES (
            ${dashboardId}::uuid,
            ${item.chartVersionId}::uuid,
            ${item.position},
            ${item.width},
            ${item.height}
          )
        `;
      }
      await transaction`
        UPDATE dashboards SET layout = ${layout}, updated_at = NOW()
        WHERE id = ${dashboardId}::uuid
      `;
      return true;
    });
  }

  async getDashboard(
    identity: WorkspaceIdentity,
    dashboardId: string,
  ): Promise<DashboardRecord | null> {
    const [dashboard] = await this.sql<DashboardRow[]>`
      SELECT d.id, d.project_id, d.title, d.layout, d.updated_at
      FROM dashboards d
      JOIN projects p ON p.id = d.project_id
      JOIN workspace_memberships m
        ON m.workspace_id = p.workspace_id
        AND m.user_id = ${identity.userId}::uuid
      WHERE d.id = ${dashboardId}::uuid
    `;
    if (!dashboard) return null;
    const rows = await this.sql<DashboardItemRow[]>`
      SELECT
        di.id,
        di.chart_version_id,
        di.position,
        di.width,
        di.height,
        c.id AS chart_id,
        c.name AS chart_name,
        cv.specification_json->>'chartType' AS chart_type
      FROM dashboard_items di
      JOIN chart_versions cv ON cv.id = di.chart_version_id
      JOIN charts c ON c.id = cv.chart_id
      WHERE di.dashboard_id = ${dashboardId}::uuid
      ORDER BY di.position
    `;
    return {
      id: dashboard.id,
      items: rows.map((row): DashboardItemRecord => ({
        chartId: row.chart_id,
        chartName: row.chart_name,
        chartType: row.chart_type,
        chartVersionId: row.chart_version_id,
        height: row.height,
        id: row.id,
        position: row.position,
        width: row.width,
      })),
      layout: dashboard.layout,
      projectId: dashboard.project_id,
      title: dashboard.title,
      updatedAt: dashboard.updated_at,
    };
  }

  async exportDashboardManifest(
    identity: WorkspaceIdentity,
    dashboardId: string,
  ): Promise<DashboardExportManifest | null> {
    const dashboard = await this.getDashboard(identity, dashboardId);
    if (!dashboard) return null;
    const versionIds = dashboard.items.map((item) => item.chartVersionId);
    const versions = versionIds.length
      ? await this.sql<
          Array<
            VersionRow & {
              chart_name: string;
            }
          >
        >`
          SELECT
            cv.id,
            cv.chart_id,
            cv.dataset_version_id,
            cv.version,
            cv.specification_json,
            cv.editor_state_json,
            cv.created_at,
            c.name AS chart_name
          FROM chart_versions cv
          JOIN charts c ON c.id = cv.chart_id
          WHERE cv.id = ANY(${versionIds}::uuid[])
        `
      : [];
    const byId = new Map(versions.map((version) => [version.id, version]));
    return {
      charts: dashboard.items.flatMap((item) => {
        const version = byId.get(item.chartVersionId);
        return version
          ? [
              {
                chartId: item.chartId,
                chartName: version.chart_name,
                chartVersionId: version.id,
                specification: chartSpecificationSchema.parse(
                  version.specification_json,
                ),
              },
            ]
          : [];
      }),
      dashboardId: dashboard.id,
      generatedAt: new Date().toISOString(),
      layout: dashboard.layout,
      projectId: dashboard.projectId,
      title: dashboard.title,
      version: 1,
    };
  }
}
