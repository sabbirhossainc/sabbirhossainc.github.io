import { cn } from "@portfolio/ui/lib/utils";
import { useId, type ReactNode } from "react";

/** A titled block of a page: title, optional sentence, actions, then content. */
export function Section({
  title,
  description,
  actions,
  children,
  className,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={cn("mb-10 grid gap-3", className)}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-0.5">
          <h2 id={id} className="text-lg font-medium">
            {title}
          </h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-1.5">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

/** A card on layer one with a hairline edge. */
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div data-slot="admin-card" className={cn("rounded-md bg-card ring-1 ring-line", className)}>
      {children}
    </div>
  );
}
