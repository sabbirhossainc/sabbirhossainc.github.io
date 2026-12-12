import type { ProfilesVM } from "@portfolio/contracts";
import type { Locale } from "@portfolio/contracts";
import { cn } from "@portfolio/ui/lib/utils";
import { ui } from "../strings";
import { external } from "../primitives/external";
import { SocialIcon } from "../primitives/social-icon";

export function Profiles({
  vm,
  locale,
  className,
}: {
  vm: ProfilesVM;
  title: string | null;
  locale: Locale;
  className?: string;
}) {
  return (
    <ul
      aria-label={ui(locale).profiles}
      className={cn("flex flex-wrap items-center gap-1", className)}
    >
      {vm.links.map((l) => (
        <li key={l.href}>
          <a
            href={l.href}
            {...external}
            aria-label={l.label}
            title={l.label}
            className="inline-flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:primary-foreground hover:border-accent focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
          >
            <SocialIcon platform={l.platform} className="size-4.5" />
          </a>
        </li>
      ))}
    </ul>
  );
}
