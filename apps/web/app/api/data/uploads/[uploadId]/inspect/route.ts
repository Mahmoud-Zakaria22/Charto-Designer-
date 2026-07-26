import { NextResponse, type NextRequest } from "next/server";

import {
  uploadIdSchema,
  workbookInspectionSchema,
} from "@/features/data-intake/schemas";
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
  context: { params: Promise<{ uploadId: string }> },
) {
  if (!isSameOriginMutation(request)) {
    return invalidRequestResponse("The request origin is not allowed.");
  }
  const identity = await getOptionalIdentity();
  if (!identity) return unauthorizedResponse();

  const uploadId = uploadIdSchema.safeParse((await context.params).uploadId);
  if (!uploadId.success) return invalidRequestResponse();

  try {
    const inspection = workbookInspectionSchema.parse(
      await requestDataApi(`/v1/uploads/${uploadId.data}/inspect`, identity, {
        method: "POST",
      }),
    );
    return NextResponse.json(inspection);
  } catch (error) {
    return dataApiFailureResponse(error);
  }
}
