import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { getEditorData } = vi.hoisted(() => ({
  getEditorData: vi.fn().mockResolvedValue({
    current: null,
    project: {
      id: "8f9ea9f4-8bed-43cb-b4e5-d38dd11f7aa6",
      name: "Quarterly Story",
      role: "owner",
    },
    versions: [],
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

vi.mock("@/features/brand/repositories/postgres-brand-repository", () => ({
  PostgresBrandRepository: class {
    getEditorData = getEditorData;
  },
}));

vi.mock("@/features/brand/components/brand-editor", () => ({
  BrandEditor: () => <div data-testid="brand-editor">Brand editor</div>,
}));

import BrandPackPage from "./page";

describe("Brand Pack page", () => {
  it("loads the authorized project and the dedicated editor", async () => {
    render(
      await BrandPackPage({
        params: Promise.resolve({
          projectId: "8f9ea9f4-8bed-43cb-b4e5-d38dd11f7aa6",
        }),
      }),
    );

    expect(
      screen.getByRole("heading", {
        name: "Build once. Stay on brand everywhere.",
      }),
    ).toBeVisible();
    expect(screen.getByText("Quarterly Story")).toBeVisible();
    expect(screen.getByTestId("brand-editor")).toBeVisible();
    expect(getEditorData).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "00000000-0000-4000-8000-000000000010",
      }),
      "8f9ea9f4-8bed-43cb-b4e5-d38dd11f7aa6",
    );
  });
});
