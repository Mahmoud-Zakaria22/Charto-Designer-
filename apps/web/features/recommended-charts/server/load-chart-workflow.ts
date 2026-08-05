import type { ChartDataTable } from "@charto/chart-core";
import type { DatasetFieldSchema } from "@charto/contracts";

import {
  DEFAULT_BRAND_PALETTE,
  DEFAULT_BRAND_TYPOGRAPHY,
  DEFAULT_CHART_DEFAULTS,
  type BrandPackVersion,
} from "@/features/brand/types";
import { PostgresBrandRepository } from "@/features/brand/repositories/postgres-brand-repository";
import { PostgresWorkspaceRepository } from "@/features/workspace/repositories/postgres-workspace-repository";
import type { WorkspaceIdentity } from "@/features/workspace/types";
import { requestDataApi } from "@/lib/data-api/client";
import { getDatabaseClient } from "@/lib/database/client";

import { createRecommendationPreview } from "../create-preview";
import { PostgresChartWorkflowRepository } from "../repositories/postgres-chart-workflow-repository";
import {
  chartRecommendationResponseSchema,
  datasetVersionSchema,
} from "../schemas";
import type {
  ChartRecommendationResponse,
  RecommendedChartsModel,
} from "../types";

export interface LoadedChartWorkflow {
  fields: DatasetFieldSchema[];
  model: RecommendedChartsModel;
}

export async function loadChartWorkflow(
  identity: WorkspaceIdentity,
  projectId: string,
  requestedVersionId?: string,
): Promise<LoadedChartWorkflow | null> {
  const sql = getDatabaseClient();
  const workspaceRepository = new PostgresWorkspaceRepository(sql);
  const project = await workspaceRepository.openProject(identity, projectId);
  if (!project) return null;

  const workflowRepository = new PostgresChartWorkflowRepository(sql);
  const datasetVersionId = await workflowRepository.resolveDatasetVersionId(
    identity,
    projectId,
    requestedVersionId,
  );
  if (!datasetVersionId) return null;

  const brandRepository = new PostgresBrandRepository(sql);
  const [rawVersion, rawRecommendations, brandData] = await Promise.all([
    requestDataApi(`/v1/dataset-versions/${datasetVersionId}`, identity, {
      method: "GET",
    }),
    requestDataApi(
      `/v1/dataset-versions/${datasetVersionId}/recommendations`,
      identity,
      { method: "GET" },
    ),
    brandRepository.getEditorData(identity, projectId),
  ]);
  if (!brandData) return null;

  const version = datasetVersionSchema.parse(rawVersion);
  const response: ChartRecommendationResponse =
    chartRecommendationResponseSchema.parse(rawRecommendations);
  const fields: DatasetFieldSchema[] = version.schema;
  const data: ChartDataTable = {
    datasetVersionId: version.datasetVersionId,
    rows: version.preview.map((row) =>
      Object.fromEntries(
        fields.map((field, index) => [field.name, row[index] ?? null]),
      ),
    ),
  };
  const brandPack =
    brandData.current ?? createDefaultBrandPack(projectId, project.name);
  const previews = response.recommendations.map((candidate) =>
    createRecommendationPreview(candidate, fields, response),
  );

  return {
    fields,
    model: {
      brandPack,
      data,
      navigation: {
        dataHref: `/projects/${projectId}/data`,
        editorHref: `/projects/${projectId}/charts/editor`,
        projectHref: `/projects/${projectId}`,
      },
      previews,
      project: { id: project.id, name: project.name },
      response,
    },
  };
}

function createDefaultBrandPack(
  projectId: string,
  projectName: string,
): BrandPackVersion {
  return {
    chartDefaults: { ...DEFAULT_CHART_DEFAULTS },
    createdAt: new Date(0),
    id: "00000000-0000-4000-8000-000000000000",
    logo: null,
    logoPlacement: "footer-right",
    name: `${projectName} defaults`,
    palette: [...DEFAULT_BRAND_PALETTE],
    projectId,
    typography: { ...DEFAULT_BRAND_TYPOGRAPHY },
    version: 0,
  };
}
