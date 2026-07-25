import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import {
  BrandLogo,
  Button,
  ErrorState,
  LoadingState,
  Modal,
  Select,
  Tabs,
  TextInput,
  Toolbar,
  ToolbarButton,
  brandColors,
  breakpoints,
} from "../src";

describe("design tokens", () => {
  it("preserves the approved Charto brand palette", () => {
    expect(brandColors).toMatchObject({
      deepNavy: "#014b63",
      teal: "#087f86",
      aqua: "#2ed0bf",
      gold: "#ffcb1e",
      coral: "#cc2f67",
      ink: "#102033",
      muted: "#6b7890",
    });
  });

  it("records every reference-aligned responsive threshold", () => {
    expect(Object.values(breakpoints)).toEqual([620, 720, 780, 820, 960, 1150]);
  });
});

describe("foundational components", () => {
  it("gives the Charto logo an accessible name", () => {
    render(<BrandLogo />);
    expect(
      screen.getByRole("img", { name: "Charto Designer" }),
    ).toBeInTheDocument();
  });

  it("announces a loading button and prevents interaction", () => {
    render(<Button loading>Save chart</Button>);
    const button = screen.getByRole("button", { name: "Save chart" });

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });

  it("associates field help and errors with their controls", () => {
    render(
      <>
        <TextInput label="Chart title" hint="Shown above the chart." />
        <Select label="Chart type" error="Choose a chart type.">
          <option value="">Select one</option>
        </Select>
      </>,
    );

    expect(screen.getByLabelText("Chart title")).toHaveAccessibleDescription(
      "Shown above the chart.",
    );
    expect(screen.getByLabelText("Chart type")).toHaveAccessibleDescription(
      "Choose a chart type.",
    );
    expect(screen.getByLabelText("Chart type")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("renders semantic toolbar controls", () => {
    render(
      <Toolbar aria-label="Chart actions">
        <ToolbarButton pressed>Undo</ToolbarButton>
      </Toolbar>,
    );

    expect(
      screen.getByRole("toolbar", { name: "Chart actions" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Undo" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});

describe("interactive accessibility", () => {
  it("traps modal focus, closes with Escape, and restores focus", () => {
    const onClose = vi.fn();

    function ModalHarness() {
      const [open, setOpen] = useState(false);

      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open help
          </button>
          <Modal
            open={open}
            title="Chart help"
            onClose={() => {
              onClose();
              setOpen(false);
            }}
          >
            <button type="button">First action</button>
            <button type="button">Last action</button>
          </Modal>
        </>
      );
    }

    render(<ModalHarness />);
    const trigger = screen.getByRole("button", { name: "Open help" });
    trigger.focus();
    fireEvent.click(trigger);

    expect(
      screen.getByRole("dialog", { name: "Chart help" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close dialog" })).toHaveFocus();

    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(screen.getByRole("button", { name: "Last action" })).toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("supports arrow-key tab selection", () => {
    render(
      <Tabs
        aria-label="Chart settings"
        items={[
          { id: "design", label: "Design", content: <p>Design controls</p> },
          { id: "data", label: "Data", content: <p>Data controls</p> },
        ]}
      />,
    );

    const designTab = screen.getByRole("tab", { name: "Design" });
    designTab.focus();
    fireEvent.keyDown(designTab, { key: "ArrowRight" });

    expect(screen.getByRole("tab", { name: "Data" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByText("Data controls")).toBeVisible();
  });
});

describe("status states", () => {
  it("exposes loading and error status semantics", () => {
    render(
      <>
        <LoadingState label="Loading charts" />
        <ErrorState title="Unable to load" description="Try again." />
      </>,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Loading charts");
    expect(screen.getByRole("alert")).toHaveTextContent("Unable to load");
  });
});
