import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { GuidedTour } from "./guided-tour";

const project = {
  id: "00000000-0000-4000-8000-000000000030",
  name: "Existing project",
};

beforeEach(() => {
  window.localStorage.clear();
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: vi.fn().mockResolvedValue(undefined),
    },
  });
});

describe("GuidedTour", () => {
  it("walks through steps, copies examples, and links to live project screens", async () => {
    render(<GuidedTour project={project} />);

    expect(
      screen.getByRole("heading", { name: "Define one useful question" }),
    ).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Copy project brief" }));
    await waitFor(() =>
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        expect.stringContaining("Regional Sales Review"),
      ),
    );
    expect(screen.getByRole("button", { name: "Copied ✓" })).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Done — next step →" }));
    expect(
      screen.getByRole("heading", { name: "Create or choose a project" }),
    ).toBeVisible();
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "11",
    );
    expect(
      screen.getByRole("link", { name: "Open this screen ↗" }),
    ).toHaveAttribute("href", "/workspace");

    fireEvent.click(
      screen.getByRole("button", {
        name: /set the visual identity.*live now/i,
      }),
    );
    expect(
      screen.getByRole("link", { name: "Open this screen ↗" }),
    ).toHaveAttribute(
      "href",
      "/projects/00000000-0000-4000-8000-000000000030/brand",
    );
  });

  it("opens the integrated recommendation workflow", () => {
    render(<GuidedTour project={project} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: /choose a recommended chart.*live now/i,
      }),
    );

    expect(
      screen.getByRole("link", { name: "Open this screen ↗" }),
    ).toHaveAttribute(
      "href",
      "/projects/00000000-0000-4000-8000-000000000030/charts",
    );
  });

  it("explains when a project is required and persists progress locally", async () => {
    const { unmount } = render(<GuidedTour project={null} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: /set the visual identity.*live now/i,
      }),
    );
    expect(screen.getByText(/create a project first/i)).toBeVisible();
    expect(
      screen.queryByRole("link", { name: "Open this screen ↗" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Done — next step →" }));
    await waitFor(() =>
      expect(
        window.localStorage.getItem("charto:guided-tour:v1:workspace"),
      ).toContain('"activeIndex":3'),
    );
    unmount();
    render(<GuidedTour project={null} />);

    expect(
      await screen.findByRole("heading", { name: "Add the example data" }),
    ).toBeVisible();
  });
});
