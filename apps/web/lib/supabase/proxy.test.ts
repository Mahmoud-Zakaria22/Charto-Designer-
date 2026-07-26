import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { updateSession } from "./proxy";

describe("authentication proxy", () => {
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
});
