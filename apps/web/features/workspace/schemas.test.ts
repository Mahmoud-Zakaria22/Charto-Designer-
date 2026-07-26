import { describe, expect, it } from "vitest";

import {
  createFolderSchema,
  createProjectSchema,
  renameProjectSchema,
  workspaceQuerySchema,
} from "./schemas";

describe("workspace schemas", () => {
  it("normalizes project input and an empty folder", () => {
    expect(
      createProjectSchema.parse({
        description: "  Board-ready summary  ",
        folderId: "",
        name: "  Q3 story  ",
      }),
    ).toEqual({
      description: "Board-ready summary",
      folderId: null,
      name: "Q3 story",
    });
  });

  it("rejects empty and oversized names", () => {
    expect(createFolderSchema.safeParse({ name: " " }).success).toBe(false);
    expect(
      renameProjectSchema.safeParse({
        name: "x".repeat(121),
        projectId: "00000000-0000-4000-8000-000000000001",
      }).success,
    ).toBe(false);
  });

  it("accepts only bounded, known workspace filters", () => {
    expect(workspaceQuerySchema.parse({})).toEqual({
      sort: "recent",
      status: "active",
    });
    expect(
      workspaceQuerySchema.safeParse({ sort: "unsafe", status: "active" })
        .success,
    ).toBe(false);
    expect(
      workspaceQuerySchema.safeParse({ search: "x".repeat(81) }).success,
    ).toBe(false);
  });
});
