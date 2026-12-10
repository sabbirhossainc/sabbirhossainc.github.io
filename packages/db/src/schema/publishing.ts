import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { id, listable, locale, LOCALES, PUBLISH_STATUS, timestamps } from "./_columns";
import { media } from "./media";

export const article = sqliteTable("article", {
  id: id(),
  slug: text().notNull().unique(),
  source: text({ enum: ["own", "external"] })
    .notNull()
    .default("own"),
  publisher: text(),
  externalUrl: text("external_url"),
  coverId: text("cover_id").references(() => media.id, { onDelete: "set null" }),
  ...listable,
  ...timestamps,
});

/** Each language is published on its own; no English row is required. */
export const articleI18n = sqliteTable(
  "article_i18n",
  {
    id: text()
      .notNull()
      .references(() => article.id, { onDelete: "cascade" }),
    locale: locale(),
    title: text().notNull(),
    excerpt: text().notNull().default(""),
    bodyMd: text("body_md").notNull().default(""),
    status: text({ enum: PUBLISH_STATUS }).notNull().default("draft"),
    publishedAt: integer("published_at", { mode: "timestamp_ms" }),
    readingMin: integer("reading_min").notNull().default(0),
    visible: integer({ mode: "boolean" }).notNull().default(true),
    updatedAt: timestamps.updatedAt,
  },
  (t) => [
    primaryKey({ columns: [t.id, t.locale] }),
    index("article_i18n_status_pub").on(t.locale, t.status, t.publishedAt),
  ],
);

export const tag = sqliteTable("tag", {
  id: id(),
  slug: text().notNull().unique(),
  name: text().notNull(),
});

export const articleTag = sqliteTable(
  "article_tag",
  {
    articleId: text("article_id")
      .notNull()
      .references(() => article.id, { onDelete: "cascade" }),
    tagId: text("tag_id")
      .notNull()
      .references(() => tag.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.articleId, t.tagId] })],
);

export const video = sqliteTable("video", {
  id: id(),
  title: text().notNull(),
  url: text().notNull(),
  platform: text().notNull().default("youtube"),
  locale: text({ enum: LOCALES }).notNull().default("en"),
  publishedAt: integer("published_at", { mode: "timestamp_ms" }),
  ...listable,
  ...timestamps,
});

export const course = sqliteTable("course", {
  id: id(),
  slug: text().notNull().unique(),
  title: text().notNull(),
  summaryMd: text("summary_md").notNull().default(""),
  level: text().notNull().default("beginner"),
  locale: text({ enum: LOCALES }).notNull().default("en"),
  status: text({ enum: PUBLISH_STATUS }).notNull().default("draft"),
  ...listable,
  ...timestamps,
});

export const lesson = sqliteTable(
  "lesson",
  {
    id: id(),
    courseId: text("course_id")
      .notNull()
      .references(() => course.id, { onDelete: "cascade" }),
    slug: text().notNull(),
    title: text().notNull(),
    bodyMd: text("body_md").notNull().default(""),
    videoId: text("video_id").references(() => video.id, { onDelete: "set null" }),
    ...listable,
    ...timestamps,
  },
  (t) => [index("lesson_course_sort").on(t.courseId, t.sort)],
);

export const talk = sqliteTable("talk", {
  id: id(),
  title: text().notNull(),
  event: text().notNull(),
  role: text().notNull().default("speaker"),
  date: text().notNull(),
  url: text(),
  slidesUrl: text("slides_url"),
  videoId: text("video_id").references(() => video.id, { onDelete: "set null" }),
  ...listable,
  ...timestamps,
});
