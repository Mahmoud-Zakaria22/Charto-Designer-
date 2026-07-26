import "server-only";

import postgres, { type Sql } from "postgres";

import { getDatabaseUrl } from "@/lib/database/config";

declare global {
  var chartoWorkspaceSql: Sql | undefined;
}

export function createDatabaseClient(url = getDatabaseUrl()): Sql {
  return postgres(url, {
    connect_timeout: 5,
    idle_timeout: 20,
    max: 5,
    prepare: false,
  });
}

export function getDatabaseClient(): Sql {
  globalThis.chartoWorkspaceSql ??= createDatabaseClient();
  return globalThis.chartoWorkspaceSql;
}
