import { describe, expect, it, vi } from "vitest";

import {
  authenticateWithPassword,
  changePassword,
  requestPasswordReset,
  type PasswordAuthClient,
} from "./auth-service";

function createClient(error: { message: string } | null = null) {
  return {
    auth: {
      resetPasswordForEmail: vi.fn().mockResolvedValue({ error }),
      signInWithPassword: vi.fn().mockResolvedValue({ error }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
      updateUser: vi.fn().mockResolvedValue({ error }),
    },
  } satisfies PasswordAuthClient;
}

describe("managed password authentication contract", () => {
  it("authenticates with normalized credentials", async () => {
    const client = createClient();
    const authenticated = await authenticateWithPassword(client, {
      email: "person@example.com",
      password: "strong-password",
    });

    expect(authenticated).toBe(true);
    expect(client.auth.signInWithPassword).toHaveBeenCalledWith({
      email: "person@example.com",
      password: "strong-password",
    });
  });

  it("returns false for provider credential errors", async () => {
    const client = createClient({ message: "Invalid credentials" });
    await expect(
      authenticateWithPassword(client, {
        email: "person@example.com",
        password: "wrong-password",
      }),
    ).resolves.toBe(false);
  });

  it("uses the configured PKCE callback for password recovery", async () => {
    const client = createClient();
    const redirectTo =
      "http://localhost:3000/auth/callback?next=/reset-password/update";

    await expect(
      requestPasswordReset(client, { email: "person@example.com" }, redirectTo),
    ).resolves.toBe(true);
    expect(client.auth.resetPasswordForEmail).toHaveBeenCalledWith(
      "person@example.com",
      { redirectTo },
    );
  });

  it("updates the authenticated recovery session password", async () => {
    const client = createClient();

    await expect(
      changePassword(client, {
        confirmPassword: "Strong-pass-42!",
        password: "Strong-pass-42!",
      }),
    ).resolves.toBe(true);
    expect(client.auth.updateUser).toHaveBeenCalledWith({
      password: "Strong-pass-42!",
    });
  });
});
