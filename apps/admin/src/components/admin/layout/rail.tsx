import Link from "next/link";
import { useId, type ReactNode } from "react";

/** A titled widget in a page's right rail, with an optional "View all" link. */
export function RailWidget({
  title,
  more,
  children,
}: {
  title: string;
  more?: { href: string; label: string };
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 id={id} className="text-sm font-medium">
          {title}
        </h2>
        {more && (
          <Link href={more.href} className="text-sm text-muted-foreground hover:text-foreground">
            {more.label}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

const fmt = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "UTC",
});

/** Recent events as a vertical timeline: time, then what happened. */
export function Timeline({ items }: { items: { id: string; at: Date; label: ReactNode }[] }) {
  return (
    <ol className="grid gap-3 border-l border-line pl-4">
      {items.map((i) => (
        <li key={i.id} className="relative grid gap-0.5">
          <span
            aria-hidden="true"
            className="absolute top-1.5 -left-[19px] size-1.5 rounded-full bg-faint"
          />
          <time dateTime={i.at.toISOString()} className="text-xs text-faint tabular-nums">
            {fmt.format(i.at)} UTC
          </time>
          <span className="text-sm break-words">{i.label}</span>
        </li>
      ))}
    </ol>
  );
}
