import { sqliteTable, text } from "drizzle-orm/sqlite-core";
import { id, listable, LOCALES, timestamps } from "./_columns";
import { talk } from "./publishing";

export const award = sqliteTable("award", {
  id: id(),
  title: text().notNull(),
  issuer: text().notNull(),
  date: text().notNull(),
  kind: text().notNull().default("award"),
  url: text(),
  ...listable,
  ...timestamps,
});

export const pressMention = sqliteTable("press_mention", {
  id: id(),
  outlet: text().notNull(),
  title: text().notNull(),
  url: text().notNull(),
  date: text().notNull(),
  locale: text({ enum: LOCALES }).notNull().default("en"),
  ...listable,
  ...timestamps,
});

export const communityRole = sqliteTable("community_role", {
  id: id(),
  org: text().notNull(),
  role: text().notNull(),
  kind: text({ enum: ["contribution", "organiser", "mentor", "jury"] }).notNull(),
  start: text().notNull(),
  end: text(),
  url: text(),
  ...listable,
  ...timestamps,
});

export const event = sqliteTable("event", {
  id: id(),
  title: text().notNull(),
  date: text().notNull(),
  url: text(),
  talkId: text("talk_id").references(() => talk.id, { onDelete: "set null" }),
  ...listable,
  ...timestamps,
});
