import type { Listable, PublishStatus } from "./entities";
import type { Locale } from "./locale";

/**
 * Growth content (D23, D41): talks, videos, courses, recognition and community.
 * Each is entered in one language (its own `locale` where that matters), so
 * these entities have no `_i18n` tables; pages list them as written.
 */
export interface Video extends Listable {
  id: string;
  title: string;
  url: string;
  platform: string;
  locale: Locale;
  publishedAt: Date | null;
}

export interface Talk extends Listable {
  id: string;
  title: string;
  event: string;
  role: string;
  date: string; // "2026-11-20"
  url: string | null;
  slidesUrl: string | null;
  videoId: string | null;
}

export interface Course extends Listable {
  id: string;
  slug: string;
  title: string;
  summaryMd: string;
  level: string;
  locale: Locale;
  status: PublishStatus;
}

export interface Lesson extends Listable {
  id: string;
  courseId: string;
  slug: string;
  title: string;
  bodyMd: string;
  videoId: string | null;
}

export interface Award extends Listable {
  id: string;
  title: string;
  issuer: string;
  date: string;
  kind: string;
  url: string | null;
}

export interface PressMention extends Listable {
  id: string;
  outlet: string;
  title: string;
  url: string;
  date: string;
  locale: Locale;
}

export const COMMUNITY_KINDS = ["contribution", "organiser", "mentor", "jury"] as const;
export type CommunityKind = (typeof COMMUNITY_KINDS)[number];

export interface CommunityRole extends Listable {
  id: string;
  org: string;
  role: string;
  kind: CommunityKind;
  start: string;
  end: string | null;
  url: string | null;
}
