import type { Locale } from "./locale";

/** Every list item can be shown, hidden and reordered (D35). */
export interface Listable {
  visible: boolean;
  sort: number;
}

export interface Profile {
  id: string;
  openToWork: boolean;
  avatarId: string | null;
  resumeId: string | null;
  name: string;
  headline: string;
  stackLine: string;
  tagline: string;
  bioMd: string;
  location: string;
  knownFor: string[];
}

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
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

export interface SocialLink extends Listable {
  id: string;
  platform: SocialPlatform;
  label: string;
  url: string;
}

export const EXPERIENCE_KINDS = ["job", "internship", "freelance", "career_gap"] as const;
export type ExperienceKind = (typeof EXPERIENCE_KINDS)[number];

export interface Experience extends Listable {
  id: string;
  kind: ExperienceKind;
  start: string; // "2021-03"
  end: string | null; // null = present
  url: string | null;
  logoId: string | null;
  company: string | null;
  role: string | null;
  location: string;
  summaryMd: string;
  bullets: string[];
  note: string;
}

export interface Education extends Listable {
  id: string;
  kind: "degree" | "certification";
  start: string | null;
  end: string | null;
  cgpa: string | null;
  showCgpa: boolean;
  url: string | null;
  org: string;
  title: string;
  location: string;
}

export interface Skill extends Listable {
  id: string;
  name: string;
}

export interface SkillGroup extends Listable {
  id: string;
  key: string;
  name: string;
  skills: Skill[];
}

export const PUBLISH_STATUS = ["draft", "scheduled", "published"] as const;
export type PublishStatus = (typeof PUBLISH_STATUS)[number];

export type DeployProviderId = "vercel" | "netlify" | "none";

export interface Project extends Listable {
  id: string;
  slug: string;
  year: number | null;
  liveUrl: string | null;
  sourceUrl: string | null;
  repoPrivate: boolean;
  origin: "github" | "manual";
  coverId: string | null;
  featuredRank: number | null;
  status: PublishStatus;
  sourceRepo: string | null;
  repoId: number | null;
  homepageUrl: string | null;
  stars: number;
  languages: Record<string, number>;
  topics: string[];
  readmeMd: string | null;
  readmeEtag: string | null;
  lockedFields: string[];
  lastSyncedAt: Date | null;
  syncEnabled: boolean;
  deployProvider: DeployProviderId;
  deployUrl: string | null;
  deployProjectId: string | null;
  deployState: string | null;
  lastDeployedAt: Date | null;
  title: string;
  summary: string;
  bodyMd: string;
  note: string;
}

/** Base project fields (not translated). */
export type ProjectBase = Omit<Project, "title" | "summary" | "bodyMd" | "note">;
/** Translated project fields. */
export interface ProjectText {
  title: string;
  summary: string;
  bodyMd: string;
  note: string;
  visible: boolean;
}

export interface Article extends Listable {
  id: string;
  slug: string;
  source: "own" | "external";
  publisher: string | null;
  externalUrl: string | null;
  coverId: string | null;
  title: string;
  excerpt: string;
  bodyMd: string;
  status: PublishStatus;
  publishedAt: Date | null;
  readingMin: number;
  tags: string[];
}

export type ArticleSummary = Omit<Article, "bodyMd">;

export const FLAG_STATES = ["hidden", "preview", "coming_soon", "live"] as const;
export type FlagState = (typeof FLAG_STATES)[number];

export interface Flag {
  key: string; // "page.courses", "locale.bn"
  state: FlagState;
  note: string;
}

export interface Section extends Listable {
  key: string; // "home.experience"
  page: string; // "/"
  titleOverride: string | null;
}

export interface Media {
  id: string;
  storageKey: string;
  url: string;
  mime: string;
  bytes: number;
  width: number | null;
  height: number | null;
  alt: string;
  origin: "upload" | "github_import";
  createdAt: Date;
}

export const MESSAGE_STATUS = ["new", "read", "archived", "spam"] as const;
export type MessageStatus = (typeof MESSAGE_STATUS)[number];

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  body: string;
  status: MessageStatus;
  spamReasons: string[];
  ipHash: string | null;
  createdAt: Date;
}

export interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface ListQuery {
  limit?: number;
  offset?: number;
  tag?: string;
}

/** Lists whose items carry visible and sort, for the generic eye toggle and drag. */
export const LIST_KINDS = [
  "social_link",
  "experience",
  "education",
  "skill_group",
  "skill",
  "project",
  "article",
  "testimonial",
  "video",
  "talk",
  "course",
  "lesson",
  "award",
  "press",
  "community",
] as const;
export type ListKind = (typeof LIST_KINDS)[number];

export interface ReadOpts {
  locale: Locale;
  /** Admin reads see hidden rows; public reads never do. */
  includeHidden?: boolean;
}
