import { NextResponse, type NextRequest } from "next/server";

import {
  exportJobResponseSchema,
  manualChartExportRequestSchema,
} from "@/features/manual-chart-editor/schemas";
import { persistManualChartVersion } from "@/features/manual-chart-editor/server/persist-chart-version";
import { projectIdSchema } from "@/features/workspace/schemas";
import { getOptionalIdentity } from "@/lib/auth/session";
import { downloadDataApiAsset } from "@/lib/data-api/client";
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
  const payload = manualChartExportRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!projectId.success || !payload.success) return invalidRequestResponse();

  try {
    const saved = await persistManualChartVersion(
      identity,
      projectId.data,
      payload.data,
    );
    if (!saved) {
      return NextResponse.json(
        {
          code: "CHART_NOT_AVAILABLE",
          message:
            "This chart could not be exported from the selected project.",
        },
        { status: 404 },
      );
    }

    const created = exportJobResponseSchema.parse(
      await requestDataApi("/v1/exports", identity, {
        body: JSON.stringify({
          format: payload.data.format,
          options: {
            background:
              payload.data.editorState.presentation &&
              typeof payload.data.editorState.presentation === "object" &&
              !Array.isArray(payload.data.editorState.presentation) &&
              typeof payload.data.editorState.presentation.background ===
                "string"
                ? payload.data.editorState.presentation.background
                : "#FFFFFF",
            filename: payload.data.name,
            height: 900,
            transparentBackground:
              payload.data.format === "png" &&
              payload.data.transparentBackground,
            width: 1600,
          },
          projectId: projectId.data,
          sourceId: saved.chartVersionId,
          sourceKind: "chart",
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      }),
    );
    const completed = exportJobResponseSchema.parse(
      await requestDataApi(`/v1/exports/${created.id}/process`, identity, {
        method: "POST",
      }),
    );
    if (completed.status !== "completed") {
      return NextResponse.json(
        {
          code: "EXPORT_RENDER_FAILED",
          message:
            completed.errorMessage ??
            "The export engine could not render this chart.",
        },
        { status: 502 },
      );
    }

    const asset = await downloadDataApiAsset(
      `/v1/exports/${completed.id}/download`,
      identity,
    );
    return new NextResponse(asset.content, {
      headers: {
        "Content-Disposition":
          asset.contentDisposition ??
          `attachment; filename="${completed.filename ?? `${payload.data.name}.${payload.data.format}`}"`,
        "Content-Type": asset.contentType,
        ...(asset.etag ? { ETag: asset.etag } : {}),
        "X-Charto-Chart-Id": saved.chartId,
        "X-Charto-Chart-Version": String(saved.version),
        "X-Charto-Chart-Version-Id": saved.chartVersionId,
        "X-Charto-Export-Warning-Count": String(completed.warnings.length),
      },
      status: 200,
    });
  } catch (error) {
    return dataApiFailureResponse(error);
  }
}
