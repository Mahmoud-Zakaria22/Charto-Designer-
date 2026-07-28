export const LOCAL_DEVELOPMENT_IDENTITY = Object.freeze({
  email: "local-admin@charto.local",
  userId: "00000000-0000-4000-8000-00000000a001",
});

interface LocalDevelopmentEnvironment {
  CHARTO_LOCAL_DEV_AUTH?: string;
  NEXT_PUBLIC_APP_URL?: string;
  NODE_ENV?: string;
}

const loopbackHosts = new Set(["127.0.0.1", "::1", "[::1]", "localhost"]);

function currentEnvironment(): LocalDevelopmentEnvironment {
  return {
    CHARTO_LOCAL_DEV_AUTH: process.env.CHARTO_LOCAL_DEV_AUTH,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NODE_ENV: process.env.NODE_ENV,
  };
}

export function isLoopbackHostname(hostname: string): boolean {
  return loopbackHosts.has(hostname.trim().toLowerCase());
}

export function isLoopbackHostHeader(hostHeader: string | null): boolean {
  if (!hostHeader) return false;

  try {
    return isLoopbackHostname(new URL(`http://${hostHeader}`).hostname);
  } catch {
    return false;
  }
}

export function isLocalDevelopmentAuthEnabled(
  environment: LocalDevelopmentEnvironment = currentEnvironment(),
): boolean {
  if (environment.CHARTO_LOCAL_DEV_AUTH !== "1") return false;
  if (environment.NODE_ENV !== "development") return false;

  try {
    const appUrl = new URL(
      environment.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    );
    return isLoopbackHostname(appUrl.hostname);
  } catch {
    return false;
  }
}

export function getLocalDevelopmentIdentity(
  environment: LocalDevelopmentEnvironment = currentEnvironment(),
) {
  return isLocalDevelopmentAuthEnabled(environment)
    ? LOCAL_DEVELOPMENT_IDENTITY
    : null;
}

export function isLocalDevelopmentAuthRequest(
  requestUrl: string,
  environment: LocalDevelopmentEnvironment = currentEnvironment(),
): boolean {
  if (!isLocalDevelopmentAuthEnabled(environment)) return false;

  try {
    return isLoopbackHostname(new URL(requestUrl).hostname);
  } catch {
    return false;
  }
}
