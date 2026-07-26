import { afterEach, describe, expect, it, vi } from "vitest";

import { inspectBrowserFile } from "@/features/data-intake/services/browser-upload";
import { WORKBOOK_FIXTURE } from "@/features/data-intake/test-fixture";

describe("secure browser upload sequence", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("hashes, grants, stores, and inspects in order", async () => {
    const bytes = new TextEncoder().encode("Region,Revenue\nNorth,120\n");
    const file = new File([bytes], "sales.csv", { type: "text/csv" });
    Object.defineProperty(file, "arrayBuffer", {
      value: vi.fn().mockResolvedValue(bytes.buffer),
    });
    vi.stubGlobal("crypto", {
      subtle: {
        digest: vi.fn().mockResolvedValue(new Uint8Array(32).fill(10).buffer),
      },
    });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            expiresAt: "2026-07-26T12:00:00Z",
            requiredMethod: "PUT",
            uploadId: WORKBOOK_FIXTURE.uploadId,
            uploadUrl: `/api/data/uploads/${WORKBOOK_FIXTURE.uploadId}/content?token=${"t".repeat(24)}`,
          }),
          { status: 201 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: "stored",
            uploadId: WORKBOOK_FIXTURE.uploadId,
          }),
        ),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify(WORKBOOK_FIXTURE)));
    vi.stubGlobal("fetch", fetchMock);
    const stages: string[] = [];

    const result = await inspectBrowserFile(
      "8f9ea9f4-8bed-43cb-b4e5-d38dd11f7aa6",
      file,
      (stage) => stages.push(stage),
    );

    expect(result).toEqual(WORKBOOK_FIXTURE);
    expect(stages).toEqual(["hashing", "grant", "uploading", "inspecting"]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[0]?.[0]).toContain(
      "/api/projects/8f9ea9f4-8bed-43cb-b4e5-d38dd11f7aa6/data/uploads",
    );
    expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({ method: "PUT" });
  });
});
