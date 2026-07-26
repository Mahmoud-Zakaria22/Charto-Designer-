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

function request(origin = "http://localhost:3000") {
  return new NextRequest(
    `http://localhost:3000/api/projects/${projectId}/data/uploads`,
    {
      body: JSON.stringify({
        filename: "sales.csv",
        mimeType: "text/csv",
        sha256: "a".repeat(64),
        sizeBytes: 120,
      }),
      headers: {
        "Content-Type": "application/json",
        ...(origin ? { origin } : {}),
      },
      method: "POST",
    },
  );
}

describe("Data Setup upload grant BFF", () => {
  beforeEach(() => {
    getOptionalIdentity.mockReset();
    requestDataApi.mockReset();
    getOptionalIdentity.mockResolvedValue({
      email: "analyst@example.test",
      userId: "00000000-0000-4000-8000-000000000010",
    });
    requestDataApi.mockResolvedValue({
      expiresAt: "2026-07-26T12:00:00Z",
      requiredMethod: "PUT",
      uploadId,
      uploadUrl: `/v1/uploads/${uploadId}/content?token=${"t".repeat(24)}`,
    });
  });

  it("maps an internal signed URL to the same-origin upload proxy", async () => {
    const response = await POST(request(), {
      params: Promise.resolve({ projectId }),
    });
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.uploadUrl).toBe(
      `/api/data/uploads/${uploadId}/content?token=${"t".repeat(24)}`,
    );
    expect(requestDataApi).toHaveBeenCalledWith(
      `/v1/projects/${projectId}/uploads`,
      expect.objectContaining({
        userId: "00000000-0000-4000-8000-000000000010",
      }),
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("rejects cross-origin and unauthenticated grants", async () => {
    const crossOrigin = await POST(request("https://evil.example"), {
      params: Promise.resolve({ projectId }),
    });
    expect(crossOrigin.status).toBe(400);
    expect(requestDataApi).not.toHaveBeenCalled();

    getOptionalIdentity.mockResolvedValue(null);
    const unauthenticated = await POST(request(), {
      params: Promise.resolve({ projectId }),
    });
    expect(unauthenticated.status).toBe(401);
  });
});
