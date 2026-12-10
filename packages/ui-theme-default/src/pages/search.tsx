import type { SearchPageVM } from "@portfolio/contracts";
import { Button } from "@portfolio/ui/components/button";
import { Input } from "@portfolio/ui/components/input";
import { FileText, FolderGit2 } from "lucide-react";
import Link from "next/link";
import { PageFrame } from "../primitives/page";
import { ui } from "../strings";

/** A plain GET form, so search works without JavaScript; ⌘K is the fast path. */
export function SearchPage({ vm }: { vm: SearchPageVM }) {
  const t = ui(vm.site.locale);
  return (
    <PageFrame title={t.search}>
      <form role="search" method="get" className="mb-8 flex gap-2">
        <label htmlFor="q" className="sr-only">
          {t.searchLabel}
        </label>
        <Input
          id="q"
          name="q"
          type="search"
          defaultValue={vm.query}
          placeholder={t.searchPagePlaceholder}
        />
        <Button type="submit">{t.search}</Button>
      </form>
      {vm.query && vm.hits.length > 0 ? (
        <ul className="flex flex-col divide-y" aria-label={t.results}>
          {vm.hits.map((h) => (
            <li key={h.href} className="flex gap-3 py-4">
              {h.kind === "project" ? (
                <FolderGit2 aria-hidden className="mt-1 size-4 text-muted-foreground" />
              ) : (
                <FileText aria-hidden className="mt-1 size-4 text-muted-foreground" />
              )}
              <div>
                <Link href={h.href} className="font-heading font-semibold hover:text-primary">
                  {h.title}
                </Link>
                <p className="text-sm text-muted-foreground">{h.snippet}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {vm.query && vm.hits.length === 0 ? (
        <div className="flex flex-col gap-3">
          <p>{t.noResultsFor(vm.query)}</p>
          <p className="text-sm text-muted-foreground">{t.popular}</p>
          <ul className="flex flex-wrap gap-3">
            {vm.popular.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-primary hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </PageFrame>
  );
}
