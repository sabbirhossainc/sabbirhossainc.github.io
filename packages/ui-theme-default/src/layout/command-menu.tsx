"use client";

import type { Locale, NavVM, SearchHitVM } from "@portfolio/contracts";
import type { ThemeActions } from "@portfolio/contracts/theme";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@portfolio/ui/components/command";
import { cn } from "@portfolio/ui/lib/utils";
import { FileText, FolderGit2, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ui } from "../strings";

/**
 * ⌘K: pages from the nav, plus search as you type through the search action.
 * Calls are debounced and only the latest answer is kept, so actions never
 * run in parallel from here.
 */
export function CommandMenu({
  nav,
  search,
  searchHref,
  locale,
  className,
}: {
  nav: NavVM;
  search: ThemeActions["search"];
  searchHref: string;
  locale: Locale;
  className?: string;
}) {
  const t = ui(locale);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHitVM[]>([]);
  const [pending, start] = useTransition();
  const latest = useRef(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const id = ++latest.current;
    const t = setTimeout(() => {
      start(async () => {
        const res = await search(q).catch(() => []);
        if (id === latest.current) setHits(res);
      });
    }, 250);
    return () => clearTimeout(t);
  }, [query, search]);

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
    setHits([]);
    router.push(href);
  };
  const pages = [...nav.primary, ...nav.more];
  const shown = query.trim().length >= 2 ? hits : [];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex h-8 items-center gap-2 rounded-full border px-3 text-xs text-muted-foreground hover:text-foreground",
          className,
        )}
        aria-label={t.searchShortcut}
        aria-keyshortcuts="Control+K Meta+K"
      >
        <Search aria-hidden className="size-3.5" />
        <kbd className="font-sans">⌘K</kbd>
      </button>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title={t.searchTitle}
        description={t.searchDesc}
      >
        <Command shouldFilter={false}>
          <CommandInput placeholder={t.searchPlaceholder} value={query} onValueChange={setQuery} />
          <CommandList>
            <CommandEmpty>{pending ? t.searching : t.noResults}</CommandEmpty>
            {shown.length > 0 ? (
              <CommandGroup heading={t.results}>
                {shown.map((h) => (
                  <CommandItem
                    key={h.href}
                    value={`${h.title} ${h.href}`}
                    onSelect={() => go(h.href)}
                  >
                    {h.kind === "project" ? <FolderGit2 aria-hidden /> : <FileText aria-hidden />}
                    <span className="truncate">{h.title}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            <CommandGroup heading={t.pages}>
              {pages.map((p) => (
                <CommandItem key={p.key} value={`page ${p.label}`} onSelect={() => go(p.href)}>
                  {p.label}
                </CommandItem>
              ))}
              {query.trim() ? (
                <CommandItem
                  value={`search all ${query}`}
                  onSelect={() => go(`${searchHref}?q=${encodeURIComponent(query.trim())}`)}
                >
                  <Search aria-hidden />
                  {t.searchAllFor(query.trim())}
                </CommandItem>
              ) : null}
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
