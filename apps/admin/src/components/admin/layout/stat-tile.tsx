import { cn } from "@portfolio/ui/lib/utils";
import Link from "next/link";
import type { ReactNode } from "react";

/** A row of stat tiles as a definition list. */
export function StatTiles({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={cn("grid gap-3", className)}>{children}</dl>;
}

/**
 * One number with its label. With an href the label is the link and its
 * ::after covers the tile, so the whole tile is clickable (a link can't wrap
 * dt/dd).
 */
export function StatTile({
  label,
  value,
  href,
}: {
  label: string;
  value: ReactNode;
  href?: string;
}) {
  return (
    <div
      data-slot="stat-tile"
      className={cn(
        "relative grid gap-2 rounded-md bg-card p-4 ring-1 ring-line",
        href && "hover:bg-raised focus-within:ring-line-strong",
      )}
    >
      <dt className="text-xs text-faint">
        {href ? (
          <Link href={href} className="after:absolute after:inset-0 after:rounded-md">
            {label}
          </Link>
        ) : (
          label
        )}
      </dt>
      <dd className="text-2xl font-medium tabular-nums">{value}</dd>
    </div>
  );
}
