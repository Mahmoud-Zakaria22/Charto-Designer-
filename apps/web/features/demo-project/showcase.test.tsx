import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/chart-editor/chart-canvas", () => ({
  ChartCanvas: ({ label }: { label: string }) => (
    <canvas aria-label={label} role="img" />
  ),
}));

import {
  createDemoCharts,
  DEMO_BRAND_PALETTE,
  DEMO_NUMERIC_FIELDS,
} from "./fixture";
import { DemoProjectShowcase } from "./showcase";

const DATASET_VERSION_ID = "10000000-0000-4000-8000-000000000001";

describe("DemoProjectShowcase", () => {
  it("renders a professional saved-chart story with editor handoffs", () => {
    const definitions = createDemoCharts(DATASET_VERSION_ID);
    const rows = Array.from({ length: 24 }, (_, index) => ({
      Month:
        ["Jan", "Feb", "Mar", "Apr", "May", "Jun"][Math.floor(index / 4)] ??
        "Jan",
      Region: ["North", "South", "East", "West"][index % 4] ?? "North",
      ...Object.fromEntries(
        DEMO_NUMERIC_FIELDS.map((field, fieldIndex) => [
          field,
          100 + index * 10 + fieldIndex,
        ]),
      ),
    }));
    render(
      <DemoProjectShowcase
        brand={{
          name: "Northstar Executive Brand",
          palette: [...DEMO_BRAND_PALETTE],
          version: 1,
        }}
        charts={definitions.map((definition, index) => ({
          chartId: `20000000-0000-4000-8000-00000000000${index}`,
          chartType: definition.specification.chartType,
          chartVersionId: `30000000-0000-4000-8000-00000000000${index}`,
          insight: definition.specification.content.insight,
          name: definition.name,
          snapshot: {
            presentation: definition.editorState.presentation as never,
            specification: definition.specification,
            visibility: definition.editorState.visibility as never,
          },
          subtitle: definition.specification.content.subtitle,
        }))}
        dashboardTitle="Executive growth command center"
        data={{ datasetVersionId: DATASET_VERSION_ID, rows }}
        fields={[
          {
            inferredType: "text",
            name: "Month",
            nullable: false,
            sourceName: "Month",
          },
          {
            inferredType: "text",
            name: "Region",
            nullable: false,
            sourceName: "Region",
          },
          ...DEMO_NUMERIC_FIELDS.map((name) => ({
            inferredType: "number" as const,
            name,
            nullable: false,
            sourceName: name,
          })),
        ]}
        project={{
          id: "40000000-0000-4000-8000-000000000001",
          name: "Charto Executive Showcase",
        }}
      />,
    );

    expect(
      screen.getByRole("heading", {
        name: "A complete story, ready before the meeting starts.",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Customer experience radar" }),
    ).toBeVisible();
    expect(
      screen.getByRole("img", {
        name: "Growth opportunity map saved demo chart",
      }),
    ).toBeVisible();
    expect(screen.getAllByText("Alternative palette")).toHaveLength(2);
    expect(
      screen.getByRole("heading", {
        name: "Real regional performance data, embedded.",
      }),
    ).toBeVisible();
    expect(screen.getByRole("table")).toBeVisible();
    expect(
      screen.queryByText("Demo data upgrade required"),
    ).not.toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: /Polish this chart/i }),
    ).toHaveLength(8);
    expect(screen.getAllByRole("button", { name: "PNG" })).toHaveLength(8);
    expect(
      screen.getAllByRole("button", { name: "Transparent PNG" }),
    ).toHaveLength(8);
    expect(screen.getAllByRole("button", { name: "PowerPoint" })).toHaveLength(
      8,
    );
  });
});
