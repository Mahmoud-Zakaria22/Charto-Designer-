import { NextResponse, type NextRequest } from "next/server";

import { projectIdSchema } from "@/features/workspace/schemas";
import { getOptionalIdentity } from "@/lib/auth/session";
import { DataApiRequestError, requestDataApi } from "@/lib/data-api/client";
import { isSameOriginMutation } from "@/lib/security/same-origin";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  const identity = await getOptionalIdentity();
  if (!identity)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const projectId = projectIdSchema.safeParse((await context.params).projectId);
  if (!projectId.success)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  return forward(`/v1/projects/${projectId.data}/workspace-state`, identity, {
    method: "GET",
  });
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  if (!isSameOriginMutation(request))
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const identity = await getOptionalIdentity();
  if (!identity)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const projectId = projectIdSchema.safeParse((await context.params).projectId);
  if (!projectId.success)
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await request.text();
  if (body.length > 1_000_000)
    return NextResponse.json({ error: "State too large" }, { status: 413 });
  return forward(`/v1/projects/${projectId.data}/workspace-state`, identity, {
    body,
    headers: { "Content-Type": "application/json" },
    method: "PUT",
  });
}

async function forward(
  path: string,
  identity: NonNullable<Awaited<ReturnType<typeof getOptionalIdentity>>>,
  init: RequestInit,
) {
  try {
    return NextResponse.json(await requestDataApi(path, identity, init));
  } catch (error) {
    if (error instanceof DataApiRequestError)
      return NextResponse.json(
        { code: error.code, error: error.message },
        { status: error.status },
      );
    return NextResponse.json(
      { error: "Workspace service unavailable" },
      { status: 503 },
    );
  }
}
