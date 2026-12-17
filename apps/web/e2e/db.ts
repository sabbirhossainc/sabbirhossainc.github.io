import path from "node:path";

// Loaded at runtime: Playwright's TypeScript loader can't resolve node:sqlite imports.
const { DatabaseSync } = process.getBuiltinModule("node:sqlite") as typeof import("node:sqlite");
const DB_FILE = path.resolve(__dirname, "../../../packages/db/local.db");
type Db = InstanceType<typeof DatabaseSync>;

/** A short-lived connection, so the app server is never kept waiting on a lock. */
export function withDb<T>(fn: (db: Db) => T): T {
  const db = new DatabaseSync(DB_FILE);
  try {
    db.exec("PRAGMA busy_timeout = 5000");
    return fn(db);
  } finally {
    db.close();
  }
}
