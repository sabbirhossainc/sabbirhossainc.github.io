import { createClient } from "@libsql/client";
import { migrate } from "drizzle-orm/libsql/migrator";
import { drizzle } from "drizzle-orm/libsql";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { seed } from "../seed";
import * as schema from "../schema";
import { dump, literal } from "./index";

const migrationsFolder = fileURLToPath(new URL("../../drizzle", import.meta.url));

describe("literal", () => {
  it("quotes text, escapes apostrophes, keeps numbers, nulls and blobs", () => {
    expect(literal("Dua & Raka'ah")).toBe("'Dua & Raka''ah'");
    expect(literal(3)).toBe("3");
    expect(literal(null)).toBe("NULL");
    expect(literal(new Uint8Array([1, 255]).buffer)).toBe("X'01ff'");
  });
});

describe("dump", () => {
  it("restores into an empty database with identical rows in every table", async () => {
    const source = createClient({ url: "file::memory:" });
    const db = drizzle(source, { schema });
    await migrate(db, { migrationsFolder });
    await seed(db);

    let sql = "";
    for await (const chunk of dump(source)) sql += chunk;

    const restored = createClient({ url: "file::memory:" });
    await restored.executeMultiple(sql);

    const tables = (
      await source.execute(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
      )
    ).rows.map((r) => String(r.name));
    expect(tables.length).toBeGreaterThan(40);
    for (const t of tables) {
      const a = await source.execute(`SELECT * FROM "${t}" ORDER BY rowid`);
      const b = await restored.execute(`SELECT * FROM "${t}" ORDER BY rowid`);
      expect(
        b.rows.map((r) => ({ ...r })),
        t,
      ).toEqual(a.rows.map((r) => ({ ...r })));
    }
  });
});
