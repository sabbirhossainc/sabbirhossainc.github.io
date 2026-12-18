import type { ExperienceItemVM } from "@portfolio/contracts";
import { Badge } from "@portfolio/ui/components/badge";
import { BorderBeam } from "@portfolio/ui/components/border-beam";
import { cn } from "@portfolio/ui/lib/utils";
import type { Locale } from "@portfolio/contracts";
import { ui, type Ui } from "../strings";
import { external } from "../primitives/external";
import { Reveal } from "../primitives/reveal";
import { Section } from "../primitives/section";

const kindLabel = (t: Ui, kind: ExperienceItemVM["kind"]) =>
  kind === "internship" ? t.internship : kind === "freelance" ? t.freelance : undefined;

/**
 * Timeline. The current role gets a Border Beam; internships a quiet badge;
 * a career gap is a dashed row with its note (D35).
 */
export function Experience({
  vm,
  title,
  locale,
}: {
  vm: ExperienceItemVM[];
  title: string | null;
  locale: Locale;
}) {
  const t = ui(locale);
  return (
    <Section id="experience" title={title ?? t.sectionExperience}>
      <ol className="flex flex-col gap-3">
        {vm.map((e, i) => (
          <li key={e.id} data-kind={e.kind}>
            <Reveal index={i}>
              {e.kind === "career_gap" ? <Gap item={e} t={t} /> : <Role item={e} t={t} />}
            </Reveal>
          </li>
        ))}
      </ol>
    </Section>
  );
}

function Gap({ item, t }: { item: ExperienceItemVM; t: Ui }) {
  return (
    <div
      lang={item.lang}
      className="glass-frost relative grid gap-1 rounded-lg border border-dashed bg-surface-glass px-4 py-3 backdrop-blur-[32px] text-sm text-muted-foreground sm:grid-cols-[10rem_1fr] sm:gap-4"
    >
      <p className="font-mono text-xs uppercase tracking-wide">{item.period}</p>
      <p>{item.note ?? t.careerBreak}</p>
    </div>
  );
}

function Role({ item, t }: { item: ExperienceItemVM; t: Ui }) {
  const kind = kindLabel(t, item.kind);
  const company = item.url ? (
    <a href={item.url} {...external} className="hover:text-primary">
      {item.company}
    </a>
  ) : (
    item.company
  );
  return (
    <article
      lang={item.lang}
      className={cn(
        "glass-card glass-frost relative grid [--glass-blur:32px] gap-2 rounded-lg border px-4 py-4 sm:grid-cols-[10rem_1fr] sm:gap-4",
        item.current && "border-primary/40 bg-card",
      )}
    >
      {item.current ? <BorderBeam size={80} duration={9} inset={2} /> : null}
      <p className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
        {item.period}
      </p>
      <div className="flex flex-col gap-2">
        <h3 className="font-heading text-base font-semibold leading-6">
          {item.role}
          {item.company ? <span className="text-muted-foreground"> · {company}</span> : null}
        </h3>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {item.location ? <span>{item.location}</span> : null}
          {kind ? <Badge variant="outline">{kind}</Badge> : null}
          {item.current ? <Badge>{t.now}</Badge> : null}
        </div>
        {item.bullets.length > 0 ? (
          <ul className="flex list-disc flex-col gap-1 pl-4 text-sm">
            {item.bullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        ) : null}
        {item.note ? <p className="text-sm text-muted-foreground">{item.note}</p> : null}
      </div>
    </article>
  );
}
