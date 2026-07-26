import { notFound } from "next/navigation";

import { PostgresBrandRepository } from "@/features/brand/repositories/postgres-brand-repository";
import { brandRouteSchema } from "@/features/brand/schemas";
import { getOptionalIdentity } from "@/lib/auth/session";
import { getDatabaseClient } from "@/lib/database/client";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ assetId: string; projectId: string }> },
) {
  const parsed = brandRouteSchema.safeParse(await context.params);
  if (!parsed.success) notFound();

  const identity = await getOptionalIdentity();
  if (!identity) notFound();

  const repository = new PostgresBrandRepository(getDatabaseClient());
  const logo = await repository.getLogo(
    identity,
    parsed.data.projectId,
    parsed.data.assetId,
  );
  if (!logo) notFound();

  const etag = `"${logo.sha256}"`;
  if (request.headers.get("if-none-match") === etag) {
    return new Response(null, { status: 304 });
  }

  const responseBytes = new Uint8Array(logo.bytes.byteLength);
  responseBytes.set(logo.bytes);

  return new Response(responseBytes.buffer, {
    headers: {
      "Cache-Control": "private, max-age=3600",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(logo.originalFilename)}`,
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      "Content-Type": logo.mimeType,
      ETag: etag,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
