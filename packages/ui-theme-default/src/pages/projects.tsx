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
import { num, ui } from "../strings";
import { ProjectCard, ProjectLinks } from "../sections/project-card";

/** Featured case studies, then the archive table of everything else. */
export function ProjectsPage({ vm }: { vm: ProjectsPageVM }) {
  const locale = vm.site.locale;
  const t = ui(locale);
  return (
    <PageFrame wide title={t.projects} lede={t.projectsLede}>
      {vm.featured.length > 0 ? (
        <Section id="featured" title={t.featured}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
            {vm.featured.map((p) => (
              <ProjectCard
                key={p.slug}
                vm={p}
                locale={locale}
                className={p.size === "large" ? "sm:col-span-3" : "sm:col-span-2"}
              />
            ))}
          </div>
        </Section>
      ) : null}
      <Section id="archive" title={t.archive}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">{t.year}</TableHead>
              <TableHead>{t.project}</TableHead>
              <TableHead className="hidden md:table-cell">{t.builtWith}</TableHead>
              <TableHead>{t.links}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {vm.archive.map((r) => (
              <TableRow key={r.slug} className="align-top">
                <TableCell className="text-muted-foreground">
                  {r.year ? num(locale, r.year).replace(/[,٬]/g, "") : "—"}
                </TableCell>
                <TableCell lang={r.lang} className="whitespace-normal">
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
                  <ProjectLinks {...r} locale={locale} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
    </PageFrame>
  );
}
