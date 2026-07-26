import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { openProject } = vi.hoisted(() => ({
  openProject: vi.fn().mockResolvedValue({
    description: "Executive reporting",
    folderId: null,
    folderName: null,
    id: "8f9ea9f4-8bed-43cb-b4e5-d38dd11f7aa6",
    lastOpenedAt: new Date("2026-07-26T00:00:00Z"),
    name: "Quarterly Story",
    status: "active",
    workspaceId: "7f9ea9f4-8bed-43cb-b4e5-d38dd11f7aa6",
  }),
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
      openProject = openProject;
    },
  }),
);

vi.mock("@/features/data-intake/components/data-setup-journey", () => ({
  DataSetupJourney: ({
    project,
  }: {
    project: { id: string; name: string };
  }) => <div data-testid="data-setup">{project.name}</div>,
}));

import DataSetupPage from "./page";

describe("Data Setup page", () => {
  it("loads the authorized project and dedicated journey", async () => {
    render(
      await DataSetupPage({
        params: Promise.resolve({
          projectId: "8f9ea9f4-8bed-43cb-b4e5-d38dd11f7aa6",
        }),
      }),
    );

    expect(
      screen.getByRole("heading", {
        name: "Bring structure in. Keep assumptions out.",
      }),
    ).toBeVisible();
    expect(screen.getByTestId("data-setup")).toHaveTextContent(
      "Quarterly Story",
    );
    expect(openProject).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "00000000-0000-4000-8000-000000000010",
      }),
      "8f9ea9f4-8bed-43cb-b4e5-d38dd11f7aa6",
    );
  });
});
