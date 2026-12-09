import type { AboutVM } from "@portfolio/contracts";
import { Reveal } from "../primitives/reveal";
import { Section } from "../primitives/section";

/** bodyMd here is short plain paragraphs (no Markdown syntax needed). */
export function About({ vm, title }: { vm: AboutVM; title: string | null }) {
  const paragraphs = vm.bodyMd.split(/\n{2,}/).filter(Boolean);
  return (
    <Section id="about" title={title ?? "About"}>
      <Reveal className="flex max-w-prose flex-col gap-4 text-pretty">
        {paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </Reveal>
    </Section>
  );
}
