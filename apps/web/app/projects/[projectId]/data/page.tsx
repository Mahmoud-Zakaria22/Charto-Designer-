import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { BrandLogo } from "@/components/ui/charto";
import { DataSetupJourney } from "@/features/data-intake/components/data-setup-journey";
import { PostgresWorkspaceRepository } from "@/features/workspace/repositories/postgres-workspace-repository";
import { projectIdSchema } from "@/features/workspace/schemas";
import { getOptionalIdentity } from "@/lib/auth/session";
import { getDatabaseClient } from "@/lib/database/client";

import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function DataSetupPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const parsedProjectId = projectIdSchema.safeParse((await params).projectId);
  if (!parsedProjectId.success) notFound();

  const identity = await getOptionalIdentity();
  if (!identity) {
    redirect(`/login?next=/projects/${parsedProjectId.data}/data`);
  }

  const repository = new PostgresWorkspaceRepository(getDatabaseClient());
  const project = await repository.openProject(identity, parsedProjectId.data);
  if (!project) notFound();

  return (
    <main className={styles.dataPage}>
      <header className={styles.dataHeader}>
        <Link aria-label="Charto Designer workspace" href="/workspace">
          <BrandLogo size="md" />
        </Link>
        <nav aria-label="Project navigation">
          <Link href={`/projects/${project.id}`}>Project overview</Link>
          <Link href={`/projects/${project.id}/brand`}>Brand Pack</Link>
          <Link href={`/projects/${project.id}/charts`}>Charts & design</Link>
          <Link href="/workspace">My Co-Workspace</Link>
        </nav>
      </header>

      <section className={styles.dataHero}>
        <div>
          <span className="charto-eyebrow">Project Data Setup</span>
          <h1>Bring structure in. Keep assumptions out.</h1>
          <p>
            Add and review data for <strong>{project.name}</strong> before any
            cleansing, visual styling, or chart decision is made.
          </p>
        </div>
        <div className={styles.heroStatus}>
          <span>Dedicated workflow</span>
          <strong>Source → review → map</strong>
          <small>Immutable originals · bounded previews</small>
        </div>
      </section>

      <DataSetupJourney
        project={{
          id: project.id,
          name: project.name,
        }}
      />
    </main>
  );
}
