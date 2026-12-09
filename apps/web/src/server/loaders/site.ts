import "server-only";
import type { Locale, SeoVM } from "@portfolio/contracts";
import { FlagService, type Media, type SeoDefaults, SeoBuilder } from "@portfolio/portfolio-sdk";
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

export async function seo(locale: Locale, build: (b: SeoBuilder) => SeoBuilder): Promise<SeoVM> {
  return build(new SeoBuilder(await seoDefaults()).locale(locale)).build();
}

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
