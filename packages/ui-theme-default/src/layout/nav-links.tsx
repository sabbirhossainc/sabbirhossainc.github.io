"use client";

import type { Locale, NavVM } from "@portfolio/contracts";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@portfolio/ui/components/dropdown-menu";
import { cn } from "@portfolio/ui/lib/utils";
import { ui } from "../strings";

type Item = NavVM["primary"][number];

const isActive = (path: string, href: string) => path === href || path.startsWith(`${href}/`);

function PreviewDot({ item, locale }: { item: Item; locale: Locale }) {
  const t = ui(locale);
  return item.preview ? (
    <span
      className="ml-1 rounded-sm bg-highlight/30 px-1 font-mono text-[0.625rem] uppercase"
      title={t.previewTitle}
    >
      {t.preview}
    </span>
  ) : null;
}

export function NavLinks({
  primary,
  more,
  locale,
}: Pick<NavVM, "primary" | "more"> & { locale: Locale }) {
  const path = usePathname();
  const t = ui(locale);
  const link = "rounded-md px-3 py-2 text-sm font-medium transition-colors hover:text-primary";
  return (
    <ul className="flex items-center gap-1">
      {primary.map((item) => (
        <li key={item.key}>
          <Link
            href={item.href}
            aria-current={isActive(path, item.href) ? "page" : undefined}
            className={cn(link, isActive(path, item.href) ? "text-primary" : "text-foreground")}
          >
            {item.label}
            <PreviewDot item={item} locale={locale} />
          </Link>
        </li>
      ))}
      {more.length > 0 ? (
        <li>
          <DropdownMenu>
            <DropdownMenuTrigger className={cn(link, "inline-flex items-center gap-1")}>
              {t.more} <ChevronDown aria-hidden className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {more.map((item) => (
                <DropdownMenuItem key={item.key} asChild>
                  <Link
                    href={item.href}
                    aria-current={isActive(path, item.href) ? "page" : undefined}
                  >
                    {item.label}
                    <PreviewDot item={item} locale={locale} />
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </li>
      ) : null}
    </ul>
  );
}
