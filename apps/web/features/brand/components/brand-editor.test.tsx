import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { BrandEditor } from "@/features/brand/components/brand-editor";
import { DEFAULT_BRAND_PALETTE } from "@/features/brand/types";

vi.mock("@/features/brand/actions", () => ({
  saveBrandPackAction: vi.fn(),
}));

const data = {
  current: null,
  project: {
    id: "8f9ea9f4-8bed-43cb-b4e5-d38dd11f7aa6",
    name: "Quarterly Story",
    role: "owner" as const,
  },
  versions: [],
};

describe("BrandEditor", () => {
  it("starts with Charto defaults and exposes a transparent logo upload", () => {
    const { container } = render(<BrandEditor data={data} />);

    expect(screen.getByDisplayValue("Quarterly Story Brand")).toBeVisible();
    expect(screen.getByLabelText("Brand color 1")).toHaveValue(
      DEFAULT_BRAND_PALETTE[0],
    );
    expect(screen.getByLabelText("Transparent logo upload")).toHaveAttribute(
      "accept",
      ".png,.svg,image/png,image/svg+xml",
    );
    expect(
      within(
        screen.getByRole("img", { name: "Example branded bar chart" }),
      ).getAllByText("42")[0],
    ).toBeVisible();
    expect(
      screen.getByRole("img", { name: "Interactive brand color waves" }),
    ).toBeVisible();
    expect(
      within(
        screen.getByRole("img", { name: "Interactive brand color waves" }),
      ).getByText("6"),
    ).toBeVisible();
    expect(
      container.querySelector('input[name="lockBrandColors"]'),
    ).toBeChecked();
  });

  it("updates the live preview and keeps chart-only overrides separate", () => {
    render(<BrandEditor data={data} />);
    const chart = screen.getByRole("img", {
      name: "Example branded bar chart",
    });
    const firstBar = chart.querySelector("i");

    fireEvent.change(screen.getByLabelText("Brand color 1"), {
      target: { value: "#123456" },
    });
    expect(firstBar).toHaveStyle({ background: "#123456" });
    expect(screen.getByLabelText("Choose brand color 1 visually")).toHaveValue(
      "#123456",
    );

    fireEvent.click(
      screen.getByLabelText("Preview a chart-level primary-color override"),
    );
    fireEvent.change(screen.getByLabelText("Chart-only override color"), {
      target: { value: "#654321" },
    });
    expect(firstBar).toHaveStyle({ background: "#654321" });
    expect(screen.getByLabelText("Brand color 1")).toHaveValue("#123456");
  });

  it("accepts an exact hex code and normalizes a code without the hash", () => {
    render(<BrandEditor data={data} />);
    const colorCode = screen.getByLabelText("Brand color 1");
    const firstBar = screen
      .getByRole("img", { name: "Example branded bar chart" })
      .querySelector("i");

    fireEvent.change(colorCode, { target: { value: "454565" } });

    expect(colorCode).toHaveValue("#454565");
    expect(firstBar).toHaveStyle({ background: "#454565" });
  });
});
