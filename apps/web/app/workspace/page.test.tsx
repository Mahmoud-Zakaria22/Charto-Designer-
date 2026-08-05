import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { WorkspaceOverview } from "@/features/workspace/types";

const { getOverview } = vi.hoisted(() => ({
  getOverview: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  getOptionalIdentity: vi.fn().mockResolvedValue({
    email: "analyst@example.test",
    userId: "00000000-0000-4000-8000-000000000010",
  }),
}));

vi.mock("@/lib/database/client", () => ({
  getDatabaseClient: vi.fn(() => ({})),
}));

vi.mock(
  "@/features/workspace/repositories/postgres-workspace-repository",
  () => ({
    PostgresWorkspaceRepository: class {
      getOverview = getOverview;
    },
  }),
);

vi.mock("@/features/workspace/actions", () => ({
  archiveProjectAction: vi.fn(),
  createDemoProjectAction: vi.fn(),
  createFolderAction: vi.fn(),
  createProjectAction: vi.fn(),
  duplicateProjectAction: vi.fn(),
  renameProjectAction: vi.fn(),
  restoreProjectAction: vi.fn(),
}));

import WorkspacePage from "./page";

const overview: WorkspaceOverview = {
  folders: [
    {
      activeProjectCount: 1,
      id: "00000000-0000-4000-8000-000000000020",
      name: "Board reports",
    },
  ],
  projects: [
    {
      createdAt: new Date("2026-07-20T10:00:00Z"),
      description: "A persistent performance story.",
      folderId: "00000000-0000-4000-8000-000000000020",
      folderName: "Board reports",
      id: "00000000-0000-4000-8000-000000000030",
      lastOpenedAt: new Date("2026-07-25T10:00:00Z"),
      name: "Q3 performance",
      status: "active",
      updatedAt: new Date("2026-07-24T10:00:00Z"),
      workspaceId: "00000000-0000-4000-8000-000000000040",
    },
  ],
  workspace: {
    id: "00000000-0000-4000-8000-000000000040",
    name: "My Co-Workspace",
    role: "owner",
  },
};

beforeEach(() => {
  getOverview.mockResolvedValue(overview);
});

describe("My Co-Workspace page", () => {
  it("renders project creation, folders, filters, and recent projects", async () => {
    render(
      await WorkspacePage({
        searchParams: Promise.resolve({}),
      }),
    );

    expect(
      screen.getByRole("heading", {
        name: "Pick up where your story left off.",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Create a project" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /create or repair client demo/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/eight saved charts/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /board reports/i }),
    ).toHaveAttribute(
      "href",
      "/workspace?folder=00000000-0000-4000-8000-000000000020",
    );
    expect(
      screen.getByRole("heading", { name: "Q3 performance" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /open project/i })).toHaveAttribute(
      "href",
      "/projects/00000000-0000-4000-8000-000000000030",
    );
    expect(screen.getByPlaceholderText("Search projects")).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: /take the step-by-step product tour/i,
      }),
    ).toHaveAttribute(
      "href",
      "/tour?project=00000000-0000-4000-8000-000000000030",
    );
  });

  it("validates and passes bounded query filters to persistence", async () => {
    render(
      await WorkspacePage({
        searchParams: Promise.resolve({
          folder: "00000000-0000-4000-8000-000000000020",
          q: "performance",
          sort: "name",
          status: "all",
        }),
      }),
    );

    expect(getOverview).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "00000000-0000-4000-8000-000000000010",
      }),
      {
        folderId: "00000000-0000-4000-8000-000000000020",
        search: "performance",
        sort: "name",
        status: "all",
      },
    );
  });
});
