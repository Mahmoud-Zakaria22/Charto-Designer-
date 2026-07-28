import { describe, expect, it } from "vitest";

import {
  getLocalDevelopmentIdentity,
  isLocalDevelopmentAuthEnabled,
  isLocalDevelopmentAuthRequest,
  isLoopbackHostHeader,
  isLoopbackHostname,
  LOCAL_DEVELOPMENT_IDENTITY,
} from "./local-development";

const localDevelopment = {
  CHARTO_LOCAL_DEV_AUTH: "1",
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  NODE_ENV: "development",
};

describe("local development authentication", () => {
  it("provides the fixed local identity only for explicit loopback development", () => {
    expect(isLocalDevelopmentAuthEnabled(localDevelopment)).toBe(true);
    expect(getLocalDevelopmentIdentity(localDevelopment)).toEqual(
      LOCAL_DEVELOPMENT_IDENTITY,
    );
    expect(
      isLocalDevelopmentAuthRequest(
        "http://localhost:3000/workspace",
        localDevelopment,
      ),
    ).toBe(true);
  });

  it("fails closed in production even when the flag is present", () => {
    const production = { ...localDevelopment, NODE_ENV: "production" };

    expect(isLocalDevelopmentAuthEnabled(production)).toBe(false);
    expect(getLocalDevelopmentIdentity(production)).toBeNull();
    expect(
      isLocalDevelopmentAuthRequest(
        "http://localhost:3000/workspace",
        production,
      ),
    ).toBe(false);
  });

  it("fails closed for non-loopback configuration and requests", () => {
    expect(
      isLocalDevelopmentAuthEnabled({
        ...localDevelopment,
        NEXT_PUBLIC_APP_URL: "https://demo.example.com",
      }),
    ).toBe(false);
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

  it("requires the exact explicit enable value", () => {
    expect(
      isLocalDevelopmentAuthEnabled({
        ...localDevelopment,
        CHARTO_LOCAL_DEV_AUTH: "true",
      }),
    ).toBe(false);
    expect(
      isLocalDevelopmentAuthEnabled({
        ...localDevelopment,
        CHARTO_LOCAL_DEV_AUTH: "0",
      }),
    ).toBe(false);
  });
});
