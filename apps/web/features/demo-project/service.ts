import "server-only";

import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";

import { z } from "zod";

import { PostgresBrandRepository } from "@/features/brand/repositories/postgres-brand-repository";
import { PostgresChartWorkflowRepository } from "@/features/recommended-charts/repositories/postgres-chart-workflow-repository";
import { PostgresChartRepository } from "@/features/saved-charts/repositories/postgres-chart-repository";
import { PostgresWorkspaceRepository } from "@/features/workspace/repositories/postgres-workspace-repository";
import type { WorkspaceIdentity } from "@/features/workspace/types";
import {
  pythonUploadGrantSchema,
  datasetResponseSchema,
} from "@/features/data-intake/schemas";
import { datasetVersionSchema } from "@/features/recommended-charts/schemas";
import { requestDataApi, storeSignedOriginal } from "@/lib/data-api/client";
import { getDatabaseClient } from "@/lib/database/client";

import {
  createDemoCharts,
  DEMO_BRAND_PALETTE,
  DEMO_CSV,
  DEMO_DASHBOARD_TITLE,
  DEMO_NUMERIC_FIELDS,
  DEMO_PROJECT_DESCRIPTION,
  DEMO_PROJECT_NAME,
  DEMO_SOURCE_RANGE,
  DEMO_SOURCE_SHEET,
} from "./fixture";

const datasetVersionResponseSchema = z.object({
  datasetVersionId: z.uuid(),
});

const demoCleaningRunResponseSchema = z.object({
  cleaningRunId: z.uuid(),
  findings: z
    .array(
      z.object({
        actionable: z.boolean(),
        destructive: z.boolean(),
        id: z.uuid(),
        suggestedAction: z.string(),
      }),
    )
    .max(10_000),
});

export interface DemoProjectResult {
  chartCount: number;
  dashboardId: string;
  datasetVersionId: string;
  projectId: string;
}

export async function provisionDemoProject(
  identity: WorkspaceIdentity,
): Promise<DemoProjectResult> {
  const sql = getDatabaseClient();
  const workspaceRepository = new PostgresWorkspaceRepository(sql);
  const chartRepository = new PostgresChartRepository(sql);
  const workflowRepository = new PostgresChartWorkflowRepository(sql);
  const brandRepository = new PostgresBrandRepository(sql);
  const overview = await workspaceRepository.getOverview(identity, {
    search: DEMO_PROJECT_NAME,
    status: "active",
  });
  const existing = overview.projects.find(
    (project) =>
      project.name === DEMO_PROJECT_NAME &&
      project.description === DEMO_PROJECT_DESCRIPTION,
  );
  const projectId =
    existing?.id ??
    (await workspaceRepository.createProject(identity, {
      description: DEMO_PROJECT_DESCRIPTION,
      folderId: null,
      name: DEMO_PROJECT_NAME,
    }));

  const existingDatasetVersionId =
    await workflowRepository.resolveDatasetVersionId(identity, projectId);
  const datasetVersionId =
    existingDatasetVersionId &&
    (await isDemoDatasetReady(identity, existingDatasetVersionId))
      ? existingDatasetVersionId
      : await createDemoDataset(identity, projectId);

  const brand = await brandRepository.getEditorData(identity, projectId);
  if (!brand) throw new Error("The demo project is not authorized.");
  if (!brand.current) {
    const saved = await brandRepository.saveVersion(identity, projectId, {
      chartDefaults: {
        lockBrandColors: true,
        preset: "executive",
        showGrid: false,
        showLabels: true,
        showLegend: true,
      },
      logo: null,
      logoPlacement: "footer-right",
      name: "Northstar Executive Brand",
      palette: [...DEMO_BRAND_PALETTE],
      typography: {
        bodyFont: "Inter",
        headingFont: "Inter Tight",
      },
    });
    if (!saved) throw new Error("The demo Brand Pack could not be created.");
  }

  const definitions = createDemoCharts(datasetVersionId);
  const current = await chartRepository.listCharts(identity, projectId);
  const currentByName = new Map(current.map((chart) => [chart.name, chart]));
  for (const definition of definitions) {
    const existingChart = currentByName.get(definition.name);
    if (!existingChart) {
      const chartId = await chartRepository.createChart(
        identity,
        projectId,
        definition,
      );
      if (!chartId) {
        throw new Error(
          `The demo chart “${definition.name}” could not be saved.`,
        );
      }
      continue;
    }
    if (
      existingChart.currentVersion.datasetVersionId !== datasetVersionId ||
      !isDeepStrictEqual(
        existingChart.currentVersion.specification,
        definition.specification,
      ) ||
      !isDeepStrictEqual(
        existingChart.currentVersion.editorState,
        definition.editorState,
      )
    ) {
      const versionId = await chartRepository.saveVersion(
        identity,
        existingChart.id,
        definition,
      );
      if (!versionId) {
        throw new Error(
          `The demo chart “${definition.name}” could not be repaired.`,
        );
      }
    }
  }

  const charts = await chartRepository.listCharts(identity, projectId);
  let dashboard = await chartRepository.findDashboardByTitle(
    identity,
    projectId,
    DEMO_DASHBOARD_TITLE,
  );
  if (!dashboard) {
    const dashboardId = await chartRepository.createDashboard(
      identity,
      projectId,
      DEMO_DASHBOARD_TITLE,
      "two",
    );
    if (!dashboardId) throw new Error("The demo dashboard could not be saved.");
    dashboard = await chartRepository.getDashboard(identity, dashboardId);
  }
  if (!dashboard) throw new Error("The demo dashboard could not be reopened.");

  const ordered = definitions.flatMap((definition) => {
    const chart = charts.find(
      (candidate) => candidate.name === definition.name,
    );
    return chart ? [chart] : [];
  });
  const dashboardIsCurrent =
    dashboard.items.length === ordered.length &&
    dashboard.items.every(
      (item, index) =>
        item.chartVersionId === ordered[index]?.currentVersion.id &&
        item.position === index,
    );
  if (!dashboardIsCurrent) {
    const saved = await chartRepository.saveDashboardItems(
      identity,
      dashboard.id,
      "two",
      ordered.map((chart, index) => ({
        chartVersionId: chart.currentVersion.id,
        height: index < 2 ? 2 : 1,
        position: index,
        width: index < 2 ? 2 : 1,
      })),
    );
    if (!saved)
      throw new Error("The demo dashboard layout could not be saved.");
    dashboard = await chartRepository.getDashboard(identity, dashboard.id);
  }
  if (!dashboard) throw new Error("The demo dashboard could not be reopened.");

  return {
    chartCount: charts.length,
    dashboardId: dashboard.id,
    datasetVersionId,
    projectId,
  };
}

async function isDemoDatasetReady(
  identity: WorkspaceIdentity,
  datasetVersionId: string,
): Promise<boolean> {
  try {
    const version = datasetVersionSchema.parse(
      await requestDataApi(
        `/v1/dataset-versions/${datasetVersionId}`,
        identity,
        { method: "GET" },
      ),
    );
    const fields = new Map(
      version.schema.map((field) => [field.name, field.inferredType]),
    );
    return (
      version.rowCount >= 24 &&
      DEMO_NUMERIC_FIELDS.every((field) => {
        const inferredType = fields.get(field);
        return inferredType === "integer" || inferredType === "number";
      })
    );
  } catch {
    return false;
  }
}

async function createDemoDataset(
  identity: WorkspaceIdentity,
  projectId: string,
): Promise<string> {
  const content = new TextEncoder().encode(DEMO_CSV);
  const sha256 = createHash("sha256").update(content).digest("hex");
  const grant = pythonUploadGrantSchema.parse(
    await requestDataApi(`/v1/projects/${projectId}/uploads`, identity, {
      body: JSON.stringify({
        filename: "charto-executive-demo.csv",
        mimeType: "text/csv",
        sha256,
        sizeBytes: content.byteLength,
      }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    }),
  );

  const bytes = content.buffer.slice(
    content.byteOffset,
    content.byteOffset + content.byteLength,
  );
  await storeSignedOriginal(grant.uploadUrl, bytes);
  await requestDataApi(`/v1/uploads/${grant.uploadId}/inspect`, identity, {
    method: "POST",
  });
  const dataset = datasetResponseSchema.parse(
    await requestDataApi(`/v1/uploads/${grant.uploadId}/datasets`, identity, {
      body: JSON.stringify({
        headerRow: 1,
        mapping: {
          categoryColumn: 1,
          seriesColumn: 2,
          valueColumns: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        },
        sourceRange: DEMO_SOURCE_RANGE,
        sourceSheet: DEMO_SOURCE_SHEET,
      }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    }),
  );
  const run = demoCleaningRunResponseSchema.parse(
    await requestDataApi(
      `/v1/datasets/${dataset.datasetId}/cleaning-runs`,
      identity,
      { method: "POST" },
    ),
  );
  const approvedFindingIds = run.findings
    .filter(
      (finding) =>
        finding.actionable &&
        !finding.destructive &&
        finding.suggestedAction === "convert_number",
    )
    .map((finding) => finding.id);
  const approved = new Set(approvedFindingIds);
  const version = datasetVersionResponseSchema.parse(
    await requestDataApi(
      `/v1/cleaning-runs/${run.cleaningRunId}/approve`,
      identity,
      {
        body: JSON.stringify({
          approveAll: false,
          approvedFindingIds,
          confirmDestructive: false,
          rejectedFindingIds: run.findings
            .filter((finding) => !approved.has(finding.id))
            .map((finding) => finding.id),
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      },
    ),
  );
  return version.datasetVersionId;
}
