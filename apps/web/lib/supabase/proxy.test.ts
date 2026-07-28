import { NextRequest } from "next/server";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  createLocalDevelopmentSession,
  hashLocalDevelopmentPassword,
  LOCAL_DEVELOPMENT_SESSION_COOKIE,
} from "@/lib/auth/local-development";

vi.mock("@/lib/auth/config", () => ({
  isAuthConfigured: () =>
    Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    ),
}));

import { updateSession } from "./proxy";

const identity = {
  email: "owner.one@charto.local",
  userId: "10000000-0000-4000-8000-000000000001",
};
let encodedUsers: string;
const originalNodeEnvironment = process.env.NODE_ENV;

function encode(value: unknown): string {
  return btoa(JSON.stringify(value))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/u, "");
}

beforeAll(async () => {
  const salt = Uint8Array.from({ length: 16 }, (_, index) => index + 1);
  encodedUsers = encode([
    {
      ...identity,
      passwordHash: await hashLocalDevelopmentPassword(
        "Correct-Horse-Charto-42!",
        salt,
      ),
      salt: btoa(String.fromCharCode(...salt))
        .replaceAll("+", "-")
        .replaceAll("/", "_")
        .replace(/=+$/u, ""),
    },
  ]);
});

afterAll(() => {
  vi.stubEnv("NODE_ENV", originalNodeEnvironment);
});

describe("authentication proxy", () => {
  beforeEach(() => {
    vi.stubEnv("CHARTO_LOCAL_DEV_AUTH", "0");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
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

  it("requires a valid signed local session for protected routes", async () => {
    vi.stubEnv("CHARTO_LOCAL_DEV_AUTH", "1");
    vi.stubEnv("CHARTO_LOCAL_DEV_SESSION_SECRET", "x".repeat(48));
    vi.stubEnv("CHARTO_LOCAL_DEV_USERS_B64", encodedUsers);
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000");
    vi.stubEnv("NODE_ENV", "development");

    const unauthenticated = await updateSession(
      new NextRequest("http://localhost:3000/workspace", {
        headers: { host: "localhost:3000" },
      }),
    );
    const token = await createLocalDevelopmentSession(identity);
    const authenticated = await updateSession(
      new NextRequest("http://localhost:3000/workspace", {
        headers: {
          cookie: `${LOCAL_DEVELOPMENT_SESSION_COOKIE}=${token}`,
          host: "localhost:3000",
        },
      }),
    );
    const login = await updateSession(
      new NextRequest("http://localhost:3000/login", {
        headers: {
          cookie: `${LOCAL_DEVELOPMENT_SESSION_COOKIE}=${token}`,
          host: "localhost:3000",
        },
      }),
    );

    expect(unauthenticated.status).toBe(307);
    expect(unauthenticated.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Fworkspace",
    );
    expect(authenticated.status).toBe(200);
    expect(login.status).toBe(307);
    expect(login.headers.get("location")).toBe(
      "http://localhost:3000/workspace",
    );
  });

  it("rejects tampered cookies and non-loopback requests", async () => {
    vi.stubEnv("CHARTO_LOCAL_DEV_AUTH", "1");
    vi.stubEnv("CHARTO_LOCAL_DEV_SESSION_SECRET", "x".repeat(48));
    vi.stubEnv("CHARTO_LOCAL_DEV_USERS_B64", encodedUsers);
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000");
    vi.stubEnv("NODE_ENV", "development");

    const tampered = await updateSession(
      new NextRequest("http://localhost:3000/workspace", {
        headers: {
          cookie: `${LOCAL_DEVELOPMENT_SESSION_COOKIE}=not.a-session`,
          host: "localhost:3000",
        },
      }),
    );
    const remote = await updateSession(
      new NextRequest("http://192.168.1.20:3000/workspace", {
        headers: { host: "192.168.1.20:3000" },
      }),
    );

    expect(tampered.status).toBe(307);
    expect(tampered.headers.get("location")).toContain("/login");
    expect(remote.status).toBe(307);
    expect(remote.headers.get("location")).toContain(
      "/login?next=%2Fworkspace&reason=configuration",
    );
  });
});
