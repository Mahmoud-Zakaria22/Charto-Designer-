import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  downloadDataApiAsset,
  getOptionalIdentity,
  persistManualChartVersion,
  requestDataApi,
} = vi.hoisted(() => ({
  downloadDataApiAsset: vi.fn(),
  getOptionalIdentity: vi.fn(),
  persistManualChartVersion: vi.fn(),
  requestDataApi: vi.fn(),
}));

vi.mock("@/features/manual-chart-editor/server/persist-chart-version", () => ({
  persistManualChartVersion,
}));
vi.mock("@/lib/auth/session", () => ({ getOptionalIdentity }));
vi.mock("@/lib/data-api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/data-api/client")>();
  return { ...actual, downloadDataApiAsset };
});
vi.mock("@/lib/data-api/http", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/data-api/http")>();
  return { ...actual, requestDataApi };
});

import { POST } from "./route";

const projectId = "8f9ea9f4-8bed-43cb-b4e5-d38dd11f7aa6";
const datasetVersionId = "10000000-0000-4000-8000-000000000013";
const chartId = "30000000-0000-4000-8000-000000000001";
const chartVersionId = "40000000-0000-4000-8000-000000000001";
const exportId = "50000000-0000-4000-8000-000000000001";

function request(origin = "http://localhost:3000") {
  return new NextRequest(
    `http://localhost:3000/api/projects/${projectId}/charts/export`,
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
          visibility: { hiddenDataIndices: [], hiddenParts: ["grid"] },
        },
        format: "png",
        name: "Revenue momentum",
        specification: {
          chartType: "bar",
          content: {
            insight: "",
            subtitle: "FY26",
            title: "Revenue momentum",
          },
          datasetVersionId,
          encoding: {
            series: null,
            x: { field: "period", type: "category" },
            y: [{ field: "revenue", type: "number" }],
          },
          style: {
            lockBrandColors: true,
            palette: ["#454565", "#2ED0BF"],
            preset: "executive",
            showGrid: false,
            showLabels: true,
            showLegend: false,
          },
          version: 1,
        },
        transparentBackground: true,
      }),
      headers: { "Content-Type": "application/json", origin },
      method: "POST",
    },
  );
}

describe("manual chart export BFF", () => {
  beforeEach(() => {
    getOptionalIdentity.mockReset();
    persistManualChartVersion.mockReset();
    requestDataApi.mockReset();
    downloadDataApiAsset.mockReset();
    getOptionalIdentity.mockResolvedValue({
      email: "analyst@example.test",
      userId: "00000000-0000-4000-8000-000000000010",
    });
    persistManualChartVersion.mockResolvedValue({
      chartId,
      chartVersionId,
      version: 1,
    });
    requestDataApi
      .mockResolvedValueOnce({
        errorMessage: null,
        filename: null,
        id: exportId,
        status: "pending",
        warnings: [],
      })
      .mockResolvedValueOnce({
        errorMessage: null,
        filename: "Revenue momentum.png",
        id: exportId,
        status: "completed",
        warnings: [],
      });
    downloadDataApiAsset.mockResolvedValue({
      content: new Uint8Array([137, 80, 78, 71]),
      contentDisposition: "attachment; filename*=UTF-8''Revenue%20momentum.png",
      contentType: "image/png",
      etag: '"abc"',
    });
  });

  it("persists, renders, and downloads a transparent branded PNG", async () => {
    const response = await POST(request(), {
      params: Promise.resolve({ projectId }),
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(response.headers.get("x-charto-chart-id")).toBe(chartId);
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(
      new Uint8Array([137, 80, 78, 71]),
    );
    expect(requestDataApi).toHaveBeenNthCalledWith(
      1,
      "/v1/exports",
      expect.objectContaining({
        userId: "00000000-0000-4000-8000-000000000010",
      }),
      expect.objectContaining({
        body: expect.stringContaining('"transparentBackground":true'),
        method: "POST",
      }),
    );
  });

  it("rejects cross-origin export requests before persistence", async () => {
    const response = await POST(request("https://evil.example"), {
      params: Promise.resolve({ projectId }),
    });

    expect(response.status).toBe(400);
    expect(persistManualChartVersion).not.toHaveBeenCalled();
  });
});
