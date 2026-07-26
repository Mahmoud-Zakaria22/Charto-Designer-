import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/chart-editor/chart-canvas", () => ({
  ChartCanvas: ({ label }: { label: string }) => (
    <div aria-label={label} role="img" />
  ),
}));

import { SavedChartsDashboard } from "./saved-charts-dashboard";

describe("SavedChartsDashboard", () => {
  it("reopens exact saved chart versions and renames a chart", () => {
    render(<SavedChartsDashboard />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Open saved chart Monthly trajectory version 2",
      }),
    );
    expect(screen.getByText(/reopened at version 2/u)).toBeVisible();

    fireEvent.change(screen.getByLabelText("Selected chart name"), {
      target: { value: "Forecast trajectory" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Rename" }));
    expect(screen.getAllByText("Forecast trajectory").length).toBeGreaterThan(
      0,
    );
  });

  it("duplicates, archives, and restores charts without losing versions", () => {
    render(<SavedChartsDashboard />);
    const firstChart = screen
      .getByRole("button", {
        name: "Open saved chart Revenue momentum version 3",
      })
      .closest("article");
    expect(firstChart).not.toBeNull();

    fireEvent.click(
      within(firstChart!).getByRole("button", { name: "Duplicate" }),
    );
    expect(screen.getByText("Revenue momentum Copy")).toBeVisible();

    fireEvent.click(
      within(firstChart!).getByRole("button", { name: "Archive" }),
    );
    expect(
      screen.getByRole("button", { name: "Restore Revenue momentum" }),
    ).toBeVisible();
    expect(screen.getByText(/without deleting its versions/u)).toBeVisible();

    fireEvent.click(
      screen.getByRole("button", { name: "Restore Revenue momentum" }),
    );
    expect(screen.getByText("Revenue momentum restored.")).toBeVisible();
  });

  it("reorders, resizes, saves, and exports the dashboard", () => {
    render(<SavedChartsDashboard />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Move Revenue momentum right",
      }),
    );
    expect(screen.getByText("Dashboard order updated.")).toBeVisible();

    fireEvent.click(
      screen.getByRole("button", { name: "Resize Monthly trajectory" }),
    );
    fireEvent.change(screen.getByLabelText("Dashboard layout"), {
      target: { value: "three" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save dashboard" }));
    expect(
      screen.getByText("Dashboard state saved and reopenable."),
    ).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Export all charts" }));
    expect(screen.getByText(/3 exact chart versions/u)).toBeVisible();
  });
});
