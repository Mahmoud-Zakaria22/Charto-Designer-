import Link from "next/link";
import { redirect } from "next/navigation";

import { BrandLogo, Button } from "@/components/ui/charto";
import { signOutAction } from "@/features/auth/actions";
import {
  createDemoProjectAction,
  createFolderAction,
  createProjectAction,
} from "@/features/workspace/actions";
import { ProjectCard } from "@/features/workspace/components/project-card";
import { SubmitButton } from "@/features/workspace/components/submit-button";
import { PostgresWorkspaceRepository } from "@/features/workspace/repositories/postgres-workspace-repository";
import { workspaceQuerySchema } from "@/features/workspace/schemas";
import { getOptionalIdentity } from "@/lib/auth/session";
import { getDatabaseClient } from "@/lib/database/client";

import styles from "./workspace.module.css";

export const dynamic = "force-dynamic";

interface WorkspacePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const notices: Record<string, string> = {
  "demo-project-ready": "The client demo project is ready.",
  "folder-created": "Folder ready.",
  "project-archived": "Project moved to the archive.",
  "project-renamed": "Project name updated.",
  "project-restored": "Project restored to active work.",
};

const errors: Record<string, string> = {
  "demo-project-failed":
    "The demo project could not be prepared. Confirm that PostgreSQL and the data API are running, then try again.",
  "folder-failed": "That folder could not be created.",
  "invalid-folder": "Enter a folder name up to 80 characters.",
  "invalid-name": "Enter a project name up to 120 characters.",
  "invalid-project": "Check the project details and try again.",
  "not-authorized": "That project is not available in your workspace.",
  "project-failed": "That project could not be created.",
};

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function WorkspacePage({
  searchParams,
}: WorkspacePageProps) {
  const identity = await getOptionalIdentity();
  if (!identity) redirect("/login?next=/workspace");

  const rawParams = await searchParams;
  const queryResult = workspaceQuerySchema.safeParse({
    folderId: single(rawParams.folder),
    search: single(rawParams.q),
    sort: single(rawParams.sort),
    status: single(rawParams.status),
  });
  const query = queryResult.success
    ? queryResult.data
    : workspaceQuerySchema.parse({});
  const repository = new PostgresWorkspaceRepository(getDatabaseClient());
  const overview = await repository.getOverview(identity, query);
  const notice = notices[single(rawParams.notice) ?? ""];
  const error = errors[single(rawParams.error) ?? ""];

  return (
    <main className={styles.workspacePage}>
      <header className={styles.workspaceHeader}>
        <Link aria-label="Charto Designer home" href="/">
          <BrandLogo size="md" />
        </Link>
        <div className={styles.workspaceAccount}>
          <span>{identity.email ?? "Secure account"}</span>
          <form action={signOutAction}>
            <Button type="submit" variant="ghost">
              Sign out
            </Button>
          </form>
        </div>
      </header>

      <section className={styles.workspaceHero}>
        <div>
          <span className="charto-eyebrow">My Co-Workspace</span>
          <h1>Pick up where your story left off.</h1>
          <p>
            Projects, folders, and recent work stay organized and ready for the
            next decision.
          </p>
          <Link
            className={styles.tourLink}
            href={
              overview.projects[0]
                ? `/tour?project=${overview.projects[0].id}`
                : "/tour"
            }
          >
            <span aria-hidden="true">?</span>
            Take the step-by-step product tour
          </Link>
        </div>
        <div className={styles.workspaceMetric}>
          <strong>{overview.projects.length}</strong>
          <span>projects in view</span>
        </div>
      </section>

      {(notice || error) && (
        <div
          className={error ? styles.errorNotice : styles.successNotice}
          role={error ? "alert" : "status"}
        >
          <span aria-hidden="true">{error ? "!" : "✓"}</span>
          {error ?? notice}
        </div>
      )}

      <div className={styles.workspaceLayout}>
        <aside className={styles.workspaceSidebar}>
          <div className={styles.sidebarHeading}>
            <span>Workspace</span>
            <strong>{overview.workspace.name}</strong>
          </div>

          <nav aria-label="Project folders" className={styles.folderNav}>
            <Link
              className={!query.folderId ? styles.folderActive : undefined}
              href="/workspace"
            >
              <span>All projects</span>
              <strong>⌁</strong>
            </Link>
            {overview.folders.map((folder) => (
              <Link
                className={
                  query.folderId === folder.id ? styles.folderActive : undefined
                }
                href={`/workspace?folder=${folder.id}`}
                key={folder.id}
              >
                <span>{folder.name}</span>
                <strong>{folder.activeProjectCount}</strong>
              </Link>
            ))}
            <Link
              className={
                query.status === "archived" ? styles.folderActive : undefined
              }
              href="/workspace?status=archived"
            >
              <span>Archived</span>
              <strong>◇</strong>
            </Link>
          </nav>

          <form action={createFolderAction} className={styles.folderForm}>
            <label htmlFor="folder-name">New folder</label>
            <div>
              <input
                id="folder-name"
                maxLength={80}
                name="name"
                placeholder="e.g. Quarterly reports"
                required
              />
              <SubmitButton
                aria-label="Create folder"
                pendingLabel="…"
                variant="secondary"
              >
                +
              </SubmitButton>
            </div>
          </form>
        </aside>

        <div className={styles.workspaceContent}>
          <section
            aria-labelledby="demo-project-title"
            className={styles.demoProject}
          >
            <div className={styles.demoCopy}>
              <span className={styles.sectionKicker}>Client-ready example</span>
              <h2 id="demo-project-title">Open a polished Charto showcase.</h2>
              <p>
                One click creates or repairs a numeric growth dataset, a premium
                Brand Pack, eight saved charts, and a guided client story with
                embedded data and direct exports.
              </p>
              <ul>
                <li>24 presentation-ready regional records</li>
                <li>Exact saved chart versions and responsive layouts</li>
                <li>Safe to reopen — the installer does not duplicate it</li>
              </ul>
            </div>
            <div className={styles.demoVisual} aria-hidden="true">
              <span className={styles.demoRadar}>
                <i />
              </span>
              <span className={styles.demoLine}>
                <i />
                <i />
                <i />
                <i />
              </span>
              <span className={styles.demoBubbles}>
                <i />
                <i />
                <i />
              </span>
            </div>
            <form action={createDemoProjectAction}>
              <SubmitButton
                className={styles.demoButton}
                pendingLabel="Preparing the showcase…"
              >
                Create or repair client demo <span aria-hidden="true">→</span>
              </SubmitButton>
            </form>
          </section>

          <section
            aria-labelledby="new-project-title"
            className={styles.newProject}
          >
            <div>
              <span className={styles.sectionKicker}>
                Start something clear
              </span>
              <h2 id="new-project-title">Create a project</h2>
            </div>
            <form action={createProjectAction} className={styles.projectForm}>
              <label>
                <span>Project name</span>
                <input
                  maxLength={120}
                  name="name"
                  placeholder="Q3 performance story"
                  required
                />
              </label>
              <label>
                <span>Description</span>
                <input
                  maxLength={500}
                  name="description"
                  placeholder="What should this project communicate?"
                />
              </label>
              <label>
                <span>Folder</span>
                <select defaultValue="" name="folderId">
                  <option value="">Unfiled</option>
                  {overview.folders.map((folder) => (
                    <option key={folder.id} value={folder.id}>
                      {folder.name}
                    </option>
                  ))}
                </select>
              </label>
              <SubmitButton pendingLabel="Creating…">
                Create project
              </SubmitButton>
            </form>
          </section>

          <section aria-labelledby="projects-title">
            <div className={styles.projectsHeading}>
              <div>
                <span className={styles.sectionKicker}>
                  Persistent project library
                </span>
                <h2 id="projects-title">
                  {query.status === "archived"
                    ? "Archived projects"
                    : "Recent projects"}
                </h2>
              </div>
              <form action="/workspace" className={styles.projectFilters}>
                <label>
                  <span className={styles.visuallyHidden}>Search projects</span>
                  <input
                    defaultValue={query.search}
                    name="q"
                    placeholder="Search projects"
                    type="search"
                  />
                </label>
                <label>
                  <span className={styles.visuallyHidden}>Project status</span>
                  <select defaultValue={query.status} name="status">
                    <option value="active">Active</option>
                    <option value="archived">Archived</option>
                    <option value="all">All statuses</option>
                  </select>
                </label>
                <label>
                  <span className={styles.visuallyHidden}>Sort projects</span>
                  <select defaultValue={query.sort} name="sort">
                    <option value="recent">Recently opened</option>
                    <option value="updated">Recently updated</option>
                    <option value="name">Name</option>
                  </select>
                </label>
                <Button type="submit" variant="secondary">
                  Apply
                </Button>
              </form>
            </div>

            {overview.projects.length ? (
              <div className={styles.projectGrid}>
                {overview.projects.map((project) => (
                  <ProjectCard key={project.id} project={project} />
                ))}
              </div>
            ) : (
              <div className={styles.emptyProjects}>
                <span aria-hidden="true">C</span>
                <div>
                  <h3>No projects match this view.</h3>
                  <p>
                    Create a project above or clear the current search and
                    filters.
                  </p>
                </div>
                <Link href="/workspace">Clear filters</Link>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
