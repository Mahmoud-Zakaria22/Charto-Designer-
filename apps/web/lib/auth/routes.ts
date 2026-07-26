const protectedPrefixes = ["/workspace", "/projects"] as const;
const publicAuthPrefixes = [
  "/login",
  "/forgot-password",
  "/reset-password",
] as const;

export function isProtectedPath(pathname: string): boolean {
  return protectedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function isPublicAuthPath(pathname: string): boolean {
  return publicAuthPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function safeNextPath(
  value: string | null | undefined,
  fallback = "/workspace",
): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }

  return value;
}

export function getAuthRedirect(
  pathname: string,
  authenticated: boolean,
): string | null {
  if (!authenticated && isProtectedPath(pathname)) {
    return `/login?next=${encodeURIComponent(pathname)}`;
  }

  if (authenticated && isPublicAuthPath(pathname)) {
    return "/workspace";
  }

  return null;
}
