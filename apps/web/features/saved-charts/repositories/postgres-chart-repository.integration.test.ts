import { createHash, randomUUID } from "node:crypto";

import type { ChartSpecification } from "@charto/contracts";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { PostgresWorkspaceRepository } from "@/features/workspace/repositories/postgres-workspace-repository";
import type { WorkspaceIdentity } from "@/features/workspace/types";
import { createDatabaseClient } from "@/lib/database/client";

import { PostgresChartRepository } from "./postgres-chart-repository";

const sql = createDatabaseClient();
const chartRepository = new PostgresChartRepository(sql);
const workspaceRepository = new PostgresWorkspaceRepository(sql);
const createdUserIds: string[] = [];

function identity(label: string): WorkspaceIdentity {
  const userId = randomUUID();
  createdUserIds.push(userId);
  return { email: `${label}@example.test`, userId };
}

async function createDatasetVersion(
  owner: WorkspaceIdentity,
  projectId: string,
): Promise<string> {
  const source = Buffer.from("period,revenue\nQ1,10\nQ2,15\n");
  const hash = createHash("sha256").update(source).digest("hex");
  const [upload] = await sql<{ id: string }[]>`
    INSERT INTO data_uploads (
      project_id,
      original_filename,
      extension,
      declared_mime_type,
      detected_mime_type,
      size_bytes,
      sha256,
      status,
      content,
      stored_at,
      inspected_at
    )
    VALUES (
      ${projectId}::uuid,
      'phase-14.csv',
      '.csv',
      'text/csv',
      'text/csv',
      ${source.byteLength},
      ${hash},
      'inspected',
      ${source},
      NOW(),
      NOW()
    )
    RETURNING id
  `;
  const [dataset] = await sql<{ id: string }[]>`
    INSERT INTO datasets (
      project_id,
      upload_id,
      source_sheet,
      source_range,
      header_row,
      mapping_json,
      created_by
    )
    VALUES (
      ${projectId}::uuid,
      ${upload!.id}::uuid,
      'CSV',
      'A1:B3',
      1,
      ${sql.json({ period: "period", revenue: "revenue" })},
      ${owner.userId}::uuid
    )
    RETURNING id
  `;
  const [cleaningRun] = await sql<{ id: string }[]>`
    INSERT INTO cleaning_runs (
      dataset_id,
      rules_version,
      input_sha256,
      findings_json,
      decisions_json,
      status,
      created_by,
      completed_at
    )
    VALUES (
      ${dataset!.id}::uuid,
      '1',
      ${hash},
      ${sql.json([])},
      ${sql.json([])},
      'completed',
      ${owner.userId}::uuid,
      NOW()
    )
    RETURNING id
  `;
  const [version] = await sql<{ id: string }[]>`
    INSERT INTO dataset_versions (
      dataset_id,
      cleaning_run_id,
      version,
      schema_json,
      row_count,
      parquet_content,
      parquet_sha256,
      created_by
    )
    VALUES (
      ${dataset!.id}::uuid,
      ${cleaningRun!.id}::uuid,
      1,
      ${sql.json({
        fields: [
          { inferredType: "text", name: "period", nullable: false },
          { inferredType: "number", name: "revenue", nullable: false },
        ],
      })},
      2,
      ${Buffer.from("immutable-parquet-fixture")},
      ${hash},
      ${owner.userId}::uuid
    )
    RETURNING id
  `;
  return version!.id;
}

function specification(
  datasetVersionId: string,
  title: string,
): ChartSpecification {
  return {
    chartType: "bar",
    content: { insight: "", subtitle: "Saved version", title },
    datasetVersionId,
    encoding: {
      series: null,
      x: { field: "period", type: "category" },
      y: [{ field: "revenue", type: "number" }],
    },
    style: {
      palette: ["#014B63", "#2ED0BF"],
      preset: "executive",
      showGrid: true,
      showLabels: true,
      showLegend: false,
    },
    version: 1,
  };
}

beforeAll(async () => {
  const [migration] = await sql<{ version_num: string }[]>`
    SELECT version_num FROM alembic_version
  `;
  expect(migration?.version_num).toBe("20260726_0010");
});

afterAll(async () => {
  if (createdUserIds.length) {
    await sql`
      DELETE FROM projects
      WHERE workspace_id IN (
        SELECT workspace_id
        FROM workspace_memberships
        WHERE user_id = ANY(${createdUserIds}::uuid[])
      )
    `;
    await sql`DELETE FROM app_users WHERE id = ANY(${createdUserIds}::uuid[])`;
  }
  await sql.end();
});

describe("PostgresChartRepository", () => {
  it("persists immutable chart versions and reopens their exact state", async () => {
    const owner = identity("chart-owner");
    const projectId = await workspaceRepository.createProject(owner, {
      description: "Exact chart versions",
      folderId: null,
      name: "Chart persistence",
    });
    const datasetVersionId = await createDatasetVersion(owner, projectId);
    const chartId = await chartRepository.createChart(owner, projectId, {
      datasetVersionId,
      editorState: { historyIndex: 0, selectedControl: "title" },
      name: "Revenue momentum",
      specification: specification(datasetVersionId, "Revenue momentum"),
    });
    expect(chartId).not.toBeNull();

    const secondVersionId = await chartRepository.saveVersion(owner, chartId!, {
      datasetVersionId,
      editorState: { historyIndex: 1, selectedControl: "palette" },
      specification: specification(datasetVersionId, "Revenue revised"),
    });
    expect(secondVersionId).not.toBeNull();

    const reopened = await chartRepository.listCharts(owner, projectId);
    expect(reopened).toHaveLength(1);
    expect(reopened[0]?.versions.map((version) => version.version)).toEqual([
      2, 1,
    ]);
    expect(reopened[0]?.currentVersion.id).toBe(secondVersionId);
    expect(reopened[0]?.currentVersion.specification.content.title).toBe(
      "Revenue revised",
    );
    expect(reopened[0]?.currentVersion.editorState).toEqual({
      historyIndex: 1,
      selectedControl: "palette",
    });

    await expect(
      sql`
        UPDATE chart_versions
        SET editor_state_json = ${sql.json({ replaced: true })}
        WHERE id = ${secondVersionId}::uuid
      `,
    ).rejects.toThrow(/immutable/u);
  });

  it("renames, duplicates, archives, and restores an authorized chart", async () => {
    const owner = identity("chart-lifecycle");
    const projectId = await workspaceRepository.createProject(owner, {
      description: "",
      folderId: null,
      name: "Chart lifecycle",
    });
    const datasetVersionId = await createDatasetVersion(owner, projectId);
    const chartId = await chartRepository.createChart(owner, projectId, {
      datasetVersionId,
      editorState: {},
      name: "Original",
      specification: specification(datasetVersionId, "Original"),
    });

    await expect(
      chartRepository.renameChart(owner, chartId!, "Renamed"),
    ).resolves.toBe(true);
    const copyId = await chartRepository.duplicateChart(owner, chartId!);
    expect(copyId).not.toBeNull();
    await expect(
      chartRepository.setChartStatus(owner, chartId!, "archived"),
    ).resolves.toBe(true);
    expect(
      (await chartRepository.listCharts(owner, projectId)).map(({ id }) => id),
    ).toEqual([copyId]);
    expect(
      (await chartRepository.listCharts(owner, projectId, "archived"))[0]?.name,
    ).toBe("Renamed");
    await expect(
      chartRepository.setChartStatus(owner, chartId!, "active"),
    ).resolves.toBe(true);
    expect(await chartRepository.listCharts(owner, projectId)).toHaveLength(2);
  });

  it("persists dashboard order, size, exact versions, and export manifest", async () => {
    const owner = identity("dashboard-owner");
    const projectId = await workspaceRepository.createProject(owner, {
      description: "",
      folderId: null,
      name: "Dashboard persistence",
    });
    const datasetVersionId = await createDatasetVersion(owner, projectId);
    const firstId = await chartRepository.createChart(owner, projectId, {
      datasetVersionId,
      editorState: {},
      name: "First",
      specification: specification(datasetVersionId, "First"),
    });
    const secondId = await chartRepository.createChart(owner, projectId, {
      datasetVersionId,
      editorState: {},
      name: "Second",
      specification: specification(datasetVersionId, "Second"),
    });
    const charts = await chartRepository.listCharts(owner, projectId);
    const first = charts.find(({ id }) => id === firstId)!;
    const second = charts.find(({ id }) => id === secondId)!;
    const dashboardId = await chartRepository.createDashboard(
      owner,
      projectId,
      "Executive performance",
      "two",
    );

    await expect(
      chartRepository.saveDashboardItems(owner, dashboardId!, "three", [
        {
          chartVersionId: second.currentVersion.id,
          height: 1,
          position: 0,
          width: 2,
        },
        {
          chartVersionId: first.currentVersion.id,
          height: 2,
          position: 1,
          width: 1,
        },
      ]),
    ).resolves.toBe(true);

    const reopened = await chartRepository.getDashboard(owner, dashboardId!);
    expect(reopened).toEqual(
      expect.objectContaining({
        layout: "three",
        title: "Executive performance",
      }),
    );
    expect(
      reopened?.items.map(({ chartId, height, position, width }) => ({
        chartId,
        height,
        position,
        width,
      })),
    ).toEqual([
      { chartId: secondId, height: 1, position: 0, width: 2 },
      { chartId: firstId, height: 2, position: 1, width: 1 },
    ]);
    await expect(
      chartRepository.findDashboardByTitle(
        owner,
        projectId,
        "Executive performance",
      ),
    ).resolves.toEqual(expect.objectContaining({ id: dashboardId }));
    await expect(
      chartRepository.findDashboardByTitle(
        owner,
        projectId,
        "Missing dashboard",
      ),
    ).resolves.toBeNull();

    const manifest = await chartRepository.exportDashboardManifest(
      owner,
      dashboardId!,
    );
    expect(
      manifest?.charts.map(({ chartVersionId }) => chartVersionId),
    ).toEqual([second.currentVersion.id, first.currentVersion.id]);
  });

  it("rejects cross-workspace chart and dashboard access", async () => {
    const owner = identity("private-chart-owner");
    const outsider = identity("private-chart-outsider");
    const projectId = await workspaceRepository.createProject(owner, {
      description: "",
      folderId: null,
      name: "Private charts",
    });
    await workspaceRepository.ensurePersonalWorkspace(outsider);
    const datasetVersionId = await createDatasetVersion(owner, projectId);
    const chartId = await chartRepository.createChart(owner, projectId, {
      datasetVersionId,
      editorState: {},
      name: "Private",
      specification: specification(datasetVersionId, "Private"),
    });
    const dashboardId = await chartRepository.createDashboard(
      owner,
      projectId,
      "Private dashboard",
      "auto",
    );

    await expect(
      chartRepository.listCharts(outsider, projectId),
    ).resolves.toEqual([]);
    await expect(
      chartRepository.renameChart(outsider, chartId!, "Stolen"),
    ).resolves.toBe(false);
    await expect(
      chartRepository.duplicateChart(outsider, chartId!),
    ).resolves.toBeNull();
    await expect(
      chartRepository.getDashboard(outsider, dashboardId!),
    ).resolves.toBeNull();
    await expect(
      chartRepository.saveDashboardItems(outsider, dashboardId!, "four", []),
    ).resolves.toBe(false);
  });
});
