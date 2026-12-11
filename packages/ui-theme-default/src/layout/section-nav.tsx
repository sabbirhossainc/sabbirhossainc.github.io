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
    // Scroll-spy: the active section is the last one whose top has passed a
    // trigger line 30% down the viewport. An IntersectionObserver band can't
    // do this for the last section: a short Contact never reaches the band
    // because the page runs out of scroll first. So at the very bottom of the
    // page the last section is forced active.
    let frame = 0;
    const update = () => {
      frame = 0;
      const els = items
        .map((i) => document.getElementById(i.id))
        .filter((e): e is HTMLElement => e !== null);
      if (els.length === 0) return;
      const doc = document.documentElement;
      const atBottom = window.innerHeight + window.scrollY >= doc.scrollHeight - 4;
      let current = els[0] as HTMLElement;
      if (atBottom && window.scrollY > 0) {
        current = els[els.length - 1] as HTMLElement;
      } else {
        const line = window.innerHeight * 0.3;
        for (const el of els) {
          if (el.getBoundingClientRect().top <= line) current = el;
        }
      }
      setActive(current.id);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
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
