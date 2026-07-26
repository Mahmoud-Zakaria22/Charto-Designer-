import { describe, expect, it } from "vitest";

import {
  getAuthRedirect,
  isProtectedPath,
  isPublicAuthPath,
  safeNextPath,
} from "./routes";

describe("authentication route rules", () => {
  it("identifies protected and public authentication routes", () => {
    expect(isProtectedPath("/workspace")).toBe(true);
    expect(isProtectedPath("/workspace/recent")).toBe(true);
    expect(
      isProtectedPath("/projects/00000000-0000-4000-8000-000000000001"),
    ).toBe(true);
    expect(
      isProtectedPath("/projects/00000000-0000-4000-8000-000000000001/brand"),
    ).toBe(true);
    expect(isProtectedPath("/login")).toBe(false);
    expect(isPublicAuthPath("/forgot-password")).toBe(true);
  });

  it("rejects unsafe external redirect values", () => {
    expect(safeNextPath("https://example.com")).toBe("/workspace");
    expect(safeNextPath("//example.com")).toBe("/workspace");
    expect(safeNextPath("/workspace")).toBe("/workspace");
  });

  it("redirects only at authentication boundaries", () => {
    expect(getAuthRedirect("/workspace", false)).toBe(
      "/login?next=%2Fworkspace",
    );
    expect(getAuthRedirect("/login", true)).toBe("/workspace");
    expect(getAuthRedirect("/", false)).toBeNull();
  });
});
