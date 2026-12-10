import type { ProjectPageVM } from "@portfolio/contracts";
import { Badge } from "@portfolio/ui/components/badge";
import { RenderedHtml } from "../primitives/markdown";
import { PageFrame, Toc } from "../primitives/page";
import { ui } from "../strings";
import { ProjectLinks } from "../sections/project-card";

/** Case study. Without a written body it still shows the summary, stack and links. */
export function ProjectPage({ vm }: { vm: ProjectPageVM }) {
  const p = vm.project;
  const locale = vm.site.locale;
  const t = ui(locale);
  return (
    <PageFrame
      title={<span lang={p.lang}>{p.title}</span>}
      back={{ href: vm.backHref, label: t.allProjects }}
      meta={[p.year, vm.stars > 0 ? `★ ${vm.stars}` : null].filter(Boolean).join(" · ")}
      lede={<span lang={p.lang}>{p.summary}</span>}
      aside={<Toc items={vm.toc} locale={locale} />}
    >
      <div className="mb-8 flex flex-col gap-4">
        <ProjectLinks {...p} locale={locale} />
        {p.stack.length > 0 ? (
          <ul aria-label={t.builtWith} className="flex flex-wrap gap-1.5">
            {p.stack.map((s) => (
              <li key={s}>
                <Badge variant="secondary">{s}</Badge>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {p.cover ? (
        // A plain img keeps the theme free of next/image config.
        <img
          src={p.cover.src}
          alt={p.cover.alt}
          width={p.cover.width ?? undefined}
          height={p.cover.height ?? undefined}
          className="mb-8 rounded-lg border"
        />
      ) : null}
      {vm.bodyHtml ? (
        <RenderedHtml html={vm.bodyHtml} />
      ) : (
        <p className="text-muted-foreground">{t.writeupSoon}</p>
      )}
    </PageFrame>
  );
}
