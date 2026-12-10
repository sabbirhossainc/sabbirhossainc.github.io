import type { Client, InValue } from "@libsql/client";

/** One SQL literal. Blobs become X'hex'; numbers and text round-trip exactly. */
export function literal(v: InValue): string {
  if (v === null) return "NULL";
  if (typeof v === "number" || typeof v === "bigint") return String(v);
  if (typeof v === "boolean") return v ? "1" : "0";
  if (v instanceof ArrayBuffer) return blob(new Uint8Array(v));
  if (ArrayBuffer.isView(v)) return blob(new Uint8Array(v.buffer, v.byteOffset, v.byteLength));
  if (v instanceof Date) return String(v.getTime());
  return `'${String(v).replaceAll("'", "''")}'`;
}

const blob = (b: Uint8Array) => `X'${Buffer.from(b).toString("hex")}'`;

const ident = (name: string) => `"${name.replaceAll('"', '""')}"`;

/**
 * A plain-SQL dump of the whole database: schema, then every row, inside one
 * transaction with foreign keys off, so `sqlite3 new.db < dump.sql` (or
 * `turso db shell`) rebuilds it. Skips SQLite's and libSQL's internal tables.
 * Used by the nightly backup workflow (D29) and the restore drill.
 */
export async function* dump(client: Client): AsyncGenerator<string> {
  const objects = await client.execute(
    `SELECT type, name, tbl_name, sql FROM sqlite_master
     WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_litestream%'
       AND name NOT LIKE 'libsql_%'
     ORDER BY CASE type WHEN 'table' THEN 0 WHEN 'index' THEN 1 WHEN 'view' THEN 2 ELSE 3 END, name`,
  );
  yield "PRAGMA foreign_keys=OFF;\nBEGIN TRANSACTION;\n";
  for (const o of objects.rows) if (o.type === "table") yield `${o.sql};\n`;

  for (const o of objects.rows) {
    if (o.type !== "table") continue;
    const table = String(o.name);
    const cols = (await client.execute(`PRAGMA table_info(${ident(table)})`)).rows.map((r) =>
      String(r.name),
    );
    const list = cols.map(ident).join(", ");
    // Stable order so two dumps of the same data diff cleanly.
    const rows = await client.execute(`SELECT ${list} FROM ${ident(table)} ORDER BY rowid`);
    for (const r of rows.rows) {
      yield `INSERT INTO ${ident(table)} (${list}) VALUES (${cols.map((c) => literal(r[c] as InValue)).join(", ")});\n`;
    }
  }

  for (const o of objects.rows) if (o.type !== "table") yield `${o.sql};\n`;
  yield "COMMIT;\n";
}
