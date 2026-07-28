import "server-only";

import { cookies } from "next/headers";
import { cache } from "react";

import { AuthConfigurationError } from "@/lib/auth/config";
import {
  LOCAL_DEVELOPMENT_SESSION_COOKIE,
  verifyLocalDevelopmentSession,
} from "@/lib/auth/local-development";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface AuthIdentity {
  email: string | null;
  userId: string;
}

export const getOptionalIdentity = cache(
  async (): Promise<AuthIdentity | null> => {
    const cookieStore = await cookies();
    const localIdentity = await verifyLocalDevelopmentSession(
      cookieStore.get(LOCAL_DEVELOPMENT_SESSION_COOKIE)?.value,
    );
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
