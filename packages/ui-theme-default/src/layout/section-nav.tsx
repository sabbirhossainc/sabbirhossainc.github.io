"use client";

import type { Locale } from "@portfolio/contracts";
import { cn } from "@portfolio/ui/lib/utils";
import { ui } from "../strings";
import { useEffect, useState } from "react";

/** Left-column links whose indicator line grows on the section in view. */
export function SectionNav({
  items,
  locale,
}: {
  items: { id: string; label: string }[];
  locale: Locale;
}) {
  const [active, setActive] = useState(items[0]?.id ?? "");
  useEffect(() => {
    const els = items
      .map((i) => document.getElementById(i.id))
      .filter((e): e is HTMLElement => e !== null);
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActive(top.target.id);
      },
      { rootMargin: "-20% 0px -60% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [items]);
  return (
    <nav aria-label={ui(locale).onThisPage} className="hidden lg:block">
      <ul className="flex flex-col gap-1">
        {items.map((i) => {
          const on = i.id === active;
          return (
            <li key={i.id}>
              <a
                href={`#${i.id}`}
                aria-current={on ? "true" : undefined}
                className={cn(
                  "group flex items-center gap-4 py-2 text-xs font-semibold uppercase tracking-widest",
                  on ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "h-px bg-current transition-all motion-reduce:transition-none",
                    on ? "w-16" : "w-8 group-hover:w-16",
                  )}
                />
                {i.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
