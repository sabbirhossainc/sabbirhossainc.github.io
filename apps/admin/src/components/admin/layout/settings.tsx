import { cn } from "@portfolio/ui/lib/utils";
import { useId, type ReactNode } from "react";

/** A group label over a card of settings rows (brief: settings pages). */
export function SettingsCard({
  title,
  children,
  className,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <section aria-labelledby={title ? id : undefined} className={cn("mb-8 grid gap-2", className)}>
      {title && (
        <h2 id={id} className="text-sm font-medium">
          {title}
        </h2>
      )}
      <div className="rounded-md bg-card ring-1 ring-line">{children}</div>
    </section>
  );
}

/** Label and sentence on the left, the control on the right; stacked when narrow. */
export function SettingsRow({
  label,
  description,
  htmlFor,
  children,
}: {
  label: ReactNode;
  description?: ReactNode;
  htmlFor?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-line px-5 py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="grid min-w-0 gap-0.5">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="text-sm font-medium">
            {label}
          </label>
        ) : (
          <p className="text-sm font-medium">{label}</p>
        )}
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="shrink-0 sm:max-w-[60%]">{children}</div>}
    </div>
  );
}

/** Destructive actions, last on the page, with the consequence spelled out. */
export function DangerZone({
  title = "Danger zone",
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="mb-8 grid gap-2">
      <h2 id={id} className="text-sm font-medium text-danger">
        {title}
      </h2>
      <div className="rounded-md bg-card ring-1 ring-danger-border">{children}</div>
    </section>
  );
}
