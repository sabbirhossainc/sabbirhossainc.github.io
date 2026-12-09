import type { HomePageVM, SectionBlock, SectionKey } from "@portfolio/contracts";
import type { SectionComponent, Theme } from "@portfolio/contracts/theme";
import type { ReactNode } from "react";
import { themes } from "./registry";

/** Sections that sit in the home page's sticky left column. */
const LEAD = new Set<SectionKey>(["hero", "profiles"]);

/** In-page links for the left column: section key → anchor id and label. */
const ANCHORS: Partial<Record<SectionKey, { id: string; label: string }>> = {
  about: { id: "about", label: "About" },
  experience: { id: "experience", label: "Experience" },
  "featured-projects": { id: "projects", label: "Projects" },
  "latest-posts": { id: "writing", label: "Writing" },
  contact: { id: "contact", label: "Contact" },
  "latest-talks": { id: "talks", label: "Talks" },
};

function renderSection(theme: Theme, block: SectionBlock): ReactNode {
  const Component = themes.section(theme, block.key) as
    SectionComponent<typeof block.key> | undefined;
  if (!Component) return null; // neither the theme nor the default has it: skip
  return <Component key={block.key} vm={block.vm as never} title={block.title} />;
}

/**
 * Database section list → registry → component(VM). The order and visibility
 * were decided by the database; this only looks components up (open/closed:
 * a new section is registered, not added here).
 */
export function PageRenderer({ vm, theme }: { vm: HomePageVM; theme: Theme }) {
  const lead = vm.sections.filter((b) => LEAD.has(b.key));
  const body = vm.sections.filter((b) => !LEAD.has(b.key));
  const toc = body.flatMap((b) => {
    const a = ANCHORS[b.key];
    return a && themes.section(theme, b.key) ? [a] : [];
  });
  const { HomeLayout } = theme;
  return (
    <HomeLayout lead={lead.map((b) => renderSection(theme, b))} toc={toc}>
      {body.map((b) => renderSection(theme, b))}
    </HomeLayout>
  );
}
