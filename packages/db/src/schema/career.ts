import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { id, listable, locale, PUBLISH_STATUS, timestamps } from "./_columns";
import { media } from "./media";

export const EXPERIENCE_KINDS = ["job", "internship", "freelance", "career_gap"] as const;

export const experience = sqliteTable("experience", {
  id: id(),
  kind: text({ enum: EXPERIENCE_KINDS }).notNull(),
  start: text().notNull(), // "2021-03"
  end: text(), // null = present
  url: text(),
  logoId: text("logo_id").references(() => media.id, { onDelete: "set null" }),
  ...listable,
  ...timestamps,
});

export const experienceI18n = sqliteTable(
  "experience_i18n",
  {
    id: text()
      .notNull()
      .references(() => experience.id, { onDelete: "cascade" }),
    locale: locale(),
    company: text(), // null for a career gap
    role: text(),
    location: text().notNull().default(""),
    summaryMd: text("summary_md").notNull().default(""),
    bulletsJson: text("bullets_json", { mode: "json" }).$type<string[]>().notNull().default([]),
    note: text().notNull().default(""),
    visible: integer({ mode: "boolean" }).notNull().default(true),
    updatedAt: timestamps.updatedAt,
  },
  (t) => [primaryKey({ columns: [t.id, t.locale] })],
);

export const educationKinds = ["degree", "certification"] as const;

export const education = sqliteTable("education", {
  id: id(),
  kind: text({ enum: educationKinds }).notNull(),
  start: text(),
  end: text(), // or issued date for a certification
  cgpa: text(),
  showCgpa: integer("show_cgpa", { mode: "boolean" }).notNull().default(true),
  url: text(),
  ...listable,
  ...timestamps,
});

export const educationI18n = sqliteTable(
  "education_i18n",
  {
    id: text()
      .notNull()
      .references(() => education.id, { onDelete: "cascade" }),
    locale: locale(),
    org: text().notNull(),
    title: text().notNull(),
    location: text().notNull().default(""),
    visible: integer({ mode: "boolean" }).notNull().default(true),
    updatedAt: timestamps.updatedAt,
  },
  (t) => [primaryKey({ columns: [t.id, t.locale] })],
);

export const skillGroup = sqliteTable("skill_group", {
  id: id(),
  key: text().notNull().unique(),
  ...listable,
  ...timestamps,
});

export const skillGroupI18n = sqliteTable(
  "skill_group_i18n",
  {
    id: text()
      .notNull()
      .references(() => skillGroup.id, { onDelete: "cascade" }),
    locale: locale(),
    name: text().notNull(),
    visible: integer({ mode: "boolean" }).notNull().default(true),
    updatedAt: timestamps.updatedAt,
  },
  (t) => [primaryKey({ columns: [t.id, t.locale] })],
);

/** Chips, no percentages. Skill names are not translated. */
export const skill = sqliteTable(
  "skill",
  {
    id: id(),
    groupId: text("group_id")
      .notNull()
      .references(() => skillGroup.id, { onDelete: "cascade" }),
    name: text().notNull(),
    ...listable,
    ...timestamps,
  },
  (t) => [index("skill_group_sort").on(t.groupId, t.sort)],
);

export const project = sqliteTable(
  "project",
  {
    id: id(),
    slug: text().notNull().unique(),
    year: integer(),
    liveUrl: text("live_url"),
    sourceUrl: text("source_url"),
    repoPrivate: integer("repo_private", { mode: "boolean" }).notNull().default(false),
    origin: text({ enum: ["github", "manual"] })
      .notNull()
      .default("manual"),
    coverId: text("cover_id").references(() => media.id, { onDelete: "set null" }),
    featuredRank: integer("featured_rank"), // 1–5 or null
    status: text({ enum: PUBLISH_STATUS }).notNull().default("published"),
    // repo fields
    sourceRepo: text("source_repo"), // "owner/name"
    repoId: integer("repo_id"),
    homepageUrl: text("homepage_url"),
    stars: integer().notNull().default(0),
    languagesJson: text("languages_json", { mode: "json" })
      .$type<Record<string, number>>()
      .notNull()
      .default({}),
    topicsJson: text("topics_json", { mode: "json" }).$type<string[]>().notNull().default([]),
    readmeMd: text("readme_md"),
    readmeEtag: text("readme_etag"),
    lockedFieldsJson: text("locked_fields_json", { mode: "json" })
      .$type<string[]>()
      .notNull()
      .default([]),
    lastSyncedAt: integer("last_synced_at", { mode: "timestamp_ms" }),
    syncEnabled: integer("sync_enabled", { mode: "boolean" }).notNull().default(false),
    // deploy fields
    deployProvider: text("deploy_provider", { enum: ["vercel", "netlify", "none"] })
      .notNull()
      .default("none"),
    deployProjectId: text("deploy_project_id"),
    deployUrl: text("deploy_url"),
    deployState: text("deploy_state"),
    lastDeployedAt: integer("last_deployed_at", { mode: "timestamp_ms" }),
    ...listable,
    ...timestamps,
  },
  (t) => [
    index("project_featured").on(t.featuredRank),
    index("project_sort").on(t.visible, t.sort),
  ],
);

export const projectI18n = sqliteTable(
  "project_i18n",
  {
    id: text()
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    locale: locale(),
    title: text().notNull(),
    summary: text().notNull().default(""),
    bodyMd: text("body_md").notNull().default(""),
    note: text().notNull().default(""), // e.g. "API may take up to a minute to wake"
    visible: integer({ mode: "boolean" }).notNull().default(true),
    updatedAt: timestamps.updatedAt,
  },
  (t) => [primaryKey({ columns: [t.id, t.locale] })],
);

export const projectSkill = sqliteTable(
  "project_skill",
  {
    projectId: text("project_id")
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    skillId: text("skill_id")
      .notNull()
      .references(() => skill.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.projectId, t.skillId] })],
);

export const projectMedia = sqliteTable(
  "project_media",
  {
    projectId: text("project_id")
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    mediaId: text("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    sort: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.projectId, t.mediaId] })],
);

export const testimonial = sqliteTable("testimonial", {
  id: id(),
  author: text().notNull(),
  role: text().notNull().default(""),
  company: text().notNull().default(""),
  sourceUrl: text("source_url"),
  projectId: text("project_id").references(() => project.id, { onDelete: "set null" }),
  ...listable,
  ...timestamps,
});

export const testimonialI18n = sqliteTable(
  "testimonial_i18n",
  {
    id: text()
      .notNull()
      .references(() => testimonial.id, { onDelete: "cascade" }),
    locale: locale(),
    quote: text().notNull(),
    visible: integer({ mode: "boolean" }).notNull().default(true),
    updatedAt: timestamps.updatedAt,
  },
  (t) => [primaryKey({ columns: [t.id, t.locale] })],
);
