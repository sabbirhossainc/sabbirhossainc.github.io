import type { KnownForVM } from "@portfolio/contracts";
import { Reveal } from "../primitives/reveal";
import { Section } from "../primitives/section";

export function KnownFor({ vm, title }: { vm: KnownForVM; title: string | null }) {
  return (
    <Section id="known-for" title={title ?? "Known for"}>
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
