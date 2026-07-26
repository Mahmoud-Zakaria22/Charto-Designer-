"use client";

import {
  dataApiErrorSchema,
  uploadGrantSchema,
  workbookInspectionSchema,
} from "@/features/data-intake/schemas";
import type {
  UploadStage,
  WorkbookInspection,
} from "@/features/data-intake/types";

const MAX_UPLOAD_BYTES = 20_971_520;

export class DataIntakeClientError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DataIntakeClientError";
  }
}

export async function inspectBrowserFile(
  projectId: string,
  file: File,
  onStage: (stage: UploadStage) => void,
): Promise<WorkbookInspection> {
  if (file.size <= 0) {
    throw new DataIntakeClientError("Choose a file that contains data.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new DataIntakeClientError("Files must be 20 MB or smaller.");
  }

  onStage("hashing");
  const bytes = await file.arrayBuffer();
  const sha256 = await digestSha256(bytes);

  onStage("grant");
  const grantResponse = await fetch(
    `/api/projects/${encodeURIComponent(projectId)}/data/uploads`,
    {
      body: JSON.stringify({
        filename: file.name,
        mimeType: resolveMimeType(file),
        sha256,
        sizeBytes: file.size,
      }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    },
  );
  const grant = uploadGrantSchema.parse(
    await readResponse(
      grantResponse,
      "The secure upload could not be started.",
    ),
  );

  onStage("uploading");
  const uploadResponse = await fetch(grant.uploadUrl, {
    body: bytes,
    headers: { "Content-Type": "application/octet-stream" },
    method: grant.requiredMethod,
  });
  await readResponse(uploadResponse, "The original file could not be stored.");

  onStage("inspecting");
  const inspectionResponse = await fetch(
    `/api/data/uploads/${grant.uploadId}/inspect`,
    { method: "POST" },
  );
  return workbookInspectionSchema.parse(
    await readResponse(
      inspectionResponse,
      "The workbook could not be inspected.",
    ),
  );
}

async function digestSha256(bytes: ArrayBuffer): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new DataIntakeClientError(
      "Secure file hashing is unavailable in this browser.",
    );
  }
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function resolveMimeType(file: File): string {
  if (file.type) return file.type;
  const extension = file.name.toLowerCase().split(".").pop();
  if (extension === "xlsx") {
    return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  }
  if (extension === "xls") return "application/vnd.ms-excel";
  return "text/csv";
}

async function readResponse(
  response: Response,
  fallback: string,
): Promise<unknown> {
  const body: unknown = await response.json().catch(() => null);
  if (response.ok) return body;
  const parsed = dataApiErrorSchema.safeParse(body);
  throw new DataIntakeClientError(
    parsed.success ? parsed.data.message : fallback,
  );
}
