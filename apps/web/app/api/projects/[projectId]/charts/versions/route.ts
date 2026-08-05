import { NextResponse, type NextRequest } from "next/server";

import { manualChartVersionRequestSchema } from "@/features/manual-chart-editor/schemas";
import { persistManualChartVersion } from "@/features/manual-chart-editor/server/persist-chart-version";
import { projectIdSchema } from "@/features/workspace/schemas";
import { getOptionalIdentity } from "@/lib/auth/session";
import {
  invalidRequestResponse,
  isSameOriginMutation,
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
  const payload = manualChartVersionRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!projectId.success || !payload.success) return invalidRequestResponse();

  const saved = await persistManualChartVersion(
    identity,
    projectId.data,
    payload.data,
  );
  if (!saved) {
    return NextResponse.json(
      {
        code: "CHART_NOT_AVAILABLE",
        message: "This chart could not be saved in the selected project.",
      },
      { status: 404 },
    );
  }
  return NextResponse.json(saved, { status: payload.data.chartId ? 200 : 201 });
}
