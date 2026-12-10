import { integer, text } from "drizzle-orm/sqlite-core";
import { ulid } from "ulid";

/** ULID primary key, generated in the app. */
export const id = () =>
  text()
    .primaryKey()
    .$defaultFn(() => ulid());

const now = () => new Date();

export const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(now),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(now)
    .$onUpdateFn(now),
};

/** Every item can be shown, hidden and reordered in the admin (D35). */
export const listable = {
  visible: integer({ mode: "boolean" }).notNull().default(true),
  sort: integer().notNull().default(0),
};

export const LOCALES = ["en", "bn"] as const;
export type Locale = (typeof LOCALES)[number];
export const locale = () => text({ enum: LOCALES }).notNull();

export const PUBLISH_STATUS = ["draft", "scheduled", "published"] as const;
