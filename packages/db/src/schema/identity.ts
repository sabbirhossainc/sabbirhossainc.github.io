import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { id, listable, locale, timestamps } from "./_columns";
import { media } from "./media";

/** Single row: the site owner's public profile. */
export const profile = sqliteTable("profile", {
  id: id(),
  openToWork: integer("open_to_work", { mode: "boolean" }).notNull().default(true),
  avatarId: text("avatar_id").references(() => media.id, { onDelete: "set null" }),
  resumeId: text("resume_id").references(() => media.id, { onDelete: "set null" }),
  ...timestamps,
});

export const profileI18n = sqliteTable(
  "profile_i18n",
  {
    id: text()
      .notNull()
      .references(() => profile.id, { onDelete: "cascade" }),
    locale: locale(),
    name: text().notNull(),
    headline: text().notNull(),
    stackLine: text("stack_line").notNull().default(""),
    tagline: text().notNull().default(""),
    bioMd: text("bio_md").notNull().default(""),
    location: text().notNull().default(""),
    knownForJson: text("known_for_json", { mode: "json" }).$type<string[]>().notNull().default([]),
    visible: integer({ mode: "boolean" }).notNull().default(true),
    updatedAt: timestamps.updatedAt,
  },
  (t) => [primaryKey({ columns: [t.id, t.locale] })],
);

/** No phone platform exists, by design (D56). */
export const SOCIAL_PLATFORMS = [
  "github",
  "linkedin",
  "facebook",
  "instagram",
  "x",
  "devto",
  "freecodecamp",
  "website",
] as const;

export const socialLink = sqliteTable("social_link", {
  id: id(),
  platform: text({ enum: SOCIAL_PLATFORMS }).notNull(),
  label: text().notNull(),
  url: text().notNull(),
  ...listable,
  ...timestamps,
});

/** Home and page sections: show, hide and reorder. */
export const section = sqliteTable("section", {
  key: text().primaryKey(), // "home.experience"
  page: text().notNull(), // "/"
  titleOverride: text("title_override"),
  ...listable,
  ...timestamps,
});

export const FLAG_STATES = ["hidden", "preview", "coming_soon", "live"] as const;

export const featureFlag = sqliteTable("feature_flag", {
  key: text().primaryKey(), // "page.courses", "locale.bn"
  state: text({ enum: FLAG_STATES }).notNull().default("hidden"),
  note: text().notNull().default(""),
  ...timestamps,
});

export const setting = sqliteTable("setting", {
  key: text().primaryKey(),
  value: text("value_json", { mode: "json" }).notNull(),
  updatedAt: timestamps.updatedAt,
});
