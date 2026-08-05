import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@charto/chart-core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@charto/chart-core")>();
  return {
    ...actual,
    mountChartJs: vi.fn(() => ({
      destroy: vi.fn(),
      resize: vi.fn(),
    })),
  };
});

import { ChartMigrationWorkspace } from "./chart-migration-workspace";
import { SUPPORTED_CHART_TYPES } from "@charto/chart-core";

describe("ChartMigrationWorkspace", () => {
  it("renders the complete migrated comparison surface", () => {
    const { container } = render(<ChartMigrationWorkspace />);

    expect(
      screen.getByRole("heading", { name: "Existing behavior, now typed." }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll("canvas")).toHaveLength(
      SUPPORTED_CHART_TYPES.length + 1,
    );
    expect(screen.getByText("65 migrated charts")).toBeInTheDocument();
  });

  it("keeps type, help, visibility, element, and history controls functional", () => {
    render(<ChartMigrationWorkspace />);

    fireEvent.change(screen.getByLabelText("Chart type"), {
      target: { value: "line" },
    });
    fireEvent.click(screen.getByRole("button", { name: /explain chart/i }));
    expect(
      within(screen.getByRole("dialog")).getByRole("heading", {
        name: "Line chart",
      }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Return to chart" }));

    const labels = screen.getByLabelText("Data labels");
    expect(labels).toBeChecked();
    fireEvent.click(labels);
    expect(labels).not.toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: /undo/i }));
    expect(screen.getByLabelText("Data labels")).toBeChecked();

    fireEvent.click(screen.getByRole("button", { name: /elements/i }));
    const titleControl = screen.getByRole("button", { name: /^title$/i });
    fireEvent.click(titleControl);
    expect(
      screen.queryByRole("heading", { name: "Revenue momentum" }),
    ).not.toBeInTheDocument();
  });

  it("applies presets, Auto Design, and individual data visibility", () => {
    render(<ChartMigrationWorkspace />);

    fireEvent.click(screen.getByRole("button", { name: "Creative Lab" }));
    expect(
      screen.getByText(
        "Creative Lab applied without replacing the Brand Pack.",
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /auto design/i }));
    expect(
      screen.getByText(/direct category comparison uses a clean column/i),
    ).toBeInTheDocument();

    const dataItems = screen.getByText("Data items").parentElement;
    expect(dataItems).not.toBeNull();
    const january = within(dataItems as HTMLElement).getByRole("button", {
      name: /jan/i,
    });
    expect(january).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(january);
    expect(january).toHaveAttribute("aria-pressed", "false");
  });
});
