import { NextResponse, type NextRequest } from "next/server";

import {
  pythonUploadGrantSchema,
  uploadGrantRequestSchema,
} from "@/features/data-intake/schemas";
import { projectIdSchema } from "@/features/workspace/schemas";
import { getOptionalIdentity } from "@/lib/auth/session";
import {
  dataApiFailureResponse,
  invalidRequestResponse,
  isSameOriginMutation,
  requestDataApi,
  unauthorizedResponse,
} from "@/lib/data-api/http";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  if (!isSameOriginMutation(request)) {
    return invalidRequestResponse("The request origin is not allowed.");
  }
  const identity = await getOptionalIdentity();
  if (!identity) return unauthorizedResponse();

  const projectId = projectIdSchema.safeParse((await context.params).projectId);
  const payload = uploadGrantRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!projectId.success || !payload.success) return invalidRequestResponse();

  try {
    const grant = pythonUploadGrantSchema.parse(
      await requestDataApi(`/v1/projects/${projectId.data}/uploads`, identity, {
        body: JSON.stringify(payload.data),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      }),
    );
    const signedUrl = new URL(grant.uploadUrl, "http://data-api.internal");
    const token = signedUrl.searchParams.get("token");
    if (
      !token ||
      signedUrl.pathname !== `/v1/uploads/${grant.uploadId}/content`
    ) {
      return dataApiFailureResponse(new Error("Invalid signed upload URL."));
    }

    return NextResponse.json(
      {
        ...grant,
        uploadUrl: `/api/data/uploads/${grant.uploadId}/content?token=${encodeURIComponent(token)}`,
      },
      { status: 201 },
    );
  } catch (error) {
    return dataApiFailureResponse(error);
  }
}
