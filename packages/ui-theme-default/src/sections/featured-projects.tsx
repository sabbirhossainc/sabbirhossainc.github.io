import type { ProjectCardVM } from "@portfolio/contracts";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Locale } from "@portfolio/contracts";
import { localePath } from "../primitives/paths";
import { ui } from "../strings";
import { Reveal } from "../primitives/reveal";
import { Section } from "../primitives/section";
import { bentoGrid, bentoSpan, ProjectCard } from "./project-card";

/** Featured projects: one per row in the home column, the bento where there is room. */
export function FeaturedProjects({
  vm,
  title,
  locale,
}: {
  vm: ProjectCardVM[];
  title: string | null;
  locale: Locale;
}) {
  const t = ui(locale);
  const archive = localePath(locale, "/projects#archive");
  return (
    <Section id="projects" title={title ?? t.sectionProjects}>
      <div className="@container">
        <div className={bentoGrid}>
          {vm.map((p, i) => (
            <Reveal key={p.slug} index={i} className={bentoSpan(p.size)}>
              <ProjectCard vm={p} locale={locale} className="h-full" />
            </Reveal>
          ))}
        </div>
      </div>
      <Link
        href={archive}
        className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        {t.projectArchive} <ArrowRight aria-hidden className="size-3.5" />
      </Link>
    </Section>
  );
}
