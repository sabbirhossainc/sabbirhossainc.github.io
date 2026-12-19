"use client";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@portfolio/ui/components/breadcrumb";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, Fragment, type ReactNode, use, useEffect, useState } from "react";
import { crumbsFor } from "../nav-model";

type CrumbRecord = { path: string; title: string; lang?: string } | null;
const RecordContext = createContext<{ set: (r: CrumbRecord) => void; record: CrumbRecord }>({
  set: () => {},
  record: null,
});

/** Holds the record name a detail page reports, for the breadcrumb (design D5). */
export function CrumbProvider({ children }: { children: ReactNode }) {
  const [record, set] = useState<CrumbRecord>(null);
  return <RecordContext value={{ record, set }}>{children}</RecordContext>;
}

/** Rendered by a detail page: names its record as the breadcrumb's last step. */
export function CrumbTitle({ title, lang }: { title: string; lang?: string }) {
  const { set } = use(RecordContext);
  const path = usePathname();
  useEffect(() => {
    set({ path, title, lang });
    return () => set(null);
  }, [set, path, title, lang]);
  return null;
}

/** The top bar's breadcrumb: group › page › record (spec admin-shell). */
export function TopBarBreadcrumb() {
  const path = usePathname();
  const { record } = use(RecordContext);
  const mine = record?.path === path ? record : null;
  const crumbs = crumbsFor(path, mine?.title);
  if (!crumbs.length) return null;
  return (
    <Breadcrumb aria-label="Breadcrumb" className="min-w-0">
      <BreadcrumbList className="flex-nowrap text-sm">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <Fragment key={`${i}-${c.label}`}>
              {i > 0 && <BreadcrumbSeparator className="hidden text-faint sm:inline-flex" />}
              <BreadcrumbItem className={last ? "min-w-0" : "hidden shrink-0 sm:inline-flex"}>
                {last ? (
                  <BreadcrumbPage
                    className="truncate font-medium"
                    lang={mine && c.label === mine.title ? mine.lang : undefined}
                  >
                    {c.label}
                  </BreadcrumbPage>
                ) : c.href ? (
                  <BreadcrumbLink asChild>
                    <Link href={c.href}>{c.label}</Link>
                  </BreadcrumbLink>
                ) : (
                  <span className="text-muted-foreground">{c.label}</span>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
