import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getOptionalIdentity, persistManualChartVersion } = vi.hoisted(() => ({
  getOptionalIdentity: vi.fn(),
  persistManualChartVersion: vi.fn(),
}));

vi.mock("@/features/manual-chart-editor/server/persist-chart-version", () => ({
  persistManualChartVersion,
}));
vi.mock("@/lib/auth/session", () => ({ getOptionalIdentity }));

import { POST } from "./route";

const projectId = "8f9ea9f4-8bed-43cb-b4e5-d38dd11f7aa6";

function request() {
  return new NextRequest(
    `http://localhost:3000/api/projects/${projectId}/charts/versions`,
    {
      body: JSON.stringify({
        chartId: null,
        editorState: {
          presentation: {
            axisNumberFormat: "standard",
            background: "#FFFFFF",
            barRadius: 12,
            chartSize: "ppt169",
            colorStyle: "solid",
            columnShape: "rounded",
            columnWidth: 72,
            labelPosition: "outside",
            labelShadow: "none",
            labelShape: "none",
            shadow: "soft",
          },
          visibility: { hiddenDataIndices: [], hiddenParts: [] },
        },
        name: "Revenue momentum",
        specification: {
          chartType: "bar",
          content: { insight: "", subtitle: "FY26", title: "Revenue momentum" },
          datasetVersionId: "10000000-0000-4000-8000-000000000013",
          encoding: {
            series: null,
            x: { field: "period", type: "category" },
            y: [{ field: "revenue", type: "number" }],
          },
          style: {
            palette: ["#454565", "#2ED0BF"],
            preset: "executive",
            showGrid: false,
            showLabels: true,
            showLegend: false,
          },
          version: 1,
        },
      }),
      headers: {
        "Content-Type": "application/json",
        origin: "http://localhost:3000",
      },
      method: "POST",
    },
  );
}

describe("manual chart version BFF", () => {
  beforeEach(() => {
    getOptionalIdentity.mockReset();
    persistManualChartVersion.mockReset();
    getOptionalIdentity.mockResolvedValue({
      email: "analyst@example.test",
      userId: "00000000-0000-4000-8000-000000000010",
    });
    persistManualChartVersion.mockResolvedValue({
      chartId: "30000000-0000-4000-8000-000000000001",
      chartVersionId: "40000000-0000-4000-8000-000000000001",
      version: 1,
    });
  });

  it("creates an authorized immutable chart version", async () => {
    const response = await POST(request(), {
      params: Promise.resolve({ projectId }),
    });

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ version: 1 });
    expect(persistManualChartVersion).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "00000000-0000-4000-8000-000000000010",
      }),
      projectId,
      expect.objectContaining({ name: "Revenue momentum" }),
    );
  });
});
