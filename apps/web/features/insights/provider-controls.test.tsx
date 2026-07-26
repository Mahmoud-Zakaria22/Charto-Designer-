import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { INSIGHT_FIXTURES } from "./fixtures";
import { InsightProviderControls } from "./provider-controls";

describe("InsightProviderControls", () => {
  it("keeps AI disabled by default and requires consent", () => {
    render(<InsightProviderControls initialInsights={INSIGHT_FIXTURES} />);
    expect(screen.getByText("AI disabled")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Provider"), {
      target: { value: "remote" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Regenerate copy" }));
    expect(screen.getByText(/Consent is required/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Approve copy" })).toBeNull();
  });

  it("supports regenerate, edit, and approval without changing evidence", () => {
    render(<InsightProviderControls initialInsights={INSIGHT_FIXTURES} />);
    fireEvent.change(screen.getByLabelText("Provider"), {
      target: { value: "local" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Regenerate copy" }));

    const title = screen.getByLabelText(
      `Edit provider title for ${INSIGHT_FIXTURES[0]!.title}`,
    );
    fireEvent.change(title, { target: { value: "Edited provider title" } });
    expect(title).toHaveValue("Edited provider title");
    fireEvent.click(
      screen.getAllByRole("button", { name: "Approve copy" })[0]!,
    );
    expect(
      screen.getAllByRole("button", { name: "Approved" })[0],
    ).toHaveAttribute("aria-pressed", "true");
    expect(INSIGHT_FIXTURES[0]!.evidence.calculation).toBe("highest(revenue)");
  });
});
