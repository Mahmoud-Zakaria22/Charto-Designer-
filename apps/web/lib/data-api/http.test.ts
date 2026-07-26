import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { isSameOriginMutation } from "@/lib/data-api/http";

describe("Data API mutation origin checks", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("accepts configured same-origin requests and rejects missing origins", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://charto.example");

    expect(
      isSameOriginMutation(
        new NextRequest("https://internal.example/api/data", {
          headers: { origin: "https://charto.example" },
          method: "POST",
        }),
      ),
    ).toBe(true);
    expect(
      isSameOriginMutation(
        new NextRequest("https://internal.example/api/data", {
          method: "POST",
        }),
      ),
    ).toBe(false);
  });
});
