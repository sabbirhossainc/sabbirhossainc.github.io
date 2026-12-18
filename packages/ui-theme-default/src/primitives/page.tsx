import type { Locale, TocItemVM } from "@portfolio/contracts";
import { cn } from "@portfolio/ui/lib/utils";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ui } from "../strings";
import { Container, PageTitle } from "./section";

/** Inner page frame: one reading column, with an optional sticky aside from 1100px. */
export function PageFrame({
  title,
  lede,
  back,
  meta,
  aside,
  children,
  wide = false,
}: {
  title: ReactNode;
  lede?: ReactNode;
  back?: { href: string; label: string };
  meta?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <Container className="py-12 lg:py-16">
      <div
        className={cn(
          "min-[1100px]:grid min-[1100px]:gap-12",
          aside && "min-[1100px]:grid-cols-[minmax(0,1fr)_14rem]",
        )}
      >
        <div className={cn("min-w-0", !wide && "max-w-prose")}>
          {back ? (
            <Link
              href={back.href}
              className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary"
            >
              <ArrowLeft aria-hidden className="size-3.5" /> {back.label}
            </Link>
          ) : null}
          <header className="mb-8 flex flex-col gap-3">
            <PageTitle>{title}</PageTitle>
            {meta ? <div className="font-mono text-sm text-muted-foreground">{meta}</div> : null}
            {lede ? <div className="text-muted-foreground">{lede}</div> : null}
          </header>
          {children}
        </div>
        {aside ? <aside className="hidden min-[1100px]:block">{aside}</aside> : null}
      </div>
    </Container>
  );
}

/** "On this page", from the rendered body's h2 and h3. */
export function Toc({ items, locale }: { items: TocItemVM[]; locale: Locale }) {
  if (items.length < 2) return null;
  const t = ui(locale);
  return (
    <nav aria-label={t.onThisPage} className="sticky top-24 text-sm">
      <p className="mb-3 font-heading font-semibold">{t.onThisPage}</p>
      <ul className="flex flex-col gap-2 border-l">
        {items.map((t) => (
          <li key={t.id} className={t.depth === 3 ? "pl-7" : "pl-4"}>
            <a href={`#${t.id}`} className="text-muted-foreground hover:text-primary">
              {t.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
