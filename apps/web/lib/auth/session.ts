import "server-only";

import { cache } from "react";

import { AuthConfigurationError } from "@/lib/auth/config";
import { getLocalDevelopmentIdentity } from "@/lib/auth/local-development";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface AuthIdentity {
  email: string | null;
  userId: string;
}

export const getOptionalIdentity = cache(
  async (): Promise<AuthIdentity | null> => {
    const localIdentity = getLocalDevelopmentIdentity();
    if (localIdentity) return localIdentity;

    try {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.getClaims();
      const claims = data?.claims;

      if (error || !claims?.sub) return null;

      return {
        email: typeof claims.email === "string" ? claims.email : null,
        userId: claims.sub,
      };
    } catch (error) {
      if (error instanceof AuthConfigurationError) return null;
      throw error;
    }
  },
);
