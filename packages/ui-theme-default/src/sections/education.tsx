import type { EducationVM } from "@portfolio/contracts";
import type { Locale } from "@portfolio/contracts";
import { ui } from "../strings";
import { external } from "../primitives/external";
import { Reveal } from "../primitives/reveal";
import { Section } from "../primitives/section";

export function Education({
  vm,
  title,
  locale,
}: {
  vm: EducationVM[];
  title: string | null;
  locale: Locale;
}) {
  const t = ui(locale);
  const degrees = vm.filter((e) => e.kind === "degree");
  const certs = vm.filter((e) => e.kind === "certification");
  return (
    <Section id="education" title={title ?? t.sectionEducation}>
      <div className="flex flex-col gap-6">
        {[degrees, certs].map((list, li) =>
          list.length ? (
            <ul key={li} className="flex flex-col gap-3">
              {li === 1 ? (
                <li className="text-xs uppercase tracking-wide text-muted-foreground">
                  {t.certifications}
                </li>
              ) : null}
              {list.map((e, i) => (
                <li key={e.id}>
                  <Reveal
                    index={i}
                    lang={e.lang}
                    className="grid gap-1 sm:grid-cols-[10rem_1fr] sm:gap-4"
                  >
                    <p className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
                      {e.period}
                    </p>
                    <div>
                      <h3 className="font-heading text-base font-semibold leading-6">
                        {e.url ? (
                          <a href={e.url} {...external} className="hover:text-primary">
                            {e.title}
                          </a>
                        ) : (
                          e.title
                        )}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {e.org}
                        {e.cgpa ? ` · ${t.cgpa(e.cgpa)}` : null}
                      </p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ul>
          ) : null,
        )}
      </div>
    </Section>
  );
}
