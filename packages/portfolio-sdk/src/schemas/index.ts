/**
 * Zod input schemas, shared by admin forms, server actions and the API, so
 * client and server validate the same way.
 */
import { z } from "zod";
import {
  EXPERIENCE_KINDS,
  FLAG_STATES,
  LIST_KINDS,
  MESSAGE_STATUS,
  PUBLISH_STATUS,
  SOCIAL_PLATFORMS,
} from "../domain/entities";
import { LOCALES } from "../domain/locale";
import { containsPhone } from "./phone";

export { containsPhone } from "./phone";

const slug = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and hyphens");
const httpUrl = z.url({ protocol: /^https?$/ });
const yearMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use YYYY-MM");
const optionalUrl = httpUrl.nullable().default(null);

const publicText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((v) => !containsPhone(v), "No phone numbers on the site");

export const LocaleSchema = z.enum(LOCALES);

export const ProfileInput = z.object({
  locale: LocaleSchema,
  openToWork: z.boolean(),
  name: publicText(80).pipe(z.string().min(1)),
  headline: publicText(80).pipe(z.string().min(1)),
  stackLine: publicText(160).default(""),
  tagline: publicText(200).default(""),
  bioMd: publicText(5000).default(""),
  location: publicText(80).default(""),
  knownFor: z.array(publicText(200)).max(5).default([]),
});
export type ProfileInput = z.infer<typeof ProfileInput>;

export const SocialLinkInput = z.object({
  platform: z.enum(SOCIAL_PLATFORMS),
  label: z.string().trim().min(1).max(40),
  url: httpUrl,
  visible: z.boolean().default(true),
});
export type SocialLinkInput = z.infer<typeof SocialLinkInput>;

export const ExperienceInput = z
  .object({
    locale: LocaleSchema,
    kind: z.enum(EXPERIENCE_KINDS),
    start: yearMonth,
    end: yearMonth.nullable().default(null),
    url: optionalUrl,
    company: publicText(80).nullable().default(null),
    role: publicText(80).nullable().default(null),
    location: publicText(80).default(""),
    summaryMd: publicText(2000).default(""),
    bullets: z.array(publicText(300)).max(8).default([]),
    note: publicText(200).default(""),
    visible: z.boolean().default(true),
  })
  .refine((v) => v.kind === "career_gap" || (v.company && v.role), {
    path: ["company"],
    message: "A job needs a company and a role",
  })
  .refine((v) => !v.end || v.end >= v.start, { path: ["end"], message: "Ends before it starts" });
export type ExperienceInput = z.infer<typeof ExperienceInput>;

export const ProjectInput = z
  .object({
    locale: LocaleSchema,
    slug,
    title: publicText(80).pipe(z.string().min(1)),
    summary: publicText(300).default(""),
    bodyMd: z.string().max(50_000).default(""),
    note: publicText(200).default(""),
    year: z.number().int().min(2000).max(2100).nullable().default(null),
    liveUrl: optionalUrl,
    sourceUrl: optionalUrl,
    repoPrivate: z.boolean().default(false),
    origin: z.enum(["github", "manual"]).default("manual"),
    sourceRepo: z
      .string()
      .regex(/^[\w.-]+\/[\w.-]+$/, "owner/name")
      .nullable()
      .default(null),
    featuredRank: z.number().int().min(1).max(5).nullable().default(null),
    status: z.enum(PUBLISH_STATUS).default("published"),
    deployProvider: z.enum(["vercel", "netlify", "none"]).default("none"),
    /** Set by the GitHub import when a cover is copied to media; the form leaves it alone. */
    coverId: z.string().min(1).nullable().optional(),
    visible: z.boolean().default(true),
  })
  .refine((v) => !(v.repoPrivate && v.sourceUrl), {
    path: ["sourceUrl"],
    message: "A private repo has no public source link",
  });
export type ProjectInput = z.infer<typeof ProjectInput>;

export const ArticleInput = z
  .object({
    locale: LocaleSchema,
    slug,
    title: z.string().trim().min(3).max(140),
    excerpt: z.string().trim().max(280).default(""),
    bodyMd: z.string().default(""),
    source: z.enum(["own", "external"]).default("own"),
    publisher: z.string().trim().max(60).nullable().default(null),
    externalUrl: optionalUrl,
    status: z.enum(PUBLISH_STATUS),
    publishAt: z.coerce.date().nullable().default(null),
    tags: z.array(slug).max(8).default([]),
  })
  .refine((v) => v.status !== "scheduled" || v.publishAt, {
    path: ["publishAt"],
    message: "Pick a publish date",
  })
  .refine((v) => v.source === "own" || v.externalUrl, {
    path: ["externalUrl"],
    message: "An external article needs its URL",
  })
  .refine((v) => v.source === "external" || v.bodyMd.trim().length > 0, {
    path: ["bodyMd"],
    message: "Write the post",
  });
export type ArticleInput = z.infer<typeof ArticleInput>;

export const FlagInput = z.object({
  key: z.string().regex(/^(page|locale|home)\.[a-z0-9_]+$/),
  state: z.enum(FLAG_STATES),
  note: z.string().max(200).default(""),
});
export type FlagInput = z.infer<typeof FlagInput>;

export const VisibilityInput = z.object({
  list: z.enum([...LIST_KINDS, "section"]),
  id: z.string().min(1),
  visible: z.boolean(),
});
export type VisibilityInput = z.infer<typeof VisibilityInput>;

export const ReorderInput = z.object({
  list: z.enum([...LIST_KINDS, "section"]),
  /** Every id of the list in its new order. */
  ids: z.array(z.string().min(1)).min(1).max(500),
});
export type ReorderInput = z.infer<typeof ReorderInput>;

export const MediaInput = z.object({
  storageKey: z.string().min(1),
  /** Absolute (Vercel Blob) or root-relative (local uploads in development). */
  url: z.union([httpUrl, z.string().regex(/^\/(?!\/)\S+$/, "Absolute URL or root path")]),
  mime: z.string().regex(/^(image\/(png|jpeg|webp|avif|gif|svg\+xml)|application\/pdf)$/),
  bytes: z
    .number()
    .int()
    .positive()
    .max(10 * 1024 * 1024),
  width: z.number().int().positive().nullable().default(null),
  height: z.number().int().positive().nullable().default(null),
  alt: z.string().trim().min(1, "Alt text is required").max(300),
  origin: z.enum(["upload", "github_import"]).default("upload"),
});
export type MediaInput = z.infer<typeof MediaInput>;

export const ContactInput = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email().max(200),
  subject: z.string().trim().max(150).default(""),
  body: z.string().trim().min(10, "A little more, please").max(5000),
  /** Honeypot: people leave it empty; anything here marks the message as spam. */
  website: z.string().max(500).optional().default(""),
  /** When the form was rendered, for the minimum fill time. */
  startedAt: z.coerce.number().int().positive(),
});
export type ContactInput = z.infer<typeof ContactInput>;

export const MessageStatusInput = z.object({
  id: z.string().min(1),
  status: z.enum(MESSAGE_STATUS),
});

export const TrackEventInput = z.object({
  type: z.enum(["pageview", "read", "contact_submit", "resume_download", "outbound"]),
  path: z.string().startsWith("/").max(300),
  locale: LocaleSchema.default("en"),
  referrer: z.string().max(500).nullable().default(null),
});
export type TrackEventInput = z.infer<typeof TrackEventInput>;

export const SearchInput = z.object({
  q: z.string().trim().min(2).max(100),
  locale: LocaleSchema,
  limit: z.number().int().min(1).max(50).default(10),
});
export type SearchInput = z.infer<typeof SearchInput>;

export const IntegrationTokenInput = z.object({
  provider: z.enum(["vercel", "netlify"]),
  token: z.string().trim().min(8).max(500),
  scopeNote: z.string().trim().max(200).default(""),
  /** The expiry the owner chose at the provider, for the 14-day warning. */
  expiresAt: z.coerce.date().nullable().default(null),
});
export type IntegrationTokenInput = z.infer<typeof IntegrationTokenInput>;

export const TotpCode = z.string().regex(/^\d{6}$/, "Six digits");
export const BackupCode = z.string().regex(/^[a-z0-9]{5}-[a-z0-9]{5}$/i, "Format xxxxx-xxxxx");

export * from "./collections";
