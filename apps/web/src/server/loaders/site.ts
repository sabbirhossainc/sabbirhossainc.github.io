import "server-only";
import type { Locale, SeoVM } from "@portfolio/contracts";
import {
  FlagService,
  type Media,
  type SeoDefaults,
  SeoBuilder,
  Tags,
} from "@portfolio/portfolio-sdk";
import { cacheLife, cacheTag } from "next/cache";
import { sdk } from "../container";
import { getFlags } from "../public";
import type { MediaIndex } from "../view-models/map";
import { getShell } from "./shell";

const FALLBACK_SEO: SeoDefaults = {
  siteName: "Md. Sabbir Hossain",
  title: "Md. Sabbir Hossain · Full-stack Developer",
  description: "Full-stack developer in Dhaka building web apps with React, Next.js and NestJS.",
  url: "https://sabbirhossain.dev",
};

/** Called inside cached loaders, so these reads share the loader's cache entry. */
export async function seoDefaults(): Promise<SeoDefaults> {
  return (await sdk.public.settings.get("seo.defaults")) ?? FALLBACK_SEO;
}

/**
 * The profile photo's URL, the share image of every page that has none of its
 * own. Cached under the profile and media tags, so a new photo (or a deleted
 * file) refreshes every page that used it.
 */
export async function shareImage(): Promise<string | null> {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.profile, Tags.media);
  const p = await sdk.public.profile.get("en").catch(() => null);
  if (!p?.avatarId) return null;
  const [m] = await sdk.public.media.byIds([p.avatarId]);
  return m?.url ?? null;
}

/** Locales whose site is live: English, plus Bangla once locale.bn is live. */
export async function liveLocales(): Promise<Locale[]> {
  return (await getFlags())["locale.bn"] === "live" ? ["en", "bn"] : ["en"];
}

/**
 * Builds a page's SeoVM. hreflang lists only locales that are live and, when
 * given, really have this page (`translated`); an English fallback inside /bn
 * and the whole preview state are noindex (D42, D46).
 */
export async function seo(
  locale: Locale,
  build: (b: SeoBuilder) => SeoBuilder,
  opts: { translated?: Locale[]; fallback?: boolean } = {},
): Promise<SeoVM> {
  const live = await liveLocales();
  const translated = (opts.translated ?? live).filter((l) => live.includes(l) || l === locale);
  const [defaults, fallbackImage] = await Promise.all([seoDefaults(), shareImage()]);
  // Used only when the page sets no image of its own (a project or post cover).
  const b = build(new SeoBuilder(defaults).locale(locale, translated).defaultImage(fallbackImage));
  if (locale !== "en" && (!live.includes(locale) || opts.fallback)) b.noindex();
  return b.build();
}

/** English always; Bangla when its text exists (a real row, not the English fallback). */
export const withBangla = (hasBangla: boolean): Locale[] => (hasBangla ? ["en", "bn"] : ["en"]);

export async function mediaIndex(ids: (string | null | undefined)[]): Promise<MediaIndex> {
  const want = ids.filter((i): i is string => !!i);
  const rows: Media[] = await sdk.public.media.byIds(want);
  return new Map(rows.map((m) => [m.id, m]));
}

/** The résumé is served at a fixed path once one is uploaded (Phase 7). */
export async function resumeHref(): Promise<string | null> {
  const r = await sdk.public.settings.get("resume");
  return r?.mediaId ? "/pdf/sabbir_hossain_resume.pdf" : null;
}

/** Page flag for guests: only "live" pages render until sign-in lands (Phase 7). */
export async function pageIsLive(key: string): Promise<boolean> {
  const flags = await getFlags();
  return flags[`page.${key}`] === "live";
}

/**
 * How a flagged page responds to a guest (D34): render, a coming-soon page,
 * or 404. The owner's preview arrives with sign-in (Phase 7).
 */
export async function pageAccess(key: string) {
  const flags = await getFlags();
  return FlagService.access(flags[`page.${key}`] ?? "hidden", { isOwner: false });
}

/** site + nav for a page VM. */
export async function base(locale: Locale) {
  return getShell(locale);
}
