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

function createDataApiHeaders(
  identity: AuthIdentity | null,
  initial?: HeadersInit,
): Headers {
  const configuration = getDataApiConfiguration();
  const headers = new Headers(initial);
  if (identity) {
    headers.set("X-Charto-Internal-Secret", configuration.internalSecret);
    headers.set("X-Charto-User-Id", identity.userId);
  }
  return headers;
}

async function dataApiError(response: Response): Promise<DataApiRequestError> {
  const body: unknown = await response.json().catch(() => null);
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
  return new DataApiRequestError(response.status, code, message);
}

export async function requestDataApi(
  path: string,
  identity: AuthIdentity | null,
  init: RequestInit,
): Promise<unknown> {
  const configuration = getDataApiConfiguration();
  const response = await fetch(`${configuration.baseUrl}${path}`, {
    ...init,
    cache: "no-store",
    headers: createDataApiHeaders(identity, init.headers),
  });
  const body: unknown = await response.json().catch(() => null);
  if (response.ok) return body;

  const detail =
    body && typeof body === "object" && "detail" in body
      ? (body as { detail?: unknown }).detail
      : null;
  throw new DataApiRequestError(
    response.status,
    detail && typeof detail === "object" && "code" in detail
      ? String((detail as { code: unknown }).code)
      : "DATA_API_REQUEST_FAILED",
    detail && typeof detail === "object" && "message" in detail
      ? String((detail as { message: unknown }).message)
      : "The data service could not complete the request.",
  );
}

export interface DataApiAsset {
  content: Uint8Array<ArrayBuffer>;
  contentDisposition: string | null;
  contentType: string;
  etag: string | null;
}

export async function downloadDataApiAsset(
  path: string,
  identity: AuthIdentity,
): Promise<DataApiAsset> {
  const configuration = getDataApiConfiguration();
  const response = await fetch(`${configuration.baseUrl}${path}`, {
    cache: "no-store",
    headers: createDataApiHeaders(identity),
    method: "GET",
  });
  if (!response.ok) throw await dataApiError(response);
  return {
    content: new Uint8Array(await response.arrayBuffer()),
    contentDisposition: response.headers.get("content-disposition"),
    contentType:
      response.headers.get("content-type") ?? "application/octet-stream",
    etag: response.headers.get("etag"),
  };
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
