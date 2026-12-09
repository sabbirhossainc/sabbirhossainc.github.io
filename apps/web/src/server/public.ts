import "server-only";
import { type Locale, Tags } from "@portfolio/portfolio-sdk";
import { cacheLife, cacheTag } from "next/cache";
import { sdk } from "./container";

/**
 * Cached public readers: decorators over sdk.public. The locale is an
 * argument, so it is part of the cache key. Admin writes invalidate the
 * same tags through the CacheInvalidator port. Phase 5 loaders build view
 * models from these.
 */
export async function getProfile(locale: Locale) {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.profile, Tags.site);
  return sdk.public.profile.get(locale);
}

export async function getExperience(locale: Locale) {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.experience);
  return sdk.public.profile.experience(locale);
}

export async function getFeaturedProjects(locale: Locale) {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.projects);
  return sdk.public.projects.featured(locale);
}

export async function listPosts(locale: Locale, limit = 20, offset = 0) {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.articles);
  return sdk.public.articles.list(locale, { limit, offset });
}

export async function getFlags() {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.flags, Tags.site);
  return sdk.public.flags.all();
}

export async function getSections(page: string) {
  "use cache";
  cacheLife("max");
  cacheTag(Tags.sections, Tags.site);
  return sdk.public.sections.list(page);
}
