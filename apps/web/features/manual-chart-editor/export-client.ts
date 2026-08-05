import type {
  ManualChartExportRequest,
  ManualChartVersionRequest,
} from "./schemas";

interface SavedChartVersionResponse {
  chartId: string;
  chartVersionId: string;
  version: number;
}

export interface ManualChartExportResult extends SavedChartVersionResponse {
  blob: Blob;
  filename: string;
  warningCount: number;
}

async function responseError(response: Response): Promise<string> {
  const body: unknown = await response.json().catch(() => null);
  return body && typeof body === "object" && "message" in body
    ? String((body as { message: unknown }).message)
    : "The chart request could not be completed.";
}

export async function saveManualChartVersion(
  projectId: string,
  payload: ManualChartVersionRequest,
): Promise<SavedChartVersionResponse> {
  const response = await fetch(
    `/api/projects/${encodeURIComponent(projectId)}/charts/versions`,
    {
      body: JSON.stringify(payload),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    },
  );
  if (!response.ok) throw new Error(await responseError(response));
  return (await response.json()) as SavedChartVersionResponse;
}

export async function exportManualChart(
  projectId: string,
  payload: ManualChartExportRequest,
): Promise<ManualChartExportResult> {
  const response = await fetch(
    `/api/projects/${encodeURIComponent(projectId)}/charts/export`,
    {
      body: JSON.stringify(payload),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    },
  );
  if (!response.ok) throw new Error(await responseError(response));

  const disposition = response.headers.get("content-disposition") ?? "";
  const encodedFilename = /filename\*=UTF-8''([^;]+)/iu.exec(disposition)?.[1];
  const quotedFilename = /filename="([^"]+)"/iu.exec(disposition)?.[1];
  const filename = encodedFilename
    ? decodeURIComponent(encodedFilename)
    : (quotedFilename ?? `charto-chart.${payload.format}`);
  return {
    blob: await response.blob(),
    chartId: response.headers.get("x-charto-chart-id") ?? "",
    chartVersionId: response.headers.get("x-charto-chart-version-id") ?? "",
    filename,
    version: Number(response.headers.get("x-charto-chart-version") ?? 1),
    warningCount: Number(
      response.headers.get("x-charto-export-warning-count") ?? 0,
    ),
  };
}

export function downloadExportAsset(
  result: Pick<ManualChartExportResult, "blob" | "filename">,
): void {
  const url = URL.createObjectURL(result.blob);
  const link = document.createElement("a");
  link.download = result.filename;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}
