import "@testing-library/jest-dom/vitest";

import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { createFixturePresentation } from "./fixtures";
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

  it("inserts, moves, resizes, styles, and undoes a saved chart", () => {
    render(
      <PresentationWorkspace initialDocument={createFixturePresentation()} />,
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
