import { NextResponse, type NextRequest } from "next/server";

import { uploadIdSchema } from "@/features/data-intake/schemas";
import { storeSignedOriginal } from "@/lib/data-api/client";
import {
  dataApiFailureResponse,
  invalidRequestResponse,
} from "@/lib/data-api/http";

const MAX_UPLOAD_BYTES = 20_971_520;

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ uploadId: string }> },
) {
  const uploadId = uploadIdSchema.safeParse((await context.params).uploadId);
  const token = request.nextUrl.searchParams.get("token");
  if (
    !uploadId.success ||
    !token ||
    token.length < 20 ||
    token.length > 2_048
  ) {
    return invalidRequestResponse("The signed upload grant is invalid.");
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (
    !Number.isFinite(contentLength) ||
    contentLength < 0 ||
    contentLength > MAX_UPLOAD_BYTES
  ) {
    return NextResponse.json(
      {
        code: "FILE_SIZE_OUT_OF_RANGE",
        message: "Files must be 20 MB or smaller.",
      },
      { status: 413 },
    );
  }

  try {
    const content = await request.arrayBuffer();
    if (content.byteLength > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        {
          code: "FILE_SIZE_OUT_OF_RANGE",
          message: "Files must be 20 MB or smaller.",
        },
        { status: 413 },
      );
    }
    const stored = await storeSignedOriginal(
      `/v1/uploads/${uploadId.data}/content?token=${encodeURIComponent(token)}`,
      content,
    );
    return NextResponse.json(stored);
  } catch (error) {
    return dataApiFailureResponse(error);
  }
}
