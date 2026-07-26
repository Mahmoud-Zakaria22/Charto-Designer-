import "@testing-library/jest-dom/vitest";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { INSIGHT_FIXTURES } from "./fixtures";
import { InsightPanel } from "./insight-panel";

describe("InsightPanel", () => {
  it("edits display copy without mutating deterministic evidence", () => {
    render(<InsightPanel />);
    fireEvent.click(
      screen.getByRole("button", { name: "Edit Highest value copy" }),
    );
    const editor = screen.getByLabelText("Edit Highest value");
    fireEvent.change(editor, { target: { value: "Executive wording" } });
    fireEvent.click(
      screen.getByRole("button", { name: "Save Highest value copy" }),
    );
    fireEvent.click(screen.getAllByRole("button", { name: "Evidence" })[0]!);
    expect(screen.getByText("Executive wording")).toBeInTheDocument();
    expect(
      screen.getByText(INSIGHT_FIXTURES[0]!.evidence.calculation),
    ).toBeInTheDocument();
    expect(INSIGHT_FIXTURES[0]!.text).toBe(
      "Jul has the highest value at 100.00.",
    );
  });

  it("hides and restores an insight while AI remains disabled", () => {
    render(<InsightPanel />);
    fireEvent.click(screen.getByRole("button", { name: "Hide Highest value" }));
    expect(
      screen.queryByRole("heading", { name: "Highest value" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Show Highest value" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show Highest value" }));
    expect(
      screen.getByRole("heading", { name: "Highest value" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("AI status")).toHaveTextContent("AI disabled");
  });
});
