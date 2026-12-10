import type { AboutVM } from "@portfolio/contracts";
import type { Locale } from "@portfolio/contracts";
import { ui } from "../strings";
import { Reveal } from "../primitives/reveal";
import { Section } from "../primitives/section";

/** bodyMd here is short plain paragraphs (no Markdown syntax needed). */
export function About({
  vm,
  title,
  locale,
}: {
  vm: AboutVM;
  title: string | null;
  locale: Locale;
}) {
  const paragraphs = vm.bodyMd.split(/\n{2,}/).filter(Boolean);
  return (
    <Section id="about" title={title ?? ui(locale).sectionAbout}>
      <Reveal className="flex max-w-prose flex-col gap-4 text-pretty">
        {paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </Reveal>
    </Section>
  );
}
