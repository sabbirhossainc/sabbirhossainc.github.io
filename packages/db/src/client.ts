import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

export interface DbEnv {
  /** `file:local.db` locally, `libsql://…` on Turso. */
  url: string;
  authToken?: string | undefined;
}

export function createDb(env: DbEnv) {
  const client = createClient(
    env.authToken ? { url: env.url, authToken: env.authToken } : { url: env.url },
  );
  // Local files only: wait for a lock instead of failing at once when two
  // requests write together, and let readers run beside a writer.
  if (env.url.startsWith("file:"))
    void client
      .executeMultiple("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;")
      .catch(() => {});
  return drizzle(client, { schema });
}

export type Db = ReturnType<typeof createDb>;

export function dbEnvFromProcess(): DbEnv {
  return {
    url: process.env.DATABASE_URL ?? "file:local.db",
    authToken: process.env.DATABASE_AUTH_TOKEN,
  };
}
