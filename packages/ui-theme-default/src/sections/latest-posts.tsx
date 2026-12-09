import type { ArticleCardVM } from "@portfolio/contracts";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Reveal } from "../primitives/reveal";
import { Section } from "../primitives/section";
import { ArticleList } from "./article-list";

export function LatestPosts({ vm, title }: { vm: ArticleCardVM[]; title: string | null }) {
  const own = vm.find((a) => !a.external);
  const blog = own ? own.href.replace(/\/[^/]+$/, "") : "/blog";
  return (
    <Section id="writing" title={title ?? "Latest posts"}>
      <Reveal>
        <ArticleList posts={vm} />
      </Reveal>
      <Link
        href={blog}
        className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        All posts <ArrowRight aria-hidden className="size-3.5" />
      </Link>
    </Section>
  );
}
