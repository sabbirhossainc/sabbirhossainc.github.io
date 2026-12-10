import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createClient } from "@libsql/client";

/**
 * Restore drill: loads a SQL dump (as written by `pnpm db:dump`) into a fresh
 * SQLite file and proves it is usable, without touching any real database.
 *
 *   pnpm --filter @portfolio/db db:restore-drill ./dump.sql
 *
 * Checks: the dump applies cleanly, integrity_check and foreign_key_check pass,
 * the tables a site can't live without hold rows. With DATABASE_URL (and
 * DATABASE_AUTH_TOKEN) set, it also compares every table's row count with that
 * source database; differences are expected only if the source took writes
 * after the dump was made.
 */
const MUST_HAVE = ["profile", "project", "section", "feature_flag", "setting"];

const file = process.argv[2];
if (!file) {
  console.error("Usage: db:restore-drill <dump.sql>   (decrypt and gunzip a backup first)");
  process.exit(2);
}

const dir = mkdtempSync(path.join(tmpdir(), "restore-drill-"));
const restored = createClient({ url: `file:${path.join(dir, "restored.db")}` });
let failed = false;
const fail = (msg: string) => {
  failed = true;
  console.error(`FAIL  ${msg}`);
};

try {
  await restored.executeMultiple(readFileSync(file, "utf8"));
  console.log(`OK    dump applied (${file})`);

  const integrity = await restored.execute("PRAGMA integrity_check");
  if (integrity.rows[0]?.[0] === "ok") console.log("OK    integrity_check");
  else fail(`integrity_check: ${JSON.stringify(integrity.rows)}`);

  const fk = await restored.execute("PRAGMA foreign_key_check");
  if (fk.rows.length === 0) console.log("OK    foreign_key_check");
  else fail(`${fk.rows.length} foreign-key violations, first: ${JSON.stringify(fk.rows[0])}`);

  const tables = (
    await restored.execute(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    )
  ).rows.map((r) => String(r[0]));
  const counts = new Map<string, number>();
  for (const t of tables) {
    const n = Number((await restored.execute(`SELECT count(*) FROM "${t}"`)).rows[0]?.[0]);
    counts.set(t, n);
  }
  console.log(
    `OK    ${tables.length} tables, ${[...counts.values()].reduce((a, b) => a + b, 0)} rows`,
  );

  for (const t of MUST_HAVE) {
    if (!counts.has(t)) fail(`table "${t}" is missing`);
    else if (counts.get(t) === 0) fail(`table "${t}" is empty`);
  }

  if (process.env.DATABASE_URL) {
    const source = createClient({
      url: process.env.DATABASE_URL,
      ...(process.env.DATABASE_AUTH_TOKEN ? { authToken: process.env.DATABASE_AUTH_TOKEN } : {}),
    });
    let differs = 0;
    for (const t of tables) {
      const live = Number((await source.execute(`SELECT count(*) FROM "${t}"`)).rows[0]?.[0]);
      if (live !== counts.get(t)) {
        differs++;
        console.log(`DIFF  ${t}: restored ${counts.get(t)}, source ${live}`);
      }
    }
    console.log(
      differs === 0
        ? "OK    every table matches the source row count"
        : `NOTE  ${differs} table(s) differ from the source (fine only if it took writes since the dump)`,
    );
    source.close();
  } else {
    console.log("NOTE  no DATABASE_URL set: skipped the comparison with a source database");
  }
} catch (e) {
  fail(e instanceof Error ? e.message : String(e));
} finally {
  restored.close();
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {
    // Windows can keep the file locked for a moment; it is a temp directory.
  }
}

console.log(failed ? "\nRestore drill FAILED" : "\nRestore drill passed");
process.exit(failed ? 1 : 0);
