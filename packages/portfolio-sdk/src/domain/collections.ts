import type { Locale } from "./locale";

/**
 * Simple entities edited through one generic admin table and form: the
 * profile's lists, education, skills, testimonials and the growth content.
 * Experience, projects and articles have richer rules and their own services.
 */
export const COLLECTION_KINDS = [
  "social_link",
  "education",
  "skill_group",
  "skill",
  "testimonial",
  "video",
  "talk",
  "course",
  "lesson",
  "award",
  "press",
  "community",
] as const;
export type CollectionKind = (typeof COLLECTION_KINDS)[number];

/**
 * One row as the admin sees it: base and translated fields flattened, hidden
 * rows included. `locale` and `fallback` are set for translated kinds.
 */
export type CollectionRow = Record<string, unknown> & {
  id: string;
  visible: boolean;
  sort: number;
  locale?: Locale;
  fallback?: boolean;
};

/** Kinds whose rows belong to a parent row (a skill to its group, a lesson to its course). */
export const COLLECTION_PARENT: Partial<
  Record<CollectionKind, { kind: CollectionKind; key: string }>
> = {
  skill: { kind: "skill_group", key: "groupId" },
  lesson: { kind: "course", key: "courseId" },
};

/** Translated fields per kind; the rest live on the base row. */
export const COLLECTION_TEXT: Partial<Record<CollectionKind, readonly string[]>> = {
  education: ["org", "title", "location"],
  skill_group: ["name"],
  testimonial: ["quote"],
};
