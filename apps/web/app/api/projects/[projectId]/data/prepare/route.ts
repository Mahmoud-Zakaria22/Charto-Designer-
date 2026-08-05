import { NextResponse, type NextRequest } from "next/server";

import {
  cleaningRunResponseSchema,
  datasetResponseSchema,
  prepareDatasetRequestSchema,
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
  const payload = prepareDatasetRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!projectId.success || !payload.success) return invalidRequestResponse();

  try {
    const dataset = datasetResponseSchema.parse(
      await requestDataApi(
        `/v1/uploads/${payload.data.uploadId}/datasets`,
        identity,
        {
          body: JSON.stringify({
            headerRow: payload.data.headerRow,
            mapping: payload.data.mapping,
            sourceRange: payload.data.sourceRange,
            sourceSheet: payload.data.sourceSheet,
          }),
          headers: { "Content-Type": "application/json" },
          method: "POST",
        },
      ),
    );
    const run = cleaningRunResponseSchema.parse(
      await requestDataApi(
        `/v1/datasets/${dataset.datasetId}/cleaning-runs`,
        identity,
        { method: "POST" },
      ),
    );
    // Only auto-approve findings that are actionable, non-destructive, and a
    // straightforward numeric-text conversion (e.g. "12,500" -> 12500).
    // Everything else — including any destructive finding — stays rejected,
    // so the original source value is preserved. Without this, a column
    // like "Sales ($)" is silently left as text and no chart recommendation
    // can ever use it as a numeric measure.
    const approvedFindingIds = run.findings
      .filter(
        (finding) =>
          finding.actionable &&
          !finding.destructive &&
          finding.suggestedAction === "convert_number",
      )
      .map((finding) => finding.id);
    const approved = new Set(approvedFindingIds);
    const version = (await requestDataApi(
      `/v1/cleaning-runs/${run.cleaningRunId}/approve`,
      identity,
      {
        body: JSON.stringify({
          approveAll: false,
          approvedFindingIds,
          confirmDestructive: false,
          rejectedFindingIds: run.findings
            .filter((finding) => !approved.has(finding.id))
            .map((finding) => finding.id),
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      },
    )) as {
      datasetVersionId?: unknown;
      rowCount?: unknown;
    };

    if (
      typeof version.datasetVersionId !== "string" ||
      typeof version.rowCount !== "number"
    ) {
      throw new Error("The data service returned an invalid dataset version.");
    }
    return NextResponse.json(
      {
        datasetVersionId: version.datasetVersionId,
        findingCount: run.findings.length,
        keptSourceValueCount: run.findings.length - approvedFindingIds.length,
        rowCount: version.rowCount,
      },
      { status: 201 },
    );
  } catch (error) {
    return dataApiFailureResponse(error);
  }
}
