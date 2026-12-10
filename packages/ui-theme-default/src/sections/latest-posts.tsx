import type { ArticleCardVM } from "@portfolio/contracts";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Locale } from "@portfolio/contracts";
import { ui } from "../strings";
import { Reveal } from "../primitives/reveal";
import { Section } from "../primitives/section";
import { ArticleList } from "./article-list";

export function LatestPosts({
  vm,
  title,
  locale,
}: {
  vm: ArticleCardVM[];
  title: string | null;
  locale: Locale;
}) {
  const t = ui(locale);
  const own = vm.find((a) => !a.external);
  const blog = own ? own.href.replace(/\/[^/]+$/, "") : "/blog";
  return (
    <Section id="writing" title={title ?? t.sectionPosts}>
      <Reveal>
        <ArticleList posts={vm} locale={locale} />
      </Reveal>
      <Link
        href={blog}
        className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        {t.allPosts} <ArrowRight aria-hidden className="size-3.5" />
      </Link>
    </Section>
  );
}
