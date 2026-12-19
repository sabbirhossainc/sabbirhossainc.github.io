import { cn } from "@portfolio/ui/lib/utils";
import type { ReactNode } from "react";

export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

const TEXT: Record<StatusTone, string> = {
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  info: "text-info",
  neutral: "text-muted-foreground",
};

const DOT: Record<StatusTone, string> = {
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
  neutral: "bg-faint",
};

const BOX: Record<StatusTone, string> = {
  success: "border-success-border bg-success-bg text-success",
  warning: "border-warning-border bg-warning-bg text-warning",
  danger: "border-danger-border bg-danger-bg text-danger",
  info: "border-info-border bg-info-bg text-info",
  neutral: "border-line bg-muted text-muted-foreground",
};

/**
 * A status as a dot plus words. The words carry the meaning; the colour only
 * repeats it (spec admin-appearance: status colours).
 */
export function StatusBadge({
  tone,
  children,
  className,
}: {
  tone: StatusTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      data-status={tone}
      className={cn("inline-flex items-center gap-1.5 text-sm", TEXT[tone], className)}
    >
      <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", DOT[tone])} />
      {children}
    </span>
  );
}

/** A short alert in a state's colours: a sentence, and a link to act on it. */
export function StatusCallout({
  tone,
  children,
  className,
}: {
  tone: Exclude<StatusTone, "neutral">;
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      role="alert"
      data-status={tone}
      className={cn("rounded-md border px-3 py-2 text-sm", BOX[tone], className)}
    >
      {children}
    </p>
  );
}
