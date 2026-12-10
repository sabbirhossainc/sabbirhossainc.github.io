import type { KnownForVM } from "@portfolio/contracts";
import type { Locale } from "@portfolio/contracts";
import { ui } from "../strings";
import { Reveal } from "../primitives/reveal";
import { Section } from "../primitives/section";

export function KnownFor({
  vm,
  title,
  locale,
}: {
  vm: KnownForVM;
  title: string | null;
  locale: Locale;
}) {
  return (
    <Section id="known-for" title={title ?? ui(locale).sectionKnownFor}>
      <ul className="flex flex-col gap-3">
        {vm.items.map((item, i) => (
          <li key={item} className="border-l-2 border-highlight pl-4">
            <Reveal index={i}>{item}</Reveal>
          </li>
        ))}
      </ul>
    </Section>
  );
}
