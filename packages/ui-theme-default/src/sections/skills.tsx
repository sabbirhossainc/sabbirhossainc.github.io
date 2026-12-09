import type { SkillGroupVM } from "@portfolio/contracts";
import { Badge } from "@portfolio/ui/components/badge";
import { Reveal } from "../primitives/reveal";
import { Section } from "../primitives/section";

/** Grouped chips; no percentage bars. */
export function Skills({ vm, title }: { vm: SkillGroupVM[]; title: string | null }) {
  return (
    <Section id="skills" title={title ?? "Skills"}>
      <div className="flex flex-col gap-5">
        {vm.map((g, i) => (
          <Reveal key={g.id} index={i}>
            <h3 className="mb-2 font-heading text-sm font-semibold">{g.name}</h3>
            <ul className="flex flex-wrap gap-1.5">
              {g.skills.map((s) => (
                <li key={s}>
                  <Badge variant="secondary" className="font-heading">
                    {s}
                  </Badge>
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
