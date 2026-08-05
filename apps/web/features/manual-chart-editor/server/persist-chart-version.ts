import "server-only";

import type { AuthIdentity } from "@/lib/auth/session";
import { getDatabaseClient } from "@/lib/database/client";
import { PostgresChartRepository } from "@/features/saved-charts/repositories/postgres-chart-repository";

import type { ManualChartVersionRequest } from "../schemas";

export interface PersistedChartVersion {
  chartId: string;
  chartVersionId: string;
  version: number;
}

export async function persistManualChartVersion(
  identity: AuthIdentity,
  projectId: string,
  input: ManualChartVersionRequest,
): Promise<PersistedChartVersion | null> {
  const repository = new PostgresChartRepository(getDatabaseClient());

  if (input.chartId) {
    const existing = (await repository.listCharts(identity, projectId)).find(
      (chart) => chart.id === input.chartId,
    );
    if (!existing) return null;
    const chartVersionId = await repository.saveVersion(
      identity,
      input.chartId,
      {
        datasetVersionId: input.specification.datasetVersionId,
        editorState: input.editorState,
        specification: input.specification,
      },
    );
    if (!chartVersionId) return null;
    return {
      chartId: input.chartId,
      chartVersionId,
      version: existing.currentVersion.version + 1,
    };
  }

  const chartId = await repository.createChart(identity, projectId, {
    datasetVersionId: input.specification.datasetVersionId,
    editorState: input.editorState,
    name: input.name,
    specification: input.specification,
  });
  if (!chartId) return null;
  const created = (await repository.listCharts(identity, projectId)).find(
    (chart) => chart.id === chartId,
  );
  if (!created) return null;
  return {
    chartId,
    chartVersionId: created.currentVersion.id,
    version: created.currentVersion.version,
  };
}
