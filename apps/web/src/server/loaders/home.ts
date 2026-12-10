import "server-only";
import { HomePageVM, type Locale, type SectionBlock, type SectionKey } from "@portfolio/contracts";
import { BlockRegistry, PageBuilder, Tags } from "@portfolio/portfolio-sdk";
import { cacheLife, cacheTag } from "next/cache";
import { sdk } from "../container";
import { getFlags, getSections, listPosts } from "../public";
import { talkVM, videoVM } from "../view-models/growth";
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
import { base, mediaIndex, resumeHref, seo, withBangla } from "./site";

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
  "home.videos_en": "videos-en",
  "home.videos_bn": "videos-bn",
  "home.articles": "external-articles",
  "home.talks": "latest-talks",
};

/**
 * The home page as one parsed view model. Sections come from the database,
 * already ordered and filtered for visibility; PageBuilder drops empty ones
 * and keys with no resolver. The growth blocks (videos, external articles,
 * talks) are hidden sections at launch; the owner switches them on.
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
    Tags.flags,
    Tags.videos,
    Tags.talks,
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
    flags,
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
    getFlags(),
  ]);
  const media = await mediaIndex([profile.avatarId, ...featured.map((p) => p.coverId)]);
  const t = labels(locale);
  const current = currentRole(experience);
  const links = socials.map(socialVM);
  const bnProfile = locale === "bn" ? profile : await sdk.public.profile.get("bn");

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

  // Growth blocks read lazily, so a hidden section costs no query.
  const recentVideos = async (l: Locale) =>
    (await sdk.public.growth.videos(l)).slice(0, 4).map((v) => videoVM(v, locale));
  registry
    .register("home.videos_en", () => recentVideos("en"))
    .register("home.videos_bn", () => recentVideos("bn"))
    .register("home.articles", async () => {
      const page = await listPosts(locale, 20, 0);
      return page.items
        .filter((a) => a.source === "external")
        .slice(0, 4)
        .map((a) => articleCardVM(a, locale));
    })
    .register("home.talks", async () => {
      // The block links to /talks, so it shows only while that page is live.
      if (flags["page.talks"] !== "live") return null;
      const talks = (await sdk.public.growth.talks()).slice(0, 3);
      const videos = new Map(
        (
          await sdk.public.growth.videosByIds(
            talks.map((x) => x.videoId).filter((i): i is string => !!i),
          )
        ).map((v) => [v.id, v]),
      );
      return talks.map((x) => talkVM(x, videos, locale));
    });

  const blocks = await new PageBuilder(registry).build(sections, { locale, isOwner: false });
  const sectionBlocks = blocks.map(
    (b) => ({ key: KEYS[b.key]!, title: b.title, vm: b.data }) as SectionBlock,
  );

  return HomePageVM.parse({
    ...shell,
    seo: await seo(
      locale,
      (s) =>
        s.type("profile").person({
          name: profile.name,
          jobTitle: profile.headline,
          sameAs: socials.map((l) => l.url),
          worksFor: current?.company ?? null,
        }),
      { translated: withBangla(!bnProfile.fallback), fallback: profile.fallback },
    ),
    sections: sectionBlocks,
  });
}
