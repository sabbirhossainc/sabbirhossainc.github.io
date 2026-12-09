import "server-only";
import { HomePageVM, type Locale, type SectionBlock, type SectionKey } from "@portfolio/contracts";
import { BlockRegistry, PageBuilder, Tags } from "@portfolio/portfolio-sdk";
import { cacheLife, cacheTag } from "next/cache";
import { sdk } from "../container";
import { getSections, listPosts } from "../public";
import { labels, localePath } from "../view-models/labels";
import {
  articleCardVM,
  currentRole,
  educationVM,
  experienceVM,
  heroVM,
  projectCardVM,
  skillGroupVM,
  socialVM,
} from "../view-models/map";
import { base, mediaIndex, resumeHref, seo } from "./site";

/** Database section keys → contract section keys. */
const KEYS: Record<string, SectionKey> = {
  "home.hero": "hero",
  "home.known_for": "known-for",
  "home.profiles": "profiles",
  "home.about": "about",
  "home.experience": "experience",
  "home.projects": "featured-projects",
  "home.posts": "latest-posts",
  "home.skills": "skills",
  "home.education": "education",
  "home.contact": "contact",
};

/**
 * The home page as one parsed view model. Sections come from the database,
 * already ordered and filtered for visibility; PageBuilder drops empty ones
 * and keys with no resolver (videos, talks… until Phase 6).
 */
export async function getHomePage(locale: Locale): Promise<HomePageVM> {
  "use cache";
  cacheLife("max");
  cacheTag(
    Tags.site,
    Tags.sections,
    Tags.profile,
    Tags.socials,
    Tags.experience,
    Tags.education,
    Tags.skills,
    Tags.projects,
    Tags.articles,
    Tags.settings,
    Tags.media,
  );

  const [
    shell,
    sections,
    profile,
    socials,
    experience,
    education,
    skills,
    featured,
    posts,
    resume,
  ] = await Promise.all([
    base(locale),
    getSections("/"),
    sdk.public.profile.get(locale),
    sdk.public.profile.socialLinks(),
    sdk.public.profile.experience(locale),
    sdk.public.profile.education(locale),
    sdk.public.profile.skills(locale),
    sdk.public.projects.featured(locale),
    listPosts(locale, 3),
    resumeHref(),
  ]);
  const media = await mediaIndex([profile.avatarId, ...featured.map((p) => p.coverId)]);
  const t = labels(locale);
  const current = currentRole(experience);
  const links = socials.map(socialVM);

  const registry = new BlockRegistry()
    .register("home.hero", async () => heroVM(profile, current, media, resume, locale))
    .register("home.known_for", async () =>
      profile.knownFor.length ? { items: profile.knownFor } : null,
    )
    .register("home.profiles", async () => (links.length ? { links } : null))
    .register("home.about", async () => (profile.bioMd.trim() ? { bodyMd: profile.bioMd } : null))
    .register("home.experience", async () => experience.map((e) => experienceVM(e, locale)))
    .register("home.projects", async () => featured.map((p) => projectCardVM(p, media, locale)))
    .register("home.posts", async () => posts.items.map((a) => articleCardVM(a, locale)))
    .register("home.skills", async () => skills.map(skillGroupVM).filter((g) => g.skills.length))
    .register("home.education", async () => education.map((e) => educationVM(e, locale)))
    .register("home.contact", async () => ({
      heading: t.contactHeading,
      href: localePath(locale, "/contact"),
      links: links.filter((l) => l.platform === "linkedin"),
    }));

  const blocks = await new PageBuilder(registry).build(sections, { locale, isOwner: false });
  const sectionBlocks = blocks.map(
    (b) => ({ key: KEYS[b.key]!, title: b.title, vm: b.data }) as SectionBlock,
  );

  return HomePageVM.parse({
    ...shell,
    seo: await seo(locale, (s) =>
      s.type("profile").person({
        name: profile.name,
        jobTitle: profile.headline,
        sameAs: socials.map((l) => l.url),
        worksFor: current?.company ?? null,
      }),
    ),
    sections: sectionBlocks,
  });
}
