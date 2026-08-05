import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import { DataApiRequestError, requestDataApi } from "@/lib/data-api/client";
import { DataApiConfigurationError } from "@/lib/data-api/config";
import { isLoopbackHostname } from "@/lib/auth/local-development";

function isEquivalentDevelopmentLoopback(
  candidate: URL,
  expectedOrigins: Set<string>,
  request: NextRequest,
): boolean {
  if (
    process.env.NODE_ENV !== "development" ||
    !isLoopbackHostname(request.nextUrl.hostname) ||
    !isLoopbackHostname(candidate.hostname)
  ) {
    return false;
  }

  return Array.from(expectedOrigins).some((expectedOrigin) => {
    const expected = new URL(expectedOrigin);
    return (
      isLoopbackHostname(expected.hostname) &&
      candidate.protocol === expected.protocol &&
      candidate.port === expected.port
    );
  });
}

export function isSameOriginMutation(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  const configuredOrigin = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const allowed = new Set([request.nextUrl.origin]);
  if (configuredOrigin) {
    try {
      allowed.add(new URL(configuredOrigin).origin);
    } catch {
      return false;
    }
  }

  try {
    const candidate = new URL(origin);
    return (
      allowed.has(candidate.origin) ||
      isEquivalentDevelopmentLoopback(candidate, allowed, request)
    );
  } catch {
    return false;
  }
}

export function unauthorizedResponse(): NextResponse {
  return NextResponse.json(
    {
      code: "AUTH_REQUIRED",
      message: "Sign in to continue with Data Setup.",
    },
    { status: 401 },
  );
}

export function invalidRequestResponse(
  message = "The data request is invalid.",
): NextResponse {
  return NextResponse.json(
    { code: "INVALID_DATA_REQUEST", message },
    { status: 400 },
  );
}

export function dataApiFailureResponse(error: unknown): NextResponse {
  if (error instanceof DataApiRequestError) {
    const status =
      error.status >= 400 && error.status <= 599 ? error.status : 502;
    return NextResponse.json(
      { code: error.code, message: error.message },
      { status },
    );
  }
  if (error instanceof DataApiConfigurationError) {
    return NextResponse.json(
      {
        code: "DATA_API_UNAVAILABLE",
        message: "Data intake is not configured.",
      },
      { status: 503 },
    );
  }
  return NextResponse.json(
    {
      code: "DATA_API_UNAVAILABLE",
      message: "The data service is temporarily unavailable.",
    },
    { status: 502 },
  );
}

export { requestDataApi };
