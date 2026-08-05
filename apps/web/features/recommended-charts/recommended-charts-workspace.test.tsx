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

import { RECOMMENDED_CHARTS_FIXTURE } from "./fixtures";
import { RecommendedChartsWorkspace } from "./recommended-charts-workspace";

describe("RecommendedChartsWorkspace", () => {
  it("preserves ranking, reasons, warnings, and explicit renderer fallbacks", () => {
    render(<RecommendedChartsWorkspace {...RECOMMENDED_CHARTS_FIXTURE} />);

    const headings = screen.getAllByRole("heading", { level: 3 });
    expect(headings.map((heading) => heading.textContent)).toEqual([
      "100% stacked bars",
      "Grouped bars",
      "Combo chart",
      "Stacked bars",
    ]);
    expect(screen.getByText("Top match")).toBeVisible();
    expect(screen.getByText("97%")).toBeVisible();
    expect(
      screen.getByText(
        "Verify that each category's percentages use the same denominator.",
      ),
    ).toBeVisible();
    expect(screen.getAllByText("Advanced renderer required")).toHaveLength(2);
    expect(
      screen.getAllByRole("button", {
        name: "Use This Chart",
      })[0],
    ).toBeDisabled();
    expect(
      screen.getAllByRole("img", { name: /recommendation preview/i }),
    ).toHaveLength(2);
  });

  it("supports selection, customization handoff, and a save-ready draft", () => {
    render(<RecommendedChartsWorkspace {...RECOMMENDED_CHARTS_FIXTURE} />);

    const useButtons = screen.getAllByRole("button", {
      name: "Use This Chart",
    });
    fireEvent.click(useButtons[2]!);
    expect(screen.getByText(/Combo chart selected/u)).toBeVisible();

    const manualButtons = screen.getAllByRole("button", {
      name: "Open in Manual Editor",
    });
    fireEvent.click(manualButtons[2]!);
    expect(
      screen.getByText(/selected and ready for the manual designer/u),
    ).toBeVisible();

    const saveButtons = screen.getAllByRole("button", {
      name: "Save Chart Draft",
    });
    fireEvent.click(saveButtons[2]!);
    expect(screen.getByText("Draft Ready ✓")).toBeVisible();
    expect(screen.getByText(/in-session, save-ready draft/u)).toBeVisible();
  });

  it("links supported production recommendations to the manual designer", () => {
    render(
      <RecommendedChartsWorkspace
        {...RECOMMENDED_CHARTS_FIXTURE}
        navigation={{
          dataHref: "/projects/project/data",
          editorHref: "/projects/project/charts/editor",
          projectHref: "/projects/project",
        }}
      />,
    );

    const links = screen.getAllByRole("link", {
      name: "Open in Manual Editor",
    });
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute(
      "href",
      expect.stringContaining(
        "/projects/project/charts/editor?datasetVersion=",
      ),
    );
  });

  it("lets users reject and restore suggestions without re-ranking", () => {
    render(<RecommendedChartsWorkspace {...RECOMMENDED_CHARTS_FIXTURE} />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Reject 100% stacked bars",
      }),
    );
    expect(
      screen.queryByRole("heading", { name: "100% stacked bars" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Restore 1 rejected" }));
    expect(
      screen.getByRole("heading", { name: "100% stacked bars" }),
    ).toBeVisible();
    expect(screen.getByText("Top match")).toBeVisible();
  });
});
