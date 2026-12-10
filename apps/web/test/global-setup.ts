import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { migrate } from "drizzle-orm/libsql/migrator";
import { createDb, seed } from "@portfolio/db";

/** A fresh migrated and seeded SQLite file for the whole run, removed after. */
export default async function setup() {
  const dir = mkdtempSync(join(tmpdir(), "portfolio-contract-"));
  const url = pathToFileURL(join(dir, "contract.db")).href;
  const db = createDb({ url });
  // apps/web and packages/db resolve separate copies of drizzle-orm, hence the cast.
  await migrate(db as unknown as Parameters<typeof migrate>[0], {
    migrationsFolder: fileURLToPath(new URL("../../../packages/db/drizzle", import.meta.url)),
  });
  await seed(db);
  process.env.DATABASE_URL = url;
  return () => {
    try {
      rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
    } catch {
      // Windows can hold the SQLite file for a moment; the OS temp cleanup gets it.
    }
  };
}
