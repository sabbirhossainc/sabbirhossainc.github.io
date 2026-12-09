import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { id, timestamps } from "./_columns";

export const media = sqliteTable("media", {
  id: id(),
  storageKey: text("storage_key").notNull().unique(),
  url: text().notNull(),
  mime: text().notNull(),
  bytes: integer().notNull(),
  width: integer(),
  height: integer(),
  alt: text().notNull(),
  origin: text({ enum: ["upload", "github_import"] })
    .notNull()
    .default("upload"),
  ...timestamps,
});
