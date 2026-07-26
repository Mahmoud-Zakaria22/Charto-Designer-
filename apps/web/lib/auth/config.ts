import "server-only";

import { webEnvironment } from "@/src/environment";

export class AuthConfigurationError extends Error {
  constructor() {
    super("Managed authentication is not configured.");
    this.name = "AuthConfigurationError";
  }
}

export interface AuthConfiguration {
  publishableKey: string;
  url: string;
}

export function isAuthConfigured(): boolean {
  return Boolean(
    webEnvironment.NEXT_PUBLIC_SUPABASE_URL &&
    webEnvironment.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}

export function getAuthConfiguration(): AuthConfiguration {
  const url = webEnvironment.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = webEnvironment.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    throw new AuthConfigurationError();
  }

  return { publishableKey, url };
}
