import {
  dataApiErrorSchema,
  preparedDatasetVersionSchema,
  type prepareDatasetRequestSchema,
} from "@/features/data-intake/schemas";
import type { z } from "zod";

export type PrepareDatasetRequest = z.infer<typeof prepareDatasetRequestSchema>;
export type PreparedDatasetVersion = z.infer<
  typeof preparedDatasetVersionSchema
>;

export async function prepareDatasetVersion(
  projectId: string,
  input: PrepareDatasetRequest,
): Promise<PreparedDatasetVersion> {
  const response = await fetch(`/api/projects/${projectId}/data/prepare`, {
    body: JSON.stringify(input),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const failure = dataApiErrorSchema.safeParse(body);
    throw new Error(
      failure.success
        ? failure.data.message
        : "The reviewed dataset could not be prepared.",
    );
  }
  return preparedDatasetVersionSchema.parse(body);
}
