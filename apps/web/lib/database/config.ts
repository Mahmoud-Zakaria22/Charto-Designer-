import "server-only";

export class DatabaseConfigurationError extends Error {
  constructor() {
    super("Workspace persistence is not configured.");
    this.name = "DatabaseConfigurationError";
  }
}

export function getDatabaseUrl(): string {
  const configured = process.env.DATABASE_URL?.trim();
  const localDefault =
    "postgresql://charto:charto_local_only@localhost:5432/charto";
  const raw =
    configured ?? (process.env.NODE_ENV === "production" ? "" : localDefault);

  if (!raw) throw new DatabaseConfigurationError();

  return raw.replace(/^postgresql\+psycopg:\/\//, "postgresql://");
}
