"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { provisionDemoProject } from "@/features/demo-project/service";
import {
  createFolderSchema,
  createProjectSchema,
  projectIdSchema,
  renameProjectSchema,
} from "@/features/workspace/schemas";
import { PostgresWorkspaceRepository } from "@/features/workspace/repositories/postgres-workspace-repository";
import type { WorkspaceIdentity } from "@/features/workspace/types";
import { getOptionalIdentity } from "@/lib/auth/session";
import { getDatabaseClient } from "@/lib/database/client";

async function requireIdentity(): Promise<WorkspaceIdentity> {
  const identity = await getOptionalIdentity();
  if (!identity) redirect("/login?next=/workspace");
  return identity;
}

function workspaceLocation(kind: "error" | "notice", code: string): string {
  const query = new URLSearchParams({ [kind]: code });
  return `/workspace?${query.toString()}`;
}

export async function createFolderAction(formData: FormData) {
  const parsed = createFolderSchema.safeParse({
    name: formData.get("name"),
  });
  if (!parsed.success) redirect(workspaceLocation("error", "invalid-folder"));

  const identity = await requireIdentity();
  const repository = new PostgresWorkspaceRepository(getDatabaseClient());

  try {
    await repository.createFolder(identity, parsed.data.name);
  } catch {
    redirect(workspaceLocation("error", "folder-failed"));
  }

  revalidatePath("/workspace");
  redirect(workspaceLocation("notice", "folder-created"));
}

export async function createProjectAction(formData: FormData) {
  const parsed = createProjectSchema.safeParse({
    description: formData.get("description"),
    folderId: formData.get("folderId"),
    name: formData.get("name"),
  });
  if (!parsed.success) redirect(workspaceLocation("error", "invalid-project"));

  const identity = await requireIdentity();
  const repository = new PostgresWorkspaceRepository(getDatabaseClient());
  let projectId: string;

  try {
    projectId = await repository.createProject(identity, parsed.data);
  } catch {
    redirect(workspaceLocation("error", "project-failed"));
  }

  revalidatePath("/workspace");
  redirect(`/projects/${projectId}`);
}

export async function createDemoProjectAction() {
  const identity = await requireIdentity();
  let projectId: string;

  try {
    const demo = await provisionDemoProject(identity);
    projectId = demo.projectId;
  } catch {
    redirect(workspaceLocation("error", "demo-project-failed"));
  }

  revalidatePath("/workspace");
  revalidatePath(`/projects/${projectId}`);
  revalidatePath(`/projects/${projectId}/data`);
  revalidatePath(`/projects/${projectId}/charts`);
  revalidatePath(`/projects/${projectId}/showcase`);
  redirect(`/projects/${projectId}/showcase`);
}

export async function renameProjectAction(
  projectId: string,
  formData: FormData,
) {
  const parsed = renameProjectSchema.safeParse({
    name: formData.get("name"),
    projectId,
  });
  if (!parsed.success) redirect(workspaceLocation("error", "invalid-name"));

  const identity = await requireIdentity();
  const repository = new PostgresWorkspaceRepository(getDatabaseClient());
  const updated = await repository.renameProject(
    identity,
    parsed.data.projectId,
    parsed.data.name,
  );

  if (!updated) redirect(workspaceLocation("error", "not-authorized"));
  revalidatePath("/workspace");
  redirect(workspaceLocation("notice", "project-renamed"));
}

export async function duplicateProjectAction(projectId: string) {
  const parsedId = projectIdSchema.safeParse(projectId);
  if (!parsedId.success)
    redirect(workspaceLocation("error", "invalid-project"));

  const identity = await requireIdentity();
  const repository = new PostgresWorkspaceRepository(getDatabaseClient());
  const duplicateId = await repository.duplicateProject(
    identity,
    parsedId.data,
  );

  if (!duplicateId) redirect(workspaceLocation("error", "not-authorized"));
  revalidatePath("/workspace");
  redirect(`/projects/${duplicateId}`);
}

export async function archiveProjectAction(projectId: string) {
  await setStatus(projectId, "archived", "project-archived");
}

export async function restoreProjectAction(projectId: string) {
  await setStatus(projectId, "active", "project-restored");
}

async function setStatus(
  projectId: string,
  status: "active" | "archived",
  notice: string,
) {
  const parsedId = projectIdSchema.safeParse(projectId);
  if (!parsedId.success)
    redirect(workspaceLocation("error", "invalid-project"));

  const identity = await requireIdentity();
  const repository = new PostgresWorkspaceRepository(getDatabaseClient());
  const updated = await repository.setProjectStatus(
    identity,
    parsedId.data,
    status,
  );

  if (!updated) redirect(workspaceLocation("error", "not-authorized"));
  revalidatePath("/workspace");
  redirect(workspaceLocation("notice", notice));
}
