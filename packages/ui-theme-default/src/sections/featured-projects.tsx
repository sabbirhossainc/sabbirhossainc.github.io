import type { ProjectCardVM } from "@portfolio/contracts";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Reveal } from "../primitives/reveal";
import { Section } from "../primitives/section";
import { ProjectCard } from "./project-card";

/** Bento of five: two large tiles over three small ones; one column on phones. */
export function FeaturedProjects({ vm, title }: { vm: ProjectCardVM[]; title: string | null }) {
  const archive = vm[0]?.href.replace(/\/[^/]+$/, "") ?? "/projects";
  return (
    <Section id="projects" title={title ?? "Featured projects"}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
        {vm.map((p, i) => (
          <Reveal
            key={p.slug}
            index={i}
            className={p.size === "large" ? "sm:col-span-3" : "sm:col-span-2"}
          >
            <ProjectCard vm={p} className="h-full" />
          </Reveal>
        ))}
      </div>
      <Link
        href={archive}
        className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        Project archive <ArrowRight aria-hidden className="size-3.5" />
      </Link>
    </Section>
  );
}
