import { describe, expect, it } from "vitest";

import {
  loginSchema,
  resetRequestSchema,
  updatePasswordSchema,
} from "./schemas";

describe("authentication schemas", () => {
  it("normalizes valid email credentials", () => {
    expect(
      loginSchema.parse({
        email: " Person@Example.COM ",
        password: "a-secure-password",
      }),
    ).toEqual({
      email: "person@example.com",
      password: "a-secure-password",
    });
  });

  it("rejects malformed recovery emails", () => {
    expect(
      resetRequestSchema.safeParse({ email: "not-an-email" }).success,
    ).toBe(false);
  });

  it("requires a strong matching replacement password", () => {
    expect(
      updatePasswordSchema.safeParse({
        confirmPassword: "Strong-pass-42!",
        password: "Strong-pass-42!",
      }).success,
    ).toBe(true);
    expect(
      updatePasswordSchema.safeParse({
        confirmPassword: "different",
        password: "Strong-pass-42!",
      }).success,
    ).toBe(false);
  });
});
