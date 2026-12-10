import type { HomePageVM, Locale, SectionBlock, SectionKey } from "@portfolio/contracts";
import type { SectionComponent, Theme } from "@portfolio/contracts/theme";
import type { ReactNode } from "react";
import { type Labels, labels } from "@/server/view-models/labels";
import { themes } from "./registry";

/** Sections that sit in the home page's sticky left column. */
const LEAD = new Set<SectionKey>(["hero", "profiles"]);

/** In-page links for the left column: section key → anchor id and label. */
const ANCHORS: Partial<Record<SectionKey, { id: string; label: keyof Labels }>> = {
  about: { id: "about", label: "about" },
  experience: { id: "experience", label: "experience" },
  "featured-projects": { id: "projects", label: "projects" },
  "latest-posts": { id: "writing", label: "writing" },
  contact: { id: "contact", label: "contact" },
  "latest-talks": { id: "talks", label: "talks" },
};

function renderSection(theme: Theme, block: SectionBlock, locale: Locale): ReactNode {
  const Component = themes.section(theme, block.key) as
    SectionComponent<typeof block.key> | undefined;
  if (!Component) return null; // neither the theme nor the default has it: skip
  return <Component key={block.key} vm={block.vm as never} title={block.title} locale={locale} />;
}

/**
 * Database section list → registry → component(VM). The order and visibility
 * were decided by the database; this only looks components up (open/closed:
 * a new section is registered, not added here).
 */
export function PageRenderer({ vm, theme }: { vm: HomePageVM; theme: Theme }) {
  const lead = vm.sections.filter((b) => LEAD.has(b.key));
  const body = vm.sections.filter((b) => !LEAD.has(b.key));
  const locale = vm.site.locale;
  const t = labels(locale);
  const toc = body.flatMap((b) => {
    const a = ANCHORS[b.key];
    return a && themes.section(theme, b.key) ? [{ id: a.id, label: t[a.label] }] : [];
  });
  const { HomeLayout } = theme;
  return (
    <HomeLayout lead={lead.map((b) => renderSection(theme, b, locale))} toc={toc} locale={locale}>
      {body.map((b) => renderSection(theme, b, locale))}
    </HomeLayout>
  );
}
