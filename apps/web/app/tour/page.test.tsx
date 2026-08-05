import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { WorkspaceOverview } from "@/features/workspace/types";

const { getOverview } = vi.hoisted(() => ({
  getOverview: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({
  getOptionalIdentity: vi.fn().mockResolvedValue({
    email: "owner@charto.local",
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

import TourPage from "./page";

const overview: WorkspaceOverview = {
  folders: [],
  projects: [
    {
      createdAt: new Date("2026-07-20T10:00:00Z"),
      description: "A presentation project.",
      folderId: null,
      folderName: null,
      id: "00000000-0000-4000-8000-000000000030",
      lastOpenedAt: new Date("2026-07-25T10:00:00Z"),
      name: "Leadership review",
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

describe("Tour page", () => {
  it("uses an authorized project and renders the complete beginner guide", async () => {
    getOverview.mockResolvedValue(overview);

    render(
      await TourPage({
        searchParams: Promise.resolve({
          project: "00000000-0000-4000-8000-000000000030",
        }),
      }),
    );

    expect(
      screen.getByRole("heading", {
        name: "Learn by building one clear story.",
      }),
    ).toBeVisible();
    expect(screen.getByText("9 simple steps")).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Leadership review" }),
    ).toHaveAttribute("href", "/projects/00000000-0000-4000-8000-000000000030");
    expect(getOverview).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "00000000-0000-4000-8000-000000000010",
      }),
      {
        sort: "recent",
        status: "active",
      },
    );
  });
});
