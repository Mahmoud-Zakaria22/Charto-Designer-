import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

import { isAuthConfigured } from "@/lib/auth/config";
import {
  isLocalDevelopmentAuthRequest,
  isLoopbackHostHeader,
} from "@/lib/auth/local-development";
import { getAuthRedirect, isProtectedPath } from "@/lib/auth/routes";

function copyAuthResponse(
  source: NextResponse,
  destination: NextResponse,
): NextResponse {
  source.cookies.getAll().forEach((cookie) => {
    destination.cookies.set(cookie);
  });

  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = source.headers.get(header);
    if (value) destination.headers.set(header, value);
  }

  return destination;
}

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (
    isLocalDevelopmentAuthRequest(request.url) &&
    isLoopbackHostHeader(request.headers.get("host"))
  ) {
    const redirectPath = getAuthRedirect(pathname, true);
    if (!redirectPath) return NextResponse.next({ request });

    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = redirectPath;
    redirectUrl.search = "";
    return NextResponse.redirect(redirectUrl);
  }

  if (!isAuthConfigured()) {
    if (!isProtectedPath(pathname)) return NextResponse.next();

    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("next", pathname);
    loginUrl.searchParams.set("reason", "configuration");
    return NextResponse.redirect(loginUrl);
  }

  let response = NextResponse.next({ request });
  const { publishableKey, url } = {
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    url: process.env.NEXT_PUBLIC_SUPABASE_URL!,
  };

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, options, value }) => {
          response.cookies.set(name, value, options);
        });
        Object.entries(headers).forEach(([name, value]) => {
          response.headers.set(name, value);
        });
      },
    },
  });

  const { data, error } = await supabase.auth.getClaims();
  const authenticated = Boolean(data?.claims?.sub) && !error;
  const redirectPath = getAuthRedirect(pathname, authenticated);

  if (!redirectPath) return response;

  const redirectUrl = request.nextUrl.clone();
  redirectUrl.pathname = redirectPath;
  redirectUrl.search = "";
  if (!authenticated) redirectUrl.searchParams.set("next", pathname);

  return copyAuthResponse(response, NextResponse.redirect(redirectUrl));
}
