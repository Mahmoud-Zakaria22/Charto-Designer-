import Link from "next/link";

import {
  archiveProjectAction,
  duplicateProjectAction,
  renameProjectAction,
  restoreProjectAction,
} from "@/features/workspace/actions";
import { SubmitButton } from "@/features/workspace/components/submit-button";
import type { WorkspaceProject } from "@/features/workspace/types";

import styles from "@/app/workspace/workspace.module.css";

function formatDate(value: Date | null): string {
  if (!value) return "Not opened yet";
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(value);
}

export function ProjectCard({ project }: { project: WorkspaceProject }) {
  const renameAction = renameProjectAction.bind(null, project.id);
  const duplicateAction = duplicateProjectAction.bind(null, project.id);
  const archiveAction = archiveProjectAction.bind(null, project.id);
  const restoreAction = restoreProjectAction.bind(null, project.id);

  return (
    <article className={styles.projectCard}>
      <div className={styles.projectCardTop}>
        <span className={styles.projectIcon} aria-hidden="true">
          {project.status === "archived" ? "◇" : "↗"}
        </span>
        <span
          className={
            project.status === "archived"
              ? styles.archivedBadge
              : styles.activeBadge
          }
        >
          {project.status}
        </span>
      </div>
      <div>
        <p className={styles.projectFolder}>
          {project.folderName ?? "Unfiled"}
        </p>
        <h2>{project.name}</h2>
        <p className={styles.projectDescription}>
          {project.description || "A new space for a clear data story."}
        </p>
      </div>
      <dl className={styles.projectMeta}>
        <div>
          <dt>Last opened</dt>
          <dd>{formatDate(project.lastOpenedAt)}</dd>
        </div>
        <div>
          <dt>Updated</dt>
          <dd>{formatDate(project.updatedAt)}</dd>
        </div>
      </dl>
      <div className={styles.projectActions}>
        {project.status === "active" ? (
          <Link className={styles.openProject} href={`/projects/${project.id}`}>
            Open project <span aria-hidden="true">→</span>
          </Link>
        ) : (
          <form action={restoreAction}>
            <SubmitButton pendingLabel="Restoring…" variant="secondary">
              Restore
            </SubmitButton>
          </form>
        )}
        <details className={styles.projectMenu}>
          <summary aria-label={`More actions for ${project.name}`}>•••</summary>
          <div className={styles.projectMenuPanel}>
            <form action={renameAction} className={styles.renameForm}>
              <label htmlFor={`rename-${project.id}`}>Rename project</label>
              <input
                defaultValue={project.name}
                id={`rename-${project.id}`}
                maxLength={120}
                name="name"
                required
              />
              <SubmitButton pendingLabel="Saving…" variant="secondary">
                Save name
              </SubmitButton>
            </form>
            <form action={duplicateAction}>
              <SubmitButton pendingLabel="Duplicating…" variant="ghost">
                Duplicate
              </SubmitButton>
            </form>
            {project.status === "active" && (
              <form action={archiveAction}>
                <SubmitButton pendingLabel="Archiving…" variant="danger">
                  Archive
                </SubmitButton>
              </form>
            )}
          </div>
        </details>
      </div>
    </article>
  );
}
