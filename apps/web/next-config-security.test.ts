import { describe, expect, it } from "vitest";

import nextConfig, { buildContentSecurityPolicy } from "./next.config";

describe("Next security headers", () => {
  it("sets CSP, anti-framing, MIME, referrer, and permissions policies", async () => {
    const entries = await nextConfig.headers!();
    const headers = new Map(
      entries[0]!.headers.map(({ key, value }) => [key, value]),
    );
    expect(headers.get("Content-Security-Policy")).toContain(
      "frame-ancestors 'none'",
    );
    expect(headers.get("X-Frame-Options")).toBe("DENY");
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(headers.get("Permissions-Policy")).toContain("camera=()");
  });

  it("allows React debugging only in development", () => {
    const developmentPolicy = buildContentSecurityPolicy(true);
    const productionPolicy = buildContentSecurityPolicy(false);

    expect(developmentPolicy).toContain(
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    );
    expect(developmentPolicy).toContain("connect-src 'self' ws: wss:");
    expect(productionPolicy).toContain(
      "script-src 'self' 'unsafe-inline'; connect-src 'self'",
    );
    expect(productionPolicy).not.toContain("'unsafe-eval'");
    expect(productionPolicy).not.toContain("ws:");
  });
});
