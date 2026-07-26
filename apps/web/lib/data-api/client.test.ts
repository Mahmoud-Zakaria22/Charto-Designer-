import { afterEach, describe, expect, it, vi } from "vitest";

import { DataApiRequestError, requestDataApi } from "@/lib/data-api/client";

describe("trusted Data API client", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("forwards only the verified server identity and internal secret", async () => {
    vi.stubEnv("PYTHON_API_URL", "http://python-api.internal:8000");
    vi.stubEnv("DATA_API_INTERNAL_SECRET", "server-only-secret");
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ ok: true })));
    vi.stubGlobal("fetch", fetchMock);

    await requestDataApi(
      "/v1/projects/00000000-0000-4000-8000-000000000001/uploads",
      {
        email: "analyst@example.test",
        userId: "00000000-0000-4000-8000-000000000010",
      },
      { method: "POST" },
    );

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    const headers = new Headers(init.headers);
    expect(headers.get("X-Charto-User-Id")).toBe(
      "00000000-0000-4000-8000-000000000010",
    );
    expect(headers.get("X-Charto-Internal-Secret")).toBe("server-only-secret");
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "http://python-api.internal:8000/v1/projects/00000000-0000-4000-8000-000000000001/uploads",
    );
  });

  it("converts backend details to a bounded safe error", async () => {
    vi.stubEnv("PYTHON_API_URL", "http://python-api.internal:8000");
    vi.stubEnv("DATA_API_INTERNAL_SECRET", "server-only-secret");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            detail: {
              code: "MACROS_NOT_ALLOWED",
              message: "Macro-enabled workbooks are not supported.",
            },
          }),
          { status: 422 },
        ),
      ),
    );

    await expect(
      requestDataApi("/v1/uploads/id/inspect", null, { method: "POST" }),
    ).rejects.toEqual(
      new DataApiRequestError(
        422,
        "MACROS_NOT_ALLOWED",
        "Macro-enabled workbooks are not supported.",
      ),
    );
  });
});
