import { NextResponse, type NextRequest } from "next/server";

import { AuthConfigurationError } from "@/lib/auth/config";
import { safeNextPath } from "@/lib/auth/routes";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = safeNextPath(
    request.nextUrl.searchParams.get("next"),
    "/workspace",
  );

  if (!code) {
    return NextResponse.redirect(
      new URL("/login?error=missing-auth-code", request.url),
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      return NextResponse.redirect(
        new URL("/login?error=expired-auth-code", request.url),
      );
    }
  } catch (error) {
    const reason =
      error instanceof AuthConfigurationError
        ? "configuration"
        : "auth-callback";
    return NextResponse.redirect(
      new URL(`/login?error=${reason}`, request.url),
    );
  }

  const response = NextResponse.redirect(new URL(next, request.url));
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
