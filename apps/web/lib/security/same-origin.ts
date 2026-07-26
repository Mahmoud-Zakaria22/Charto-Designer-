import type { NextRequest } from "next/server";

export function isSameOriginMutation(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") !== "cross-site";
  try {
    return new URL(origin).host === request.nextUrl.host;
  } catch {
    return false;
  }
}
