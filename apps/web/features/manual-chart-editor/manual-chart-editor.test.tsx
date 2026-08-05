import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { downloadExportAsset, exportManualChart, saveManualChartVersion } =
  vi.hoisted(() => ({
    downloadExportAsset: vi.fn(),
    exportManualChart: vi.fn(),
    saveManualChartVersion: vi.fn(),
  }));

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
vi.mock("./export-client", () => ({
  downloadExportAsset,
  exportManualChart,
  saveManualChartVersion,
}));

import { MANUAL_EDITOR_FIXTURE } from "./fixtures";
import { ManualChartEditor } from "./manual-chart-editor";

describe("ManualChartEditor", () => {
  beforeEach(() => {
    downloadExportAsset.mockReset();
    exportManualChart.mockReset();
    saveManualChartVersion.mockReset();
    saveManualChartVersion.mockResolvedValue({
      chartId: "30000000-0000-4000-8000-000000000001",
      chartVersionId: "40000000-0000-4000-8000-000000000001",
      version: 1,
    });
    exportManualChart.mockResolvedValue({
      blob: new Blob(["pptx"]),
      chartId: "30000000-0000-4000-8000-000000000001",
      chartVersionId: "40000000-0000-4000-8000-000000000002",
      filename: "Revenue momentum.pptx",
      version: 2,
      warningCount: 0,
    });
  });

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
    expect(screen.getByText("Revenue Story Brand")).toBeVisible();
    expect(screen.getByText(/colors locked/u)).toBeVisible();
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

  it("prevents an empty Y mapping and creates a persisted version", async () => {
    render(<ManualChartEditor {...MANUAL_EDITOR_FIXTURE} />);

    fireEvent.click(screen.getByRole("checkbox", { name: "Revenue" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Margin" }));
    expect(
      screen.getByText("Choose at least one Y-axis measure."),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Save version" }));
    expect(await screen.findByText("Saved chart · version 1")).toBeVisible();
    expect(screen.getByText(/saved to this project/u)).toBeVisible();
  });

  it("keeps complete chart help available", () => {
    render(<ManualChartEditor {...MANUAL_EDITOR_FIXTURE} />);
    fireEvent.click(screen.getByRole("button", { name: /help/i }));
    expect(screen.getByRole("dialog")).toBeVisible();
    expect(screen.getByText("Use it when")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Return to editor" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("preserves locked brand colors and exposes element controls", () => {
    render(<ManualChartEditor {...MANUAL_EDITOR_FIXTURE} />);

    expect(screen.getByLabelText("Palette color 1")).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Bold Pop" }));
    expect(screen.getByLabelText("Palette color 1")).toHaveValue("#014b63");
    expect(
      screen.getByText(/Brand Pack colors preserved/u),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Unlock alternative colors" }),
    );
    expect(screen.getByLabelText("Palette color 1")).toBeEnabled();
    expect(screen.getByLabelText("Palette color 1")).toHaveValue("#cc2f67");
    expect(
      screen.getByText(/project Brand Pack remains unchanged/u),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Editorial" }));
    expect(screen.getByLabelText("Palette color 1")).toHaveValue("#1a1a1a");
    fireEvent.click(
      screen.getByRole("button", { name: "Restore Brand Pack colors" }),
    );
    expect(screen.getByLabelText("Palette color 1")).toBeDisabled();
    expect(screen.getByLabelText("Palette color 1")).toHaveValue("#014b63");

    fireEvent.click(screen.getByRole("button", { name: "Hide Title" }));
    expect(
      screen.queryByRole("heading", { name: "Revenue momentum" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show Title" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("exports PowerPoint through the production export workflow", async () => {
    render(<ManualChartEditor {...MANUAL_EDITOR_FIXTURE} />);

    fireEvent.click(screen.getByRole("button", { name: /export/i }));
    expect(
      screen.getByRole("heading", { name: "Export this chart" }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /PowerPoint/i }));
    expect(
      screen.getByRole("checkbox", { name: /Transparent background/i }),
    ).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Download PPTX" }));

    expect(
      await screen.findByText(/Revenue momentum.pptx downloaded/u),
    ).toBeVisible();
    expect(exportManualChart).toHaveBeenCalledWith(
      MANUAL_EDITOR_FIXTURE.project.id,
      expect.objectContaining({
        format: "pptx",
        transparentBackground: false,
      }),
    );
    expect(downloadExportAsset).toHaveBeenCalledOnce();
  });
});
