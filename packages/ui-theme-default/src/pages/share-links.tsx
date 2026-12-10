"use client";

import type { Locale, ShareLinkVM } from "@portfolio/contracts";
import { Button } from "@portfolio/ui/components/button";
import { Link2 } from "lucide-react";
import { toast } from "sonner";
import { external } from "../primitives/external";
import { SocialIcon } from "../primitives/social-icon";
import { ui } from "../strings";

export function ShareLinks({ links, locale }: { links: ShareLinkVM[]; locale: Locale }) {
  const t = ui(locale);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-muted-foreground">{t.share}</span>
      {links.map((l) =>
        l.network === "copy" ? (
          <Button
            key={l.network}
            variant="outline"
            size="sm"
            onClick={() =>
              navigator.clipboard
                .writeText(l.href)
                .then(() => toast.success(t.linkCopied))
                .catch(() => toast.error(t.copyFailed))
            }
          >
            <Link2 aria-hidden /> {l.label}
          </Button>
        ) : (
          <Button key={l.network} asChild variant="outline" size="sm">
            <a href={l.href} {...external}>
              <SocialIcon platform={l.network} /> {l.label}
            </a>
          </Button>
        ),
      )}
    </div>
  );
}
