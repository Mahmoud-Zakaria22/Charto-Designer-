import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { updateSession } from "./proxy";

describe("authentication proxy", () => {
  beforeEach(() => {
    vi.stubEnv("CHARTO_LOCAL_DEV_AUTH", "0");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("fails closed for protected routes when auth is not configured", async () => {
    const response = await updateSession(
      new NextRequest("http://localhost:3000/workspace"),
    );

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Fworkspace&reason=configuration",
    );
  });

  it("keeps the public landing route available without provider keys", async () => {
    const response = await updateSession(
      new NextRequest("http://localhost:3000/"),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });

  it("permits the explicit local identity on a loopback development request", async () => {
    vi.stubEnv("CHARTO_LOCAL_DEV_AUTH", "1");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000");
    vi.stubEnv("NODE_ENV", "development");

    const protectedResponse = await updateSession(
      new NextRequest("http://localhost:3000/workspace", {
        headers: { host: "localhost:3000" },
      }),
    );
    const loginResponse = await updateSession(
      new NextRequest("http://localhost:3000/login", {
        headers: { host: "localhost:3000" },
      }),
    );

    expect(protectedResponse.status).toBe(200);
    expect(protectedResponse.headers.get("location")).toBeNull();
    expect(loginResponse.status).toBe(307);
    expect(loginResponse.headers.get("location")).toBe(
      "http://localhost:3000/workspace",
    );
  });

  it("does not bypass authentication for production or non-loopback requests", async () => {
    vi.stubEnv("CHARTO_LOCAL_DEV_AUTH", "1");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000");
    vi.stubEnv("NODE_ENV", "production");

    const productionResponse = await updateSession(
      new NextRequest("http://localhost:3000/workspace"),
    );

    vi.stubEnv("NODE_ENV", "development");
    const remoteResponse = await updateSession(
      new NextRequest("http://192.168.1.20:3000/workspace"),
    );

    expect(productionResponse.status).toBe(307);
    expect(productionResponse.headers.get("location")).toContain(
      "/login?next=%2Fworkspace&reason=configuration",
    );
    expect(remoteResponse.status).toBe(307);
    expect(remoteResponse.headers.get("location")).toContain(
      "/login?next=%2Fworkspace&reason=configuration",
    );
  });
});
