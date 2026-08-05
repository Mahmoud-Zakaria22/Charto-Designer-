import { DEFAULT_CHART_PRESENTATION } from "@charto/chart-core";
import { notFound, redirect } from "next/navigation";

import { DEMO_DASHBOARD_TITLE } from "@/features/demo-project/fixture";
import { DemoProjectShowcase } from "@/features/demo-project/showcase";
import { chartEditorStateSchema } from "@/features/manual-chart-editor/schemas";
import { loadChartWorkflow } from "@/features/recommended-charts/server/load-chart-workflow";
import { PostgresChartRepository } from "@/features/saved-charts/repositories/postgres-chart-repository";
import { projectIdSchema } from "@/features/workspace/schemas";
import { getOptionalIdentity } from "@/lib/auth/session";
import { getDatabaseClient } from "@/lib/database/client";

export const dynamic = "force-dynamic";

export default async function ProjectShowcasePage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const projectId = projectIdSchema.safeParse((await params).projectId);
  if (!projectId.success) notFound();
  const identity = await getOptionalIdentity();
  if (!identity) {
    redirect(`/login?next=/projects/${projectId.data}/showcase`);
  }

  const workflow = await loadChartWorkflow(identity, projectId.data);
  if (!workflow) notFound();
  const charts = await new PostgresChartRepository(
    getDatabaseClient(),
  ).listCharts(identity, projectId.data);
  if (!charts.length) redirect(`/projects/${projectId.data}/charts`);

  return (
    <DemoProjectShowcase
      brand={{
        name: workflow.model.brandPack.name,
        palette: [...workflow.model.brandPack.palette],
        version: workflow.model.brandPack.version,
      }}
      charts={charts.map((chart) => {
        const editorState = chartEditorStateSchema.safeParse(
          chart.currentVersion.editorState,
        );
        return {
          chartId: chart.id,
          chartType: chart.currentVersion.specification.chartType,
          chartVersionId: chart.currentVersion.id,
          insight: chart.currentVersion.specification.content.insight,
          name: chart.name,
          snapshot: {
            presentation: editorState.success
              ? editorState.data.presentation
              : { ...DEFAULT_CHART_PRESENTATION },
            specification: chart.currentVersion.specification,
            visibility: editorState.success
              ? editorState.data.visibility
              : { hiddenDataIndices: [], hiddenParts: [] },
          },
          subtitle: chart.currentVersion.specification.content.subtitle,
        };
      })}
      dashboardTitle={DEMO_DASHBOARD_TITLE}
      data={workflow.model.data}
      fields={workflow.fields}
      project={workflow.model.project}
    />
  );
}
