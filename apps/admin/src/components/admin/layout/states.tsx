import { CircleAlert, Info } from "lucide-react";
import type { ReactNode } from "react";

/**
 * What an empty region shows (spec admin-shell): what is missing, what makes it
 * appear, and the next step. Same place and similar size as the content.
 */
export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      data-slot="empty-state"
      className="grid justify-items-center gap-2 rounded-md px-6 py-12 text-center ring-1 ring-line"
    >
      <Info aria-hidden="true" className="size-4 text-faint" />
      <p className="font-medium">{title}</p>
      {children && <p className="max-w-prose text-sm text-muted-foreground">{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** A region that failed to load: a plain sentence and a way to try again. */
export function ErrorState({
  title,
  children,
  retryHref,
}: {
  title: string;
  children?: ReactNode;
  retryHref?: string;
}) {
  return (
    <div
      data-slot="error-state"
      role="alert"
      className="grid justify-items-center gap-2 rounded-md px-6 py-12 text-center ring-1 ring-danger-border"
    >
      <CircleAlert aria-hidden="true" className="size-4 text-danger" />
      <p className="font-medium">{title}</p>
      {children && <p className="max-w-prose text-sm text-muted-foreground">{children}</p>}
      {retryHref && (
        <a
          href={retryHref}
          className="mt-2 text-sm text-text-accent underline-offset-4 hover:underline"
        >
          Try again
        </a>
      )}
    </div>
  );
}
