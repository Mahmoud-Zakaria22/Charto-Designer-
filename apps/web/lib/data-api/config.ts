import "server-only";

export class DataApiConfigurationError extends Error {
  constructor() {
    super("Data intake is not configured.");
    this.name = "DataApiConfigurationError";
  }
}

export interface DataApiConfiguration {
  baseUrl: string;
  internalSecret: string;
}

export function getDataApiConfiguration(): DataApiConfiguration {
  const baseUrl =
    process.env.PYTHON_API_URL?.trim() ||
    (process.env.NODE_ENV === "production" ? "" : "http://localhost:8000");
  const internalSecret =
    process.env.DATA_API_INTERNAL_SECRET?.trim() ||
    (process.env.NODE_ENV === "production" ? "" : "charto_local_data_api_only");

  if (!baseUrl || !internalSecret) throw new DataApiConfigurationError();

  return {
    baseUrl: baseUrl.replace(/\/+$/, ""),
    internalSecret,
  };
}
