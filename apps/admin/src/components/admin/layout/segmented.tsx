import { cn } from "@portfolio/ui/lib/utils";
import Link from "next/link";

/**
 * A segmented control made of links, so each choice is its own URL (brief:
 * filter state lives in the URL). The current one carries aria-current.
 */
export function SegmentedLinks({
  label,
  items,
  current,
  currentValue = "page",
  className,
}: {
  label: string;
  items: { value: string; label: string; href: string; lang?: string }[];
  current: string;
  /** aria-current's value: "page" for views of one page, "true" for filters. */
  currentValue?: "page" | "true";
  className?: string;
}) {
  return (
    <nav
      aria-label={label}
      className={cn("inline-flex max-w-full overflow-x-auto rounded-md bg-raised p-0.5", className)}
    >
      {items.map((i) => (
        <Link
          key={i.value}
          href={i.href}
          lang={i.lang}
          aria-current={i.value === current ? currentValue : undefined}
          className="inline-flex h-6 shrink-0 items-center rounded-[5px] px-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground hover:text-foreground aria-[current]:bg-background aria-[current]:text-foreground aria-[current]:shadow-raised"
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
