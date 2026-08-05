import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { BrandLogo } from "@/components/ui/charto";
import { BrandEditor } from "@/features/brand/components/brand-editor";
import { PostgresBrandRepository } from "@/features/brand/repositories/postgres-brand-repository";
import { projectIdSchema } from "@/features/workspace/schemas";
import { getOptionalIdentity } from "@/lib/auth/session";
import { getDatabaseClient } from "@/lib/database/client";

import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function BrandPackPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const rawProjectId = (await params).projectId;
  const parsedProjectId = projectIdSchema.safeParse(rawProjectId);
  if (!parsedProjectId.success) notFound();

  const identity = await getOptionalIdentity();
  if (!identity) {
    redirect(`/login?next=/projects/${parsedProjectId.data}/brand`);
  }

  const repository = new PostgresBrandRepository(getDatabaseClient());
  const data = await repository.getEditorData(identity, parsedProjectId.data);
  if (!data) notFound();

  return (
    <main className={styles.brandPage}>
      <header className={styles.brandHeader}>
        <Link aria-label="Charto Designer workspace" href="/workspace">
          <BrandLogo size="md" />
        </Link>
        <nav aria-label="Project navigation">
          <Link href={`/projects/${data.project.id}`}>Project overview</Link>
          <Link href={`/projects/${data.project.id}/charts`}>
            Charts & design
          </Link>
          <Link href="/workspace">My Co-Workspace</Link>
        </nav>
      </header>

      <section className={styles.brandHero}>
        <div>
          <span className="charto-eyebrow">Project Brand Pack</span>
          <h1>Build once. Stay on brand everywhere.</h1>
          <p>
            Define the visual identity for <strong>{data.project.name}</strong>.
            Every saved version remains ready when you reopen the project.
          </p>
        </div>
        <div className={styles.heroStatus}>
          <span>
            {data.current ? `Version ${data.current.version}` : "New"}
          </span>
          <strong>
            {data.current ? "Brand identity saved" : "Ready to define"}
          </strong>
          <small>
            {data.project.role === "viewer"
              ? "Viewer access"
              : "Authorized project editor"}
          </small>
        </div>
      </section>

      <BrandEditor data={data} />
    </main>
  );
}
