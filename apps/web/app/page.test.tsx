import { render, screen } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it } from "vitest";

import HomePage from "./page";

describe("HomePage", () => {
  it("identifies the runtime as a foundation without product features", () => {
    render(createElement(HomePage));

    expect(
      screen.getByRole("heading", { name: "Charto Designer foundation" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/approved product phases/i)).toBeInTheDocument();
  });
});
