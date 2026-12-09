import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getBlogPage } from "@/server/loaders/pages";
import { toMetadata } from "@/server/metadata";
import { activeTheme } from "@/themes/active";
import { themes } from "@/themes/registry";

export async function generateMetadata(): Promise<Metadata> {
  const vm = await getBlogPage("en", null);
  return vm ? toMetadata(vm.seo) : {};
}

/** The tag filter reads searchParams, so it streams inside Suspense (cacheComponents). */
async function Blog({ searchParams }: { searchParams: PageProps<"/blog">["searchParams"] }) {
  const tag = (await searchParams).tag;
  const vm = await getBlogPage("en", typeof tag === "string" && tag ? tag.slice(0, 50) : null);
  if (!vm) notFound();
  return themes.render(activeTheme(vm.site), "Blog", { vm });
}

export default function BlogRoute({ searchParams }: PageProps<"/blog">) {
  return (
    <Suspense>
      <Blog searchParams={searchParams} />
    </Suspense>
  );
}
