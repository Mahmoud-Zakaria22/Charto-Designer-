import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import { BrandLogo } from "@/components/ui/charto";
import { RecommendedChartsWorkspace } from "@/features/recommended-charts/recommended-charts-workspace";
import { loadChartWorkflow } from "@/features/recommended-charts/server/load-chart-workflow";
import { PostgresWorkspaceRepository } from "@/features/workspace/repositories/postgres-workspace-repository";
import { projectIdSchema } from "@/features/workspace/schemas";
import { getOptionalIdentity } from "@/lib/auth/session";
import { getDatabaseClient } from "@/lib/database/client";

import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function ProjectChartsPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ datasetVersion?: string | string[] }>;
}) {
  const parsedProjectId = projectIdSchema.safeParse((await params).projectId);
  if (!parsedProjectId.success) notFound();

  const identity = await getOptionalIdentity();
  if (!identity) {
    redirect(`/login?next=/projects/${parsedProjectId.data}/charts`);
  }
  const project = await new PostgresWorkspaceRepository(
    getDatabaseClient(),
  ).openProject(identity, parsedProjectId.data);
  if (!project) notFound();

  const rawVersion = (await searchParams).datasetVersion;
  const requestedVersion =
    typeof rawVersion === "string"
      ? z.uuid().safeParse(rawVersion)
      : { success: false as const };
  if (rawVersion !== undefined && !requestedVersion.success) notFound();

  const workflow = await loadChartWorkflow(
    identity,
    parsedProjectId.data,
    requestedVersion.success ? requestedVersion.data : undefined,
  );
  if (!workflow) {
    return (
      <main className={styles.emptyPage}>
        <header>
          <Link aria-label="Charto Designer workspace" href="/workspace">
            <BrandLogo size="md" />
          </Link>
          <Link href={`/projects/${project.id}`}>Project overview</Link>
        </header>
        <section>
          <span className="charto-eyebrow">Charts & design</span>
          <h1>Prepare data before opening charts.</h1>
          <p>
            {requestedVersion.success
              ? "That dataset version is not available in this project."
              : "This project does not have a normalized dataset version yet. Complete Data Setup once, then Charto can recommend and design charts from your real data."}
          </p>
          <Link href={`/projects/${project.id}/data`}>
            Open Data Setup <span aria-hidden="true">→</span>
          </Link>
        </section>
      </main>
    );
  }

  return <RecommendedChartsWorkspace {...workflow.model} />;
}
