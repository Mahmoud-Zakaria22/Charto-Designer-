import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getOptionalIdentity, requestDataApi } = vi.hoisted(() => ({
  getOptionalIdentity: vi.fn(),
  requestDataApi: vi.fn(),
}));

vi.mock("@/lib/auth/session", () => ({ getOptionalIdentity }));
vi.mock("@/lib/data-api/http", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/data-api/http")>();
  return { ...actual, requestDataApi };
});

import { POST } from "./route";

const projectId = "8f9ea9f4-8bed-43cb-b4e5-d38dd11f7aa6";
const uploadId = "57e3a360-37c5-42ad-b41f-7d4178ab03ee";
const datasetId = "20000000-0000-4000-8000-000000000001";
const cleaningRunId = "30000000-0000-4000-8000-000000000001";
const datasetVersionId = "40000000-0000-4000-8000-000000000001";

function request(origin = "http://localhost:3000") {
  return new NextRequest(
    `http://localhost:3000/api/projects/${projectId}/data/prepare`,
    {
      body: JSON.stringify({
        headerRow: 1,
        mapping: {
          categoryColumn: 1,
          seriesColumn: null,
          valueColumns: [2],
        },
        sourceRange: "A1:B4",
        sourceSheet: "Sales",
        uploadId,
      }),
      headers: {
        "Content-Type": "application/json",
        origin,
      },
      method: "POST",
    },
  );
}

const convertibleFindingId = "50000000-0000-4000-8000-000000000001";
const destructiveFindingId = "50000000-0000-4000-8000-000000000002";

describe("dataset preparation BFF", () => {
  beforeEach(() => {
    getOptionalIdentity.mockReset();
    requestDataApi.mockReset();
    getOptionalIdentity.mockResolvedValue({
      email: "analyst@example.test",
      userId: "00000000-0000-4000-8000-000000000010",
    });
  });

  it("auto-approves safe, non-destructive numeric-text conversions", async () => {
    requestDataApi
      .mockResolvedValueOnce({ datasetId })
      .mockResolvedValueOnce({
        cleaningRunId,
        findings: [
          {
            actionable: true,
            destructive: false,
            id: convertibleFindingId,
            suggestedAction: "convert_number",
          },
        ],
      })
      .mockResolvedValueOnce({ datasetVersionId, rowCount: 3 });

    const response = await POST(request(), {
      params: Promise.resolve({ projectId }),
    });
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body).toEqual({
      datasetVersionId,
      findingCount: 1,
      keptSourceValueCount: 0,
      rowCount: 3,
    });
    expect(requestDataApi).toHaveBeenLastCalledWith(
      `/v1/cleaning-runs/${cleaningRunId}/approve`,
      expect.objectContaining({
        userId: "00000000-0000-4000-8000-000000000010",
      }),
      expect.objectContaining({
        body: expect.stringContaining(
          `"approvedFindingIds":["${convertibleFindingId}"]`,
        ),
        method: "POST",
      }),
    );
    const [, , options] = requestDataApi.mock.calls[2]!;
    const sentBody = JSON.parse((options as { body: string }).body);
    expect(sentBody.rejectedFindingIds).toEqual([]);
  });

  it("keeps destructive or non-numeric findings rejected so the source value is preserved", async () => {
    requestDataApi
      .mockResolvedValueOnce({ datasetId })
      .mockResolvedValueOnce({
        cleaningRunId,
        findings: [
          {
            actionable: true,
            destructive: false,
            id: convertibleFindingId,
            suggestedAction: "convert_number",
          },
          {
            actionable: true,
            destructive: true,
            id: destructiveFindingId,
            suggestedAction: "drop_row",
          },
        ],
      })
      .mockResolvedValueOnce({ datasetVersionId, rowCount: 3 });

    const response = await POST(request(), {
      params: Promise.resolve({ projectId }),
    });
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body).toEqual({
      datasetVersionId,
      findingCount: 2,
      keptSourceValueCount: 1,
      rowCount: 3,
    });
    const [, , options] = requestDataApi.mock.calls[2]!;
    const sentBody = JSON.parse((options as { body: string }).body);
    expect(sentBody.approvedFindingIds).toEqual([convertibleFindingId]);
    expect(sentBody.rejectedFindingIds).toEqual([destructiveFindingId]);
  });

  it("rejects cross-origin requests before touching the data service", async () => {
    const response = await POST(request("https://evil.example"), {
      params: Promise.resolve({ projectId }),
    });
    expect(response.status).toBe(400);
    expect(requestDataApi).not.toHaveBeenCalled();
  });
});
