import { z } from "zod";

const optionalFolderId = z
  .union([z.literal(""), z.uuid()])
  .transform((value) => value || null);

export const createProjectSchema = z.object({
  description: z.string().trim().max(500),
  folderId: optionalFolderId,
  name: z.string().trim().min(1, "Enter a project name.").max(120),
});

export const renameProjectSchema = z.object({
  name: z.string().trim().min(1, "Enter a project name.").max(120),
  projectId: z.uuid(),
});

export const projectIdSchema = z.uuid();

export const createFolderSchema = z.object({
  name: z.string().trim().min(1, "Enter a folder name.").max(80),
});

export const workspaceQuerySchema = z.object({
  folderId: z.uuid().optional(),
  search: z.string().trim().max(80).optional(),
  sort: z.enum(["recent", "updated", "name"]).default("recent"),
  status: z.enum(["active", "archived", "all"]).default("active"),
});
