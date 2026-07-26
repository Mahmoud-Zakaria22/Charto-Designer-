import { fireEvent, render, screen } from "@testing-library/react";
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

import { MANUAL_EDITOR_FIXTURE } from "./fixtures";
import { ManualChartEditor } from "./manual-chart-editor";

describe("ManualChartEditor", () => {
  it("renders the full three-zone editor with a live preview", () => {
    render(<ManualChartEditor {...MANUAL_EDITOR_FIXTURE} />);

    expect(
      screen.getByRole("heading", { name: "Design controls" }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Mapping inspector" }),
    ).toBeVisible();
    expect(
      screen.getByRole("img", { name: "Manual chart live preview" }),
    ).toBeVisible();
    expect(screen.getByText("Mapping valid")).toBeVisible();
  });

  it("updates live controls and includes them in undo and redo", () => {
    render(<ManualChartEditor {...MANUAL_EDITOR_FIXTURE} />);

    fireEvent.change(screen.getByLabelText("Chart title"), {
      target: { value: "A better revenue story" },
    });
    expect(
      screen.getByRole("heading", { name: "A better revenue story" }),
    ).toBeVisible();
    fireEvent.change(screen.getByLabelText("Chart shadow"), {
      target: { value: "strong" },
    });
    fireEvent.click(screen.getByRole("button", { name: /undo/i }));
    expect(screen.getByText(/History 2\/3/u)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /redo/i }));
    expect(screen.getByText(/History 3\/3/u)).toBeVisible();
  });

  it("prevents an empty Y mapping and creates a versioned save checkpoint", () => {
    render(<ManualChartEditor {...MANUAL_EDITOR_FIXTURE} />);

    fireEvent.click(screen.getByRole("checkbox", { name: "Revenue" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Margin" }));
    expect(
      screen.getByText("Choose at least one Y-axis measure."),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Save version" }));
    expect(screen.getByText("1 saved this session")).toBeVisible();
    expect(screen.getByText(/ready for Phase 14 persistence/u)).toBeVisible();
  });

  it("keeps complete chart help available", () => {
    render(<ManualChartEditor {...MANUAL_EDITOR_FIXTURE} />);
    fireEvent.click(screen.getByRole("button", { name: /help/i }));
    expect(screen.getByRole("dialog")).toBeVisible();
    expect(screen.getByText("Use it when")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Return to editor" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
