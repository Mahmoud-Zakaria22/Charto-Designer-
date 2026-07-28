import { beforeAll, describe, expect, it } from "vitest";

import {
  authenticateLocalDevelopmentUser,
  createLocalDevelopmentSession,
  hashLocalDevelopmentPassword,
  isLocalDevelopmentAuthEnabled,
  isLocalDevelopmentAuthRequest,
  isLoopbackHostHeader,
  isLoopbackHostname,
  type LocalDevelopmentEnvironment,
  verifyLocalDevelopmentSession,
} from "./local-development";

const password = "Correct-Horse-Charto-42!";
const identity = {
  email: "owner.one@charto.local",
  userId: "10000000-0000-4000-8000-000000000001",
};
const salt = Uint8Array.from({ length: 16 }, (_, index) => index + 1);
let localDevelopment: LocalDevelopmentEnvironment;

function encode(value: unknown): string {
  return btoa(JSON.stringify(value))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/u, "");
}

beforeAll(async () => {
  localDevelopment = {
    CHARTO_LOCAL_DEV_AUTH: "1",
    CHARTO_LOCAL_DEV_SESSION_SECRET:
      "test-only-session-secret-that-is-long-enough",
    CHARTO_LOCAL_DEV_USERS_B64: encode([
      {
        ...identity,
        passwordHash: await hashLocalDevelopmentPassword(password, salt),
        salt: btoa(String.fromCharCode(...salt))
          .replaceAll("+", "-")
          .replaceAll("/", "_")
          .replace(/=+$/u, ""),
      },
    ]),
    NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    NODE_ENV: "development",
  };
});

describe("local development authentication", () => {
  it("authenticates a configured user and rejects a wrong password", async () => {
    expect(
      await authenticateLocalDevelopmentUser(
        "OWNER.ONE@CHARTO.LOCAL",
        password,
        localDevelopment,
      ),
    ).toEqual(identity);
    expect(
      await authenticateLocalDevelopmentUser(
        identity.email,
        "wrong-password",
        localDevelopment,
      ),
    ).toBeNull();
  });

  it("creates a signed, expiring session for a configured identity", async () => {
    const now = Date.UTC(2026, 6, 28, 12);
    const token = await createLocalDevelopmentSession(
      identity,
      localDevelopment,
      now,
    );

    expect(
      await verifyLocalDevelopmentSession(
        token ?? undefined,
        localDevelopment,
        now + 1_000,
      ),
    ).toEqual(identity);
    expect(
      await verifyLocalDevelopmentSession(
        `${token}tampered`,
        localDevelopment,
        now + 1_000,
      ),
    ).toBeNull();
    expect(
      await verifyLocalDevelopmentSession(
        token ?? undefined,
        localDevelopment,
        now + 8 * 60 * 60 * 1_000,
      ),
    ).toBeNull();
  });

  it("revokes a session when its user is removed from configuration", async () => {
    const token = await createLocalDevelopmentSession(
      identity,
      localDevelopment,
    );
    const withoutUsers = {
      ...localDevelopment,
      CHARTO_LOCAL_DEV_USERS_B64: encode([]),
    };

    expect(
      await verifyLocalDevelopmentSession(token ?? undefined, withoutUsers),
    ).toBeNull();
  });

  it("requires explicit, complete loopback development configuration", () => {
    expect(isLocalDevelopmentAuthEnabled(localDevelopment)).toBe(true);
    expect(
      isLocalDevelopmentAuthRequest(
        "http://localhost:3000/workspace",
        localDevelopment,
      ),
    ).toBe(true);
    expect(
      isLocalDevelopmentAuthEnabled({
        ...localDevelopment,
        NODE_ENV: "production",
      }),
    ).toBe(false);
    expect(
      isLocalDevelopmentAuthEnabled({
        ...localDevelopment,
        CHARTO_LOCAL_DEV_SESSION_SECRET: "too-short",
      }),
    ).toBe(false);
    expect(
      isLocalDevelopmentAuthEnabled({
        ...localDevelopment,
        CHARTO_LOCAL_DEV_USERS_B64: "malformed",
      }),
    ).toBe(false);
    expect(
      isLocalDevelopmentAuthEnabled({
        ...localDevelopment,
        NEXT_PUBLIC_APP_URL: "https://demo.example.com",
      }),
    ).toBe(false);
  });

  it("recognizes loopback requests and rejects other hosts", () => {
    expect(
      isLocalDevelopmentAuthRequest(
        "http://192.168.1.20:3000/workspace",
        localDevelopment,
      ),
    ).toBe(false);
    expect(isLoopbackHostname("localhost")).toBe(true);
    expect(isLoopbackHostname("127.0.0.1")).toBe(true);
    expect(isLoopbackHostname("example.com")).toBe(false);
    expect(isLoopbackHostHeader("localhost:3000")).toBe(true);
    expect(isLoopbackHostHeader("192.168.1.20:3000")).toBe(false);
    expect(isLoopbackHostHeader(null)).toBe(false);
  });
});
