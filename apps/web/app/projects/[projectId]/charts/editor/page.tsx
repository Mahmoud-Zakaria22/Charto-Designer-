import {
  DEFAULT_CHART_PRESENTATION,
  type ChartEditorSnapshot,
} from "@charto/chart-core";
import { CHART_TYPES } from "@charto/contracts";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import { ManualChartEditor } from "@/features/manual-chart-editor/manual-chart-editor";
import { applyBrandPackToSpecification } from "@/features/recommended-charts/brand-style";
import { loadChartWorkflow } from "@/features/recommended-charts/server/load-chart-workflow";
import { projectIdSchema } from "@/features/workspace/schemas";
import { getOptionalIdentity } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function ProjectChartEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{
    chartType?: string | string[];
    datasetVersion?: string | string[];
  }>;
}) {
  const parsedProjectId = projectIdSchema.safeParse((await params).projectId);
  if (!parsedProjectId.success) notFound();

  const identity = await getOptionalIdentity();
  if (!identity) {
    redirect(`/login?next=/projects/${parsedProjectId.data}/charts`);
  }

  const query = await searchParams;
  const version = z.uuid().safeParse(query.datasetVersion);
  const chartType = z.enum(CHART_TYPES).safeParse(query.chartType);
  if (!version.success || !chartType.success) notFound();

  const workflow = await loadChartWorkflow(
    identity,
    parsedProjectId.data,
    version.data,
  );
  if (!workflow) notFound();
  const preview = workflow.model.previews.find(
    (candidate) => candidate.chartType === chartType.data,
  )?.specification;
  if (!preview) notFound();

  const initialSnapshot: ChartEditorSnapshot = {
    presentation: {
      ...DEFAULT_CHART_PRESENTATION,
      colorStyle: workflow.model.brandPack.chartDefaults.lockBrandColors
        ? "solid"
        : DEFAULT_CHART_PRESENTATION.colorStyle,
    },
    specification: applyBrandPackToSpecification(
      preview,
      workflow.model.brandPack,
    ),
    visibility: { hiddenDataIndices: [], hiddenParts: [] },
  };

  return (
    <ManualChartEditor
      brandPack={{
        lockBrandColors: workflow.model.brandPack.chartDefaults.lockBrandColors,
        name: workflow.model.brandPack.name,
        palette: [...workflow.model.brandPack.palette],
        version: workflow.model.brandPack.version,
      }}
      data={workflow.model.data}
      fields={workflow.fields}
      initialSnapshot={initialSnapshot}
      navigation={{
        projectHref: `/projects/${parsedProjectId.data}`,
        recommendationsHref: `/projects/${parsedProjectId.data}/charts?datasetVersion=${version.data}`,
      }}
      project={workflow.model.project}
    />
  );
}
