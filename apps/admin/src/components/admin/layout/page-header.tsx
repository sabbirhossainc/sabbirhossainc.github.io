import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Every page's opening (spec admin-shell): title with an optional count, one
 * sentence of description, actions on the right that wrap below when narrow.
 */
export function PageHeader({
  title,
  count,
  description,
  actions,
  back,
}: {
  title: string;
  count?: number;
  description?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header data-slot="page-header" className="mb-8 grid gap-1">
      {back && (
        <Link
          href={back.href}
          className="mb-2 justify-self-start text-sm text-muted-foreground hover:text-foreground"
        >
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h1 className="flex min-w-0 items-baseline gap-2 font-heading text-lg font-medium">
          <span className="min-w-0">{title}</span>
          {count !== undefined && (
            <span data-slot="page-count" className="font-normal text-muted-foreground tabular-nums">
              {count}
            </span>
          )}
        </h1>
        {actions && <div className="flex flex-wrap items-center gap-1.5">{actions}</div>}
      </div>
      {description && (
        <p data-slot="page-description" className="max-w-prose text-sm text-muted-foreground">
          {description}
        </p>
      )}
    </header>
  );
}
