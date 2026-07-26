import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { storeSignedOriginal } = vi.hoisted(() => ({
  storeSignedOriginal: vi.fn(),
}));

vi.mock("@/lib/data-api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/data-api/client")>();
  return { ...actual, storeSignedOriginal };
});

import { PUT } from "./route";

const uploadId = "57e3a360-37c5-42ad-b41f-7d4178ab03ee";

describe("signed original upload proxy", () => {
  beforeEach(() => {
    storeSignedOriginal.mockReset();
    storeSignedOriginal.mockResolvedValue({ status: "stored", uploadId });
  });

  it("forwards bounded bytes to the token-scoped Python endpoint", async () => {
    const token = "t".repeat(24);
    const response = await PUT(
      new NextRequest(
        `http://localhost:3000/api/data/uploads/${uploadId}/content?token=${token}`,
        {
          body: "Category,Value\nA,1\n",
          method: "PUT",
        },
      ),
      { params: Promise.resolve({ uploadId }) },
    );

    expect(response.status).toBe(200);
    expect(storeSignedOriginal).toHaveBeenCalledWith(
      `/v1/uploads/${uploadId}/content?token=${token}`,
      expect.any(ArrayBuffer),
    );
  });

  it("rejects invalid grants before reading or forwarding content", async () => {
    const response = await PUT(
      new NextRequest(
        `http://localhost:3000/api/data/uploads/${uploadId}/content?token=short`,
        { body: "data", method: "PUT" },
      ),
      { params: Promise.resolve({ uploadId }) },
    );

    expect(response.status).toBe(400);
    expect(storeSignedOriginal).not.toHaveBeenCalled();
  });
});
