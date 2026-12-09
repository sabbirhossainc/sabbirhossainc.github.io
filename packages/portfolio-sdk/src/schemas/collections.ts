/**
 * Input schemas for the generic collections (see domain/collections.ts). The
 * admin form builder reads these shapes to draw its fields, and the service
 * parses with the same schema, so both sides validate alike.
 */
import { z } from "zod";
import { SOCIAL_PLATFORMS } from "../domain/entities";
import type { CollectionKind } from "../domain/collections";
import { COMMUNITY_KINDS } from "../domain/growth";
import { LOCALES } from "../domain/locale";
import { PUBLISH_STATUS } from "../domain/entities";
import { containsPhone } from "./phone";

const httpUrl = z.url({ protocol: /^https?$/ });
const optionalUrl = httpUrl.nullable().default(null);
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((v) => !containsPhone(v), "No phone numbers on the site");
const required = (max: number) => text(max).pipe(z.string().min(1, "Required"));
const yearMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use YYYY-MM");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const slug = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and hyphens");
const locale = z.enum(LOCALES);
const visible = z.boolean().default(true);

export const CollectionSchemas = {
  social_link: z.object({
    platform: z.enum(SOCIAL_PLATFORMS),
    label: required(40),
    url: httpUrl,
    visible,
  }),
  education: z.object({
    locale,
    kind: z.enum(["degree", "certification"]),
    org: required(120),
    title: required(120),
    location: text(80).default(""),
    start: yearMonth.nullable().default(null),
    end: yearMonth.nullable().default(null),
    cgpa: z
      .string()
      .regex(/^\d(\.\d{1,2})?$/, "e.g. 3.14")
      .nullable()
      .default(null),
    showCgpa: z.boolean().default(true),
    url: optionalUrl,
    visible,
  }),
  skill_group: z.object({
    locale,
    key: slug,
    name: required(60),
    visible,
  }),
  skill: z.object({
    groupId: z.string().min(1),
    name: required(60),
    visible,
  }),
  testimonial: z.object({
    locale,
    author: required(80),
    role: text(80).default(""),
    company: text(80).default(""),
    quote: required(1000),
    sourceUrl: optionalUrl,
    visible,
  }),
  video: z.object({
    title: required(160),
    url: httpUrl,
    platform: z.enum(["youtube", "facebook", "vimeo", "other"]).default("youtube"),
    locale: locale.default("en"),
    publishedAt: z.coerce.date().nullable().default(null),
    visible,
  }),
  talk: z.object({
    title: required(160),
    event: required(120),
    role: text(60).default("speaker"),
    date: isoDate,
    url: optionalUrl,
    slidesUrl: optionalUrl,
    visible,
  }),
  course: z.object({
    slug,
    title: required(120),
    summaryMd: text(5000).default(""),
    level: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
    locale: locale.default("en"),
    status: z.enum(PUBLISH_STATUS).default("draft"),
    visible,
  }),
  lesson: z.object({
    courseId: z.string().min(1),
    slug,
    title: required(120),
    bodyMd: z.string().max(100_000).default(""),
    visible,
  }),
  award: z.object({
    title: required(160),
    issuer: required(120),
    date: isoDate,
    kind: z.enum(["award", "certification", "recognition"]).default("award"),
    url: optionalUrl,
    visible,
  }),
  press: z.object({
    outlet: required(120),
    title: required(200),
    url: httpUrl,
    date: isoDate,
    locale: locale.default("en"),
    visible,
  }),
  community: z
    .object({
      org: required(120),
      role: required(120),
      kind: z.enum(COMMUNITY_KINDS),
      start: yearMonth,
      end: yearMonth.nullable().default(null),
      url: optionalUrl,
      visible,
    })
    .refine((v) => !v.end || v.end >= v.start, { path: ["end"], message: "Ends before it starts" }),
} satisfies Record<CollectionKind, z.ZodType>;

export type CollectionInput<K extends CollectionKind> = z.infer<(typeof CollectionSchemas)[K]>;
