import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HomePage from "./page";

describe("Charto landing page", () => {
  it("preserves the approved hero hierarchy and chart showcase", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", { name: /design less.*impress more/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: /animated circular chart showing Charto brand colors/i,
      }),
    ).toBeInTheDocument();
    const startLinks = screen.getAllByRole("link", { name: "Start creating" });

    expect(startLinks).toHaveLength(2);
    for (const link of startLinks) {
      expect(link).toHaveAttribute("href", "/login");
    }
    expect(
      screen.getByRole("navigation", { name: "Primary navigation" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Animated charts" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Brand-ready visuals" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Built for presentations" }),
    ).toBeInTheDocument();
  });
});
