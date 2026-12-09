import type { Locale } from "@portfolio/portfolio-sdk";
import { inArray } from "drizzle-orm";
import type { SQLiteColumn, SQLiteTable } from "drizzle-orm/sqlite-core";
import type { Db } from "../client";

/** All translation rows for a set of ids in one query (no N+1). */
export async function translationsFor<R extends { id: string; locale: Locale; visible: boolean }>(
  db: Db,
  table: SQLiteTable & { id: SQLiteColumn },
  ids: string[],
): Promise<Map<string, R[]>> {
  const out = new Map<string, R[]>();
  if (!ids.length) return out;
  const rows = (await db.select().from(table).where(inArray(table.id, ids))) as unknown as R[];
  for (const r of rows) {
    const list = out.get(r.id) ?? [];
    list.push(r);
    out.set(r.id, list);
  }
  return out;
}

/** Drops the i18n bookkeeping columns before merging into an entity. */
export function textOf<R extends { id: string; updatedAt?: unknown }>(r: R) {
  const { id: _id, updatedAt: _u, ...rest } = r;
  return rest;
}
