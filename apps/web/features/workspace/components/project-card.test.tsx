import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { WorkspaceProject } from "@/features/workspace/types";

vi.mock("@/features/workspace/actions", () => ({
  archiveProjectAction: vi.fn(),
  duplicateProjectAction: vi.fn(),
  renameProjectAction: vi.fn(),
  restoreProjectAction: vi.fn(),
}));

import { ProjectCard } from "./project-card";

function project(status: "active" | "archived"): WorkspaceProject {
  return {
    createdAt: new Date("2026-07-20T10:00:00Z"),
    description: "A persistent performance story.",
    folderId: "00000000-0000-4000-8000-000000000002",
    folderName: "Board reports",
    id: "00000000-0000-4000-8000-000000000001",
    lastOpenedAt: new Date("2026-07-25T10:00:00Z"),
    name: "Q3 performance",
    status,
    updatedAt: new Date("2026-07-24T10:00:00Z"),
    workspaceId: "00000000-0000-4000-8000-000000000003",
  };
}

describe("ProjectCard", () => {
  it("offers resume, rename, duplicate, and archive for active projects", () => {
    render(<ProjectCard project={project("active")} />);

    expect(screen.getByRole("link", { name: /open project/i })).toHaveAttribute(
      "href",
      "/projects/00000000-0000-4000-8000-000000000001",
    );
    expect(screen.getByLabelText("Rename project")).toHaveValue(
      "Q3 performance",
    );
    expect(
      screen.getByRole("button", { name: "Duplicate" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Archive" })).toBeInTheDocument();
  });

  it("offers restoration without exposing a resume link for archived projects", () => {
    render(<ProjectCard project={project("archived")} />);

    expect(
      screen.queryByRole("link", { name: /open project/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Restore" })).toBeInTheDocument();
  });
});
