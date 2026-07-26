import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { PostgresWorkspaceRepository } from "@/features/workspace/repositories/postgres-workspace-repository";
import type { WorkspaceIdentity } from "@/features/workspace/types";
import { createDatabaseClient } from "@/lib/database/client";

const sql = createDatabaseClient();
const repository = new PostgresWorkspaceRepository(sql);
const createdUserIds: string[] = [];

function identity(label: string): WorkspaceIdentity {
  const userId = randomUUID();
  createdUserIds.push(userId);
  return { email: `${label}@example.test`, userId };
}

beforeAll(async () => {
  const [migration] = await sql<{ version_num: string }[]>`
    SELECT version_num FROM alembic_version
  `;
  expect(migration?.version_num).toBe("20260726_0002");
});

afterAll(async () => {
  if (createdUserIds.length) {
    await sql`DELETE FROM app_users WHERE id = ANY(${createdUserIds}::uuid[])`;
  }
  await sql.end();
});

describe("PostgresWorkspaceRepository authorization", () => {
  it("does not expose or mutate another user's project", async () => {
    const owner = identity("owner");
    const outsider = identity("outsider");
    const projectId = await repository.createProject(owner, {
      description: "Owner-only plan",
      folderId: null,
      name: "Confidential performance story",
    });
    await repository.ensurePersonalWorkspace(outsider);

    await expect(
      repository.openProject(outsider, projectId),
    ).resolves.toBeNull();
    await expect(
      repository.renameProject(outsider, projectId, "Unauthorized rename"),
    ).resolves.toBe(false);
    await expect(
      repository.setProjectStatus(outsider, projectId, "archived"),
    ).resolves.toBe(false);
    await expect(
      repository.duplicateProject(outsider, projectId),
    ).resolves.toBeNull();

    const ownerProject = await repository.openProject(owner, projectId);
    expect(ownerProject?.name).toBe("Confidential performance story");
    expect(ownerProject?.status).toBe("active");
  });

  it("persists projects and folders across repository instances", async () => {
    const owner = identity("persistent");
    const folderId = await repository.createFolder(owner, "Board reports");
    const projectId = await repository.createProject(owner, {
      description: "Persistent after session end",
      folderId,
      name: "Board performance",
    });

    const resumedRepository = new PostgresWorkspaceRepository(sql);
    const overview = await resumedRepository.getOverview(owner, {
      status: "active",
    });

    expect(overview.folders).toEqual([
      expect.objectContaining({ id: folderId, name: "Board reports" }),
    ]);
    expect(overview.projects).toEqual([
      expect.objectContaining({
        folderId,
        id: projectId,
        name: "Board performance",
      }),
    ]);
  });

  it("orders recent projects by last-opened time", async () => {
    const owner = identity("recent");
    const firstId = await repository.createProject(owner, {
      description: "",
      folderId: null,
      name: "Opened first",
    });
    const secondId = await repository.createProject(owner, {
      description: "",
      folderId: null,
      name: "Opened second",
    });

    await repository.openProject(owner, firstId);
    await sql`SELECT pg_sleep(0.01)`;
    await repository.openProject(owner, secondId);

    const overview = await repository.getOverview(owner, {
      sort: "recent",
      status: "active",
    });
    expect(overview.projects.map((project) => project.id)).toEqual([
      secondId,
      firstId,
    ]);
  });

  it("archives, filters, searches, and restores an authorized project", async () => {
    const owner = identity("lifecycle");
    const folderId = await repository.createFolder(owner, "Client work");
    const projectId = await repository.createProject(owner, {
      description: "North region review",
      folderId,
      name: "Client revenue",
    });

    await expect(
      repository.setProjectStatus(owner, projectId, "archived"),
    ).resolves.toBe(true);
    const archived = await repository.getOverview(owner, {
      folderId,
      search: "north",
      status: "archived",
    });
    expect(archived.projects.map((project) => project.id)).toEqual([projectId]);

    await expect(
      repository.setProjectStatus(owner, projectId, "active"),
    ).resolves.toBe(true);
    const active = await repository.getOverview(owner, {
      folderId,
      search: "client",
      status: "active",
    });
    expect(active.projects.map((project) => project.id)).toEqual([projectId]);

    const resumed = await repository.openProject(owner, projectId);
    expect(resumed?.id).toBe(projectId);
    expect(resumed?.lastOpenedAt).toBeInstanceOf(Date);
  });
});
