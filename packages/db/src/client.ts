import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

export interface DbEnv {
  /** `file:local.db` locally, `libsql://…` on Turso. */
  url: string;
  authToken?: string | undefined;
}

export function createDb(env: DbEnv) {
  const local = env.url.startsWith("file:");
  const client = createClient({
    url: env.url,
    ...(env.authToken ? { authToken: env.authToken } : {}),
    // Local files only: every pooled connection (transactions get their own)
    // waits up to 5 s for a lock instead of failing at once with SQLITE_BUSY.
    ...(local ? { timeout: 5000 } : {}),
  });
  // WAL is a property of the file, so setting it once lets readers run beside a writer.
  if (local) void client.execute("PRAGMA journal_mode = WAL").catch(() => {});
  return drizzle(client, { schema });
}

export type Db = ReturnType<typeof createDb>;

export function dbEnvFromProcess(): DbEnv {
  return {
    url: process.env.DATABASE_URL ?? "file:local.db",
    authToken: process.env.DATABASE_AUTH_TOKEN,
  };
}
