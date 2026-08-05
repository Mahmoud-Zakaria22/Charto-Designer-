import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { BrandLogo } from "@/components/ui/charto";
import { PostgresChartRepository } from "@/features/saved-charts/repositories/postgres-chart-repository";
import { projectIdSchema } from "@/features/workspace/schemas";
import { PostgresWorkspaceRepository } from "@/features/workspace/repositories/postgres-workspace-repository";
import { getOptionalIdentity } from "@/lib/auth/session";
import { getDatabaseClient } from "@/lib/database/client";

import styles from "./project.module.css";

export const dynamic = "force-dynamic";

export default async function ProjectResumePage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const identity = await getOptionalIdentity();
  if (!identity) redirect("/login?next=/workspace");

  const parsedId = projectIdSchema.safeParse((await params).projectId);
  if (!parsedId.success) notFound();

  const repository = new PostgresWorkspaceRepository(getDatabaseClient());
  const project = await repository.openProject(identity, parsedId.data);
  if (!project) notFound();
  const resumeLocation = await repository.getResumeLocation(
    identity,
    parsedId.data,
  );
  if (resumeLocation && resumeLocation !== `/projects/${parsedId.data}`)
    redirect(resumeLocation);
  const savedCharts = await new PostgresChartRepository(
    getDatabaseClient(),
  ).listCharts(identity, parsedId.data);

  return (
    <main className={styles.projectPage}>
      <header className={styles.projectHeader}>
        <Link aria-label="Charto Designer workspace" href="/workspace">
          <BrandLogo size="md" />
        </Link>
        <Link className={styles.backLink} href="/workspace">
          ← My Co-Workspace
        </Link>
      </header>

      <section className={styles.projectHero}>
        <div className={styles.projectSummary}>
          <span className={styles.projectKicker}>
            {project.folderName ?? "Unfiled project"}
          </span>
          <h1>{project.name}</h1>
          <p>
            {project.description ||
              "A persistent place for your next clear, presentation-ready story."}
          </p>
          <dl>
            <div>
              <dt>Project status</dt>
              <dd>{project.status}</dd>
            </div>
            <div>
              <dt>Last opened</dt>
              <dd>
                {project.lastOpenedAt?.toLocaleString("en", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </dd>
            </div>
          </dl>
        </div>

        <div className={styles.resumeCard}>
          <span aria-hidden="true" className={styles.resumeMark}>
            C
          </span>
          <span className="charto-eyebrow">Project resume checkpoint</span>
          <h2>Your project is ready.</h2>
          <p>
            Continue from data preparation into deterministic chart
            recommendations and the manual designer, or update this project’s
            visual identity.
          </p>
          <div className={styles.resumeSteps}>
            <span>01</span>
            <div>
              <strong>Persistent foundation</strong>
              <small>Saved securely in your workspace</small>
            </div>
            <span>02</span>
            <div>
              <strong>Project identity</strong>
              <small>Versioned colors, typography, defaults, and logo</small>
            </div>
          </div>
          <div className={styles.resumeActions}>
            <Link
              className={styles.workspaceLink}
              href={`/projects/${project.id}/data`}
            >
              Set up project data <span aria-hidden="true">→</span>
            </Link>
            <Link
              className={styles.workspaceLink}
              href={`/projects/${project.id}/brand`}
            >
              Configure Brand Pack <span aria-hidden="true">→</span>
            </Link>
            <Link
              className={styles.workspaceLink}
              href={`/projects/${project.id}/charts`}
            >
              Open charts & design <span aria-hidden="true">→</span>
            </Link>
            {savedCharts.length ? (
              <Link
                className={styles.workspaceLink}
                href={`/projects/${project.id}/showcase`}
              >
                Open saved chart showcase <span aria-hidden="true">→</span>
              </Link>
            ) : null}
            <Link
              className={styles.workspaceLink}
              href={`/tour?project=${project.id}`}
            >
              Open beginner tour <span aria-hidden="true">?</span>
            </Link>
            <Link className={styles.workspaceLink} href="/workspace">
              Return to projects <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
