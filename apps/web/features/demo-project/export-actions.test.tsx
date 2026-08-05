import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  download: vi.fn(),
  exportChart: vi.fn(),
}));

vi.mock("@/features/manual-chart-editor/export-client", () => ({
  downloadExportAsset: mocks.download,
  exportManualChart: mocks.exportChart,
}));

import { createDemoCharts } from "./fixture";
import { DemoChartExportActions } from "./export-actions";

const DATASET_VERSION_ID = "10000000-0000-4000-8000-000000000001";
const PROJECT_ID = "20000000-0000-4000-8000-000000000001";
const CHART_ID = "30000000-0000-4000-8000-000000000001";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.exportChart.mockResolvedValue({
    blob: new Blob(["chart"]),
    chartId: CHART_ID,
    chartVersionId: "40000000-0000-4000-8000-000000000001",
    filename: "Revenue momentum.png",
    version: 2,
    warningCount: 0,
  });
});

describe("DemoChartExportActions", () => {
  it("downloads a transparent PNG from the saved demo card", async () => {
    const definition = createDemoCharts(DATASET_VERSION_ID)[0];
    if (!definition) throw new Error("Demo chart fixture is missing.");

    render(
      <DemoChartExportActions
        chartId={CHART_ID}
        name={definition.name}
        projectId={PROJECT_ID}
        snapshot={{
          presentation: definition.editorState.presentation as never,
          specification: definition.specification,
          visibility: definition.editorState.visibility as never,
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Transparent PNG" }));

    expect(
      await screen.findByText("Revenue momentum.png downloaded."),
    ).toBeVisible();
    expect(mocks.exportChart).toHaveBeenCalledWith(
      PROJECT_ID,
      expect.objectContaining({
        chartId: CHART_ID,
        format: "png",
        transparentBackground: true,
      }),
    );
    expect(mocks.download).toHaveBeenCalledOnce();
  });
});
