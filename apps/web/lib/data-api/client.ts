import "server-only";

import type { AuthIdentity } from "@/lib/auth/session";
import { getDataApiConfiguration } from "@/lib/data-api/config";

export class DataApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "DataApiRequestError";
  }
}

export async function requestDataApi(
  path: string,
  identity: AuthIdentity | null,
  init: RequestInit,
): Promise<unknown> {
  const configuration = getDataApiConfiguration();
  const headers = new Headers(init.headers);
  if (identity) {
    headers.set("X-Charto-Internal-Secret", configuration.internalSecret);
    headers.set("X-Charto-User-Id", identity.userId);
  }

  const response = await fetch(`${configuration.baseUrl}${path}`, {
    ...init,
    cache: "no-store",
    headers,
  });
  const body: unknown = await response.json().catch(() => null);
  if (response.ok) return body;

  const detail =
    body && typeof body === "object" && "detail" in body
      ? (body as { detail?: unknown }).detail
      : null;
  const code =
    detail && typeof detail === "object" && "code" in detail
      ? String((detail as { code: unknown }).code)
      : "DATA_API_REQUEST_FAILED";
  const message =
    detail && typeof detail === "object" && "message" in detail
      ? String((detail as { message: unknown }).message)
      : "The data service could not complete the request.";
  throw new DataApiRequestError(response.status, code, message);
}

export async function storeSignedOriginal(
  path: string,
  content: ArrayBuffer,
): Promise<unknown> {
  return requestDataApi(path, null, {
    body: content,
    headers: { "Content-Type": "application/octet-stream" },
    method: "PUT",
  });
}
