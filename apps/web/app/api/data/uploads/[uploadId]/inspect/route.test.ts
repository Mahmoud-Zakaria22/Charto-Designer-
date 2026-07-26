import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { WORKBOOK_FIXTURE } from "@/features/data-intake/test-fixture";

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

describe("authorized workbook inspection proxy", () => {
  beforeEach(() => {
    getOptionalIdentity.mockReset();
    requestDataApi.mockReset();
    getOptionalIdentity.mockResolvedValue({
      email: "analyst@example.test",
      userId: "00000000-0000-4000-8000-000000000010",
    });
    requestDataApi.mockResolvedValue(WORKBOOK_FIXTURE);
  });

  it("returns the validated bounded workbook contract", async () => {
    const response = await POST(
      new NextRequest(
        `http://localhost:3000/api/data/uploads/${WORKBOOK_FIXTURE.uploadId}/inspect`,
        {
          headers: { origin: "http://localhost:3000" },
          method: "POST",
        },
      ),
      {
        params: Promise.resolve({ uploadId: WORKBOOK_FIXTURE.uploadId }),
      },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(WORKBOOK_FIXTURE);
    expect(requestDataApi).toHaveBeenCalledWith(
      `/v1/uploads/${WORKBOOK_FIXTURE.uploadId}/inspect`,
      expect.objectContaining({
        userId: "00000000-0000-4000-8000-000000000010",
      }),
      { method: "POST" },
    );
  });
});
