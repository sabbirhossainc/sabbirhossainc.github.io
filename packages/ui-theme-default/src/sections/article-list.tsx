import type { ArticleCardVM } from "@portfolio/contracts";
import { Badge } from "@portfolio/ui/components/badge";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { external } from "../primitives/external";

/** Post rows: date, title, excerpt, tags. External articles carry their publisher. */
export function ArticleList({ posts }: { posts: ArticleCardVM[] }) {
  return (
    <ul className="flex flex-col divide-y">
      {posts.map((a) => (
        <li key={a.href} className="py-4 first:pt-0">
          <article className="flex flex-col gap-1.5">
            <p className="text-xs text-muted-foreground">
              <time dateTime={a.dateIso}>{a.date}</time>
              {a.readingMin > 0 ? ` · ${a.readingMin} min read` : null}
              {a.external ? ` · ${a.external.publisher}` : null}
            </p>
            <h3 className="font-heading text-base font-semibold leading-6">
              {a.external ? (
                <a
                  href={a.href}
                  {...external}
                  className="inline-flex items-center gap-1 hover:text-primary"
                >
                  {a.title} <ArrowUpRight aria-hidden className="size-3.5" />
                </a>
              ) : (
                <Link href={a.href} className="hover:text-primary">
                  {a.title}
                </Link>
              )}
            </h3>
            {a.excerpt ? <p className="text-sm text-muted-foreground">{a.excerpt}</p> : null}
            {a.tags.length > 0 ? (
              <ul aria-label="Tags" className="flex flex-wrap gap-1.5 pt-1">
                {a.tags.map((t) => (
                  <li key={t}>
                    <Badge variant="outline">{t}</Badge>
                  </li>
                ))}
              </ul>
            ) : null}
          </article>
        </li>
      ))}
    </ul>
  );
}
