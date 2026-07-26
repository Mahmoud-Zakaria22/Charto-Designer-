import { afterEach, describe, expect, it, vi } from "vitest";

import { DatabaseConfigurationError, getDatabaseUrl } from "./config";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("workspace database configuration", () => {
  it("normalizes the Python psycopg URL for the Node client", () => {
    vi.stubEnv(
      "DATABASE_URL",
      "postgresql+psycopg://user:password@localhost:5432/charto",
    );

    expect(getDatabaseUrl()).toBe(
      "postgresql://user:password@localhost:5432/charto",
    );
  });

  it("fails closed in production when no database is configured", () => {
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("NODE_ENV", "production");

    expect(() => getDatabaseUrl()).toThrow(DatabaseConfigurationError);
  });
});
