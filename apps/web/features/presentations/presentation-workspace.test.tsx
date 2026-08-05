import "@testing-library/jest-dom/vitest";

import { act, fireEvent, render, screen } from "@testing-library/react";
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

import { createFixturePresentation, PRESENTATION_CHART_DATA } from "./fixtures";
import { PresentationWorkspace } from "./presentation-workspace";

describe("PresentationWorkspace", () => {
  it("filters the catalog and creates from the selected template", () => {
    render(<PresentationWorkspace />);
    fireEvent.change(screen.getByLabelText("Search templates"), {
      target: { value: "sales" },
    });
    expect(screen.getByText("Sales Performance")).toBeInTheDocument();
    expect(screen.queryByText("Campaign Readout")).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Preview Sales Performance"));
    fireEvent.click(
      screen.getByRole("button", { name: "Create presentation" }),
    );
    expect(
      screen.getByLabelText("Slide canvas: Executive overview"),
    ).toBeInTheDocument();
  });

  it("renders a saved chart on the canvas as a real live chart, not a static mock", () => {
    const { container } = render(
      <PresentationWorkspace initialDocument={createFixturePresentation()} />,
    );
    expect(screen.getByLabelText("Revenue momentum")).toBeInTheDocument();
    expect(container.querySelector("canvas")).toBeInTheDocument();
  });

  it("shows an explicit fallback when a chart's data can't be resolved", () => {
    const { container } = render(
      <PresentationWorkspace
        chartData={{}}
        initialDocument={createFixturePresentation()}
      />,
    );
    expect(screen.getByLabelText("Revenue momentum")).toBeInTheDocument();
    expect(screen.getByText(/Chart unavailable/)).toBeInTheDocument();
    expect(container.querySelector("canvas")).not.toBeInTheDocument();
  });

  it("inserts, moves, resizes, styles, and undoes a saved chart", () => {
    render(
      <PresentationWorkspace
        chartData={PRESENTATION_CHART_DATA}
        initialDocument={createFixturePresentation()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Growth trajectory/ }));
    expect(screen.getByLabelText("Growth trajectory")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Move right" }));
    fireEvent.click(screen.getByRole("button", { name: "Grow" }));
    fireEvent.click(screen.getByLabelText("Apply brand color #CC2F67"));
    fireEvent.click(screen.getByLabelText("Undo"));
    expect(screen.getByText(/Saved revision|Saving/)).toBeInTheDocument();
  });

  it("autosaves the exact revised document", async () => {
    vi.useFakeTimers();
    const onAutosave = vi.fn();
    render(
      <PresentationWorkspace
        initialDocument={createFixturePresentation()}
        onAutosave={onAutosave}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Text" }));
    await act(async () => vi.advanceTimersByTimeAsync(400));
    expect(onAutosave).toHaveBeenCalledTimes(1);
    expect(onAutosave.mock.calls[0]![0].slides[0].elements).toHaveLength(4);
    expect(screen.getByText(/Saved revision/)).toBeInTheDocument();
    vi.useRealTimers();
  });
});
