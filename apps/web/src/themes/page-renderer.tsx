import type {
  HeroVM,
  HomePageVM,
  Locale,
  ProfilesVM,
  SectionBlock,
  SectionKey,
} from "@portfolio/contracts";
import type { SectionComponent, Theme } from "@portfolio/contracts/theme";
import type { ComponentType, ReactNode } from "react";
import { type Labels, labels } from "@/server/view-models/labels";
import { themes } from "./registry";

/** Sections that sit in the home page's top band, above the divider. */
const LEAD = new Set<SectionKey>(["hero", "profiles"]);

/** In-page links for the sticky side column: section key → anchor id and label. */
const ANCHORS: Partial<Record<SectionKey, { id: string; label: keyof Labels }>> = {
  about: { id: "about", label: "about" },
  experience: { id: "experience", label: "experience" },
  "featured-projects": { id: "projects", label: "projects" },
  "latest-posts": { id: "writing", label: "writing" },
  contact: { id: "contact", label: "contact" },
  "latest-talks": { id: "talks", label: "talks" },
};

type HeroBlock = Extract<SectionBlock, { key: "hero" }>;
type ProfilesBlock = Extract<SectionBlock, { key: "profiles" }>;

function renderSection(theme: Theme, block: SectionBlock, locale: Locale): ReactNode {
  const Component = themes.section(theme, block.key) as
    SectionComponent<typeof block.key> | undefined;
  if (!Component) return null; // neither the theme nor the default has it: skip
  return <Component key={block.key} vm={block.vm as never} title={block.title} locale={locale} />;
}

function renderHero(
  theme: Theme,
  block: HeroBlock,
  profiles: ProfilesBlock | undefined,
  locale: Locale,
): ReactNode {
  const Component = themes.section(theme, "hero") as ComponentType<{
    vm: HeroVM;
    title: string | null;
    locale: Locale;
    profiles?: ProfilesVM;
  }>;
  return (
    <Component
      key={block.key}
      vm={block.vm}
      title={block.title}
      locale={locale}
      profiles={profiles?.vm}
    />
  );
}

/**
 * Database section list → registry → component(VM). The order and visibility
 * were decided by the database; this only looks components up (open/closed:
 * a new section is registered, not added here).
 */
export function PageRenderer({ vm, theme }: { vm: HomePageVM; theme: Theme }) {
  const lead = vm.sections.filter((b) => LEAD.has(b.key));
  const profiles = lead.find((b): b is ProfilesBlock => b.key === "profiles");
  const body = vm.sections.filter((b) => !LEAD.has(b.key));
  const locale = vm.site.locale;
  const t = labels(locale);
  const toc = body.flatMap((b) => {
    const a = ANCHORS[b.key];
    return a && themes.section(theme, b.key) ? [{ id: a.id, label: t[a.label] }] : [];
  });
  const { HomeLayout } = theme;
  // The default hero shows the profile links itself; without a hero they render on their own.
  const leadContent =
    theme.id === "default" && lead.some((b) => b.key === "hero")
      ? lead.flatMap((b) => {
          if (b.key === "profiles") return [];
          if (b.key === "hero") return [renderHero(theme, b, profiles, locale)];
          return [renderSection(theme, b, locale)];
        })
      : lead.map((b) => renderSection(theme, b, locale));
  return (
    <HomeLayout lead={leadContent} toc={toc} locale={locale}>
      {body.map((b) => renderSection(theme, b, locale))}
    </HomeLayout>
  );
}
