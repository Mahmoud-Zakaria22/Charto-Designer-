import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { BrandLogo } from "@/components/ui/charto";
import { GuidedTour } from "@/features/tour/guided-tour";
import { PostgresWorkspaceRepository } from "@/features/workspace/repositories/postgres-workspace-repository";
import { projectIdSchema } from "@/features/workspace/schemas";
import { getOptionalIdentity } from "@/lib/auth/session";
import { getDatabaseClient } from "@/lib/database/client";

import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  description:
    "Learn Charto Designer with a complete, copy-ready example workflow.",
  title: "Guided product tour",
};

interface TourPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function TourPage({ searchParams }: TourPageProps) {
  const identity = await getOptionalIdentity();
  if (!identity) redirect("/login?next=/tour");

  const repository = new PostgresWorkspaceRepository(getDatabaseClient());
  const overview = await repository.getOverview(identity, {
    sort: "recent",
    status: "active",
  });
  const requestedProject = projectIdSchema.safeParse(
    single((await searchParams).project),
  );
  const project =
    (requestedProject.success
      ? overview.projects.find(
          (candidate) => candidate.id === requestedProject.data,
        )
      : undefined) ??
    overview.projects[0] ??
    null;

  return (
    <main className={styles.tourPage}>
      <header className={styles.tourHeader}>
        <Link aria-label="Charto Designer workspace" href="/workspace">
          <BrandLogo size="md" />
        </Link>
        <nav aria-label="Tour navigation">
          {project && (
            <Link href={`/projects/${project.id}`}>{project.name}</Link>
          )}
          <Link href="/workspace">My Co-Workspace</Link>
        </nav>
      </header>

      <section className={styles.tourHero}>
        <div>
          <span className="charto-eyebrow">Beginner guided tour</span>
          <h1>Learn by building one clear story.</h1>
          <p>
            Follow a complete example from project setup to presentation. Your
            progress is saved in this browser, and every live action opens the
            correct screen for your project.
          </p>
        </div>
        <div className={styles.heroFacts}>
          <strong>9 simple steps</strong>
          <span>One consistent example</span>
          <small>No changes happen until you choose to make them.</small>
        </div>
      </section>

      <GuidedTour
        project={
          project
            ? {
                id: project.id,
                name: project.name,
              }
            : null
        }
      />
    </main>
  );
}
