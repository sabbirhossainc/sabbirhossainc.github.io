import type { ProfilesVM } from "@portfolio/contracts";
import type { Locale } from "@portfolio/contracts";
import { ui } from "../strings";
import { external } from "../primitives/external";
import { SocialIcon } from "../primitives/social-icon";

export function Profiles({ vm, locale }: { vm: ProfilesVM; title: string | null; locale: Locale }) {
  return (
    <ul aria-label={ui(locale).profiles} className="flex flex-wrap items-center gap-1">
      {vm.links.map((l) => (
        <li key={l.href}>
          <a
            href={l.href}
            {...external}
            aria-label={l.label}
            title={l.label}
            className="inline-flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <SocialIcon platform={l.platform} className="size-[18px]" />
          </a>
        </li>
      ))}
    </ul>
  );
}
