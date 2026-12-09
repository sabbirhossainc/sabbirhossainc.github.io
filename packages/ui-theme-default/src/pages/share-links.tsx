"use client";

import type { ShareLinkVM } from "@portfolio/contracts";
import { Button } from "@portfolio/ui/components/button";
import { Link2 } from "lucide-react";
import { toast } from "sonner";
import { external } from "../primitives/external";
import { SocialIcon } from "../primitives/social-icon";

export function ShareLinks({ links }: { links: ShareLinkVM[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-muted-foreground">Share:</span>
      {links.map((l) =>
        l.network === "copy" ? (
          <Button
            key={l.network}
            variant="outline"
            size="sm"
            onClick={() =>
              navigator.clipboard
                .writeText(l.href)
                .then(() => toast.success("Link copied"))
                .catch(() => toast.error("Couldn't copy the link"))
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
