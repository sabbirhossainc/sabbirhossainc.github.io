import type { ProjectsPageVM } from "@portfolio/contracts";
import { Badge } from "@portfolio/ui/components/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@portfolio/ui/components/table";
import Link from "next/link";
import { PageFrame } from "../primitives/page";
import { Section } from "../primitives/section";
import { ProjectCard, ProjectLinks } from "../sections/project-card";

/** Featured case studies, then the archive table of everything else. */
export function ProjectsPage({ vm }: { vm: ProjectsPageVM }) {
  return (
    <PageFrame
      wide
      title="Projects"
      lede="Case studies for the featured five, and an archive of everything else."
    >
      {vm.featured.length > 0 ? (
        <Section id="featured" title="Featured">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
            {vm.featured.map((p) => (
              <ProjectCard
                key={p.slug}
                vm={p}
                className={p.size === "large" ? "sm:col-span-3" : "sm:col-span-2"}
              />
            ))}
          </div>
        </Section>
      ) : null}
      <Section id="archive" title="Archive">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">Year</TableHead>
              <TableHead>Project</TableHead>
              <TableHead className="hidden md:table-cell">Built with</TableHead>
              <TableHead>Links</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {vm.archive.map((r) => (
              <TableRow key={r.slug} className="align-top">
                <TableCell className="text-muted-foreground">{r.year ?? "—"}</TableCell>
                <TableCell className="whitespace-normal">
                  <p className="font-heading font-semibold">
                    {r.href ? (
                      <Link href={r.href} className="hover:text-primary">
                        {r.title}
                      </Link>
                    ) : (
                      r.title
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground">{r.summary}</p>
                </TableCell>
                <TableCell className="hidden whitespace-normal md:table-cell">
                  <ul className="flex flex-wrap gap-1">
                    {r.stack.map((s) => (
                      <li key={s}>
                        <Badge variant="secondary">{s}</Badge>
                      </li>
                    ))}
                  </ul>
                </TableCell>
                <TableCell className="whitespace-normal">
                  <ProjectLinks {...r} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
    </PageFrame>
  );
}
