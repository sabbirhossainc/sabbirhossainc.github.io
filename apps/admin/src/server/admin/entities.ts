import "server-only";
import {
  CollectionSchemas,
  ExperienceInput,
  ProjectInput,
  type AdminApi,
  type CollectionKind,
  type ListKind,
  type Locale,
  notFound,
} from "@portfolio/portfolio-sdk";
import { type FieldOverride, type FieldSpec, fieldsFromSchema } from "./form-spec";

/** A row as the generic admin table shows it. */
export type AdminRow = Record<string, unknown> & { id: string; visible: boolean; sort: number };

interface EntityBase {
  title: string;
  singular: string;
  /** For the eye toggle and drag ordering. */
  list: ListKind;
  /** Has English | বাংলা text. */
  i18n: boolean;
  columns: string[];
  /** Columns holding machine values (keys, slugs), shown in the monospace face. */
  codeColumns?: string[];
  overrides?: Record<string, FieldOverride>;
  /** Lists that are naturally ordered by date are not draggable. */
  sortable: boolean;
  /** For child lists (skills, lessons): the field that holds the parent id. */
  parent?: { field: string; entity: string };
}

interface CollectionEntity extends EntityBase {
  type: "collection";
  kind: CollectionKind;
}
interface CustomEntity extends EntityBase {
  type: "experience" | "project";
}
export type AdminEntity = CollectionEntity | CustomEntity;

const col = (
  kind: CollectionKind,
  e: Omit<CollectionEntity, "type" | "kind" | "list" | "i18n"> & { i18n?: boolean },
): CollectionEntity => ({ type: "collection", kind, list: kind, i18n: false, ...e });

/** Every screen served by /[entity]. Articles, media and the rest have their own pages. */
export const ENTITIES = {
  experience: {
    type: "experience",
    title: "Experience",
    singular: "experience entry",
    list: "experience",
    i18n: true,
    sortable: true,
    columns: ["role", "company", "kind", "start", "end"],
    overrides: {
      bullets: { help: "One achievement per line" },
      note: { help: "Shown on career gaps, e.g. “Learning and personal projects”" },
    },
  },
  projects: {
    type: "project",
    title: "Projects",
    singular: "project",
    list: "project",
    i18n: true,
    sortable: true,
    columns: ["title", "year", "featuredRank", "status", "origin"],
    overrides: {
      coverId: { hidden: true },
      featuredRank: { label: "Featured rank (1–5)", help: "Empty = archive only" },
      repoPrivate: { label: "Private repo", help: "Shows “Private repo” and no GitHub link" },
      sourceRepo: { label: "GitHub repo", help: "owner/name; empty for a manual project" },
      note: { help: "Small note on the card, e.g. the Photo Booth wake-up" },
      bodyMd: { label: "Case study", kind: "markdown" },
    },
  },
  education: col("education", {
    title: "Education",
    singular: "education entry",
    i18n: true,
    sortable: true,
    columns: ["title", "org", "kind", "end"],
    overrides: { showCgpa: { label: "Show CGPA" }, cgpa: { label: "CGPA" } },
  }),
  "skill-groups": col("skill_group", {
    title: "Skill groups",
    singular: "skill group",
    i18n: true,
    sortable: true,
    columns: ["name", "key"],
    codeColumns: ["key"],
  }),
  skills: col("skill", {
    title: "Skills",
    singular: "skill",
    sortable: true,
    columns: ["name", "groupId"],
    overrides: { groupId: { label: "Group", kind: "reference" } },
    parent: { field: "groupId", entity: "skill-groups" },
  }),
  "social-links": col("social_link", {
    title: "Social links",
    singular: "social link",
    sortable: true,
    columns: ["platform", "label", "url"],
  }),
  testimonials: col("testimonial", {
    title: "Testimonials",
    singular: "testimonial",
    i18n: true,
    sortable: true,
    columns: ["author", "company"],
  }),
  videos: col("video", {
    title: "Videos",
    singular: "video",
    sortable: false,
    columns: ["title", "platform", "locale", "publishedAt"],
  }),
  talks: col("talk", {
    title: "Talks",
    singular: "talk",
    sortable: false,
    columns: ["title", "event", "date"],
  }),
  courses: col("course", {
    title: "Courses",
    singular: "course",
    sortable: true,
    columns: ["title", "slug", "status", "level"],
    codeColumns: ["slug"],
  }),
  lessons: col("lesson", {
    title: "Lessons",
    singular: "lesson",
    sortable: true,
    columns: ["title", "slug", "courseId"],
    codeColumns: ["slug"],
    overrides: { courseId: { label: "Course", kind: "reference" } },
    parent: { field: "courseId", entity: "courses" },
  }),
  awards: col("award", {
    title: "Awards",
    singular: "award",
    sortable: false,
    columns: ["title", "issuer", "date"],
  }),
  press: col("press", {
    title: "Press",
    singular: "press mention",
    sortable: false,
    columns: ["title", "outlet", "date"],
  }),
  community: col("community", {
    title: "Community",
    singular: "community role",
    sortable: false,
    columns: ["role", "org", "kind", "start"],
  }),
} satisfies Record<string, AdminEntity>;

export type EntityKey = keyof typeof ENTITIES;
export const isEntityKey = (k: string): k is EntityKey => k in ENTITIES;

const schemaOf = (e: AdminEntity) =>
  e.type === "collection"
    ? CollectionSchemas[e.kind]
    : e.type === "experience"
      ? ExperienceInput
      : ProjectInput;

/**
 * Form fields for an entity. Some collections keep `locale` as a real field
 * (a video's language); translated entities take it from the tab instead.
 */
export function fieldsFor(e: AdminEntity): FieldSpec[] {
  const schema = schemaOf(e);
  const fields = fieldsFromSchema(schema, e.overrides);
  const hasLocale = "locale" in ((schema as unknown as { shape?: object }).shape ?? {});
  if (!e.i18n && hasLocale)
    fields.push({
      name: "locale",
      label: "Language",
      kind: "select",
      required: false,
      nullable: false,
      defaultValue: "en",
      options: [
        { value: "en", label: "English" },
        { value: "bn", label: "বাংলা" },
      ],
    });
  return fields;
}

/** The SDK calls behind each entity, so pages and actions stay generic. */
export function entityApi(api: AdminApi, e: AdminEntity) {
  if (e.type === "collection")
    return {
      list: (l: Locale, parentId?: string | null) =>
        api.collections.list(e.kind, l, parentId) as Promise<AdminRow[]>,
      get: (id: string, l: Locale) => api.collections.get(e.kind, id, l) as Promise<AdminRow>,
      create: (v: unknown) => api.collections.create(e.kind, v),
      update: (id: string, v: unknown) => api.collections.update(e.kind, id, v),
      remove: (id: string) => api.collections.remove(e.kind, id),
    };
  if (e.type === "experience")
    return {
      list: async (l: Locale) => (await api.profile.experience(l)) as unknown as AdminRow[],
      get: async (id: string, l: Locale) => {
        const row = (await api.profile.experience(l)).find((x) => x.id === id);
        if (!row) throw notFound("Item");
        return row as unknown as AdminRow;
      },
      create: (v: unknown) => api.profile.createExperience(v),
      update: (id: string, v: unknown) => api.profile.updateExperience(id, v),
      remove: (id: string) => api.profile.removeExperience(id),
    };
  return {
    list: async (l: Locale) => (await api.projects.list(l)) as unknown as AdminRow[],
    get: async (id: string, l: Locale) => (await api.projects.get(id, l)) as unknown as AdminRow,
    create: (v: unknown) => api.projects.create(v),
    update: (id: string, v: unknown) => api.projects.update(id, v),
    remove: (id: string) => api.projects.remove(id),
  };
}

/** The admin navigation lives in components/admin/nav-model.ts (plain data, client-safe). */
export { ADMIN_NAV } from "@/components/admin/nav-model";
