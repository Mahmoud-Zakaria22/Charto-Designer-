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

  it("accepts equivalent localhost aliases only in development", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000");
    vi.stubEnv("NODE_ENV", "development");

    expect(
      isSameOriginMutation(
        new NextRequest("http://localhost:3000/api/data", {
          headers: { origin: "http://127.0.0.1:3000" },
          method: "POST",
        }),
      ),
    ).toBe(true);

    vi.stubEnv("NODE_ENV", "production");
    expect(
      isSameOriginMutation(
        new NextRequest("http://localhost:3000/api/data", {
          headers: { origin: "http://127.0.0.1:3000" },
          method: "POST",
        }),
      ),
    ).toBe(false);
  });

  it("rejects different ports, external hosts, spoofed request hosts, and malformed origins", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000");
    vi.stubEnv("NODE_ENV", "development");

    for (const [requestUrl, origin] of [
      ["http://localhost:3000/api/data", "http://127.0.0.1:3001"],
      ["http://localhost:3000/api/data", "https://127.0.0.1:3000"],
      ["http://localhost:3000/api/data", "http://attacker.example:3000"],
      ["http://attacker.example:3000/api/data", "http://127.0.0.1:3000"],
      ["http://localhost:3000/api/data", "not an origin"],
    ] as const) {
      expect(
        isSameOriginMutation(
          new NextRequest(requestUrl, {
            headers: { origin },
            method: "POST",
          }),
        ),
      ).toBe(false);
    }
  });
});
