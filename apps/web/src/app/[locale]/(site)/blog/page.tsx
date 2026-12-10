import type { Locale } from "@portfolio/contracts";
import type { Metadata } from "next";
import { type LocaleParams, localeOf } from "@/i18n/params";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getBlogPage } from "@/server/loaders/pages";
import { toMetadata } from "@/server/metadata";
import { activeTheme } from "@/themes/active";
import { themes } from "@/themes/registry";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = await localeOf(params);
  const vm = await getBlogPage(locale, null);
  return vm ? toMetadata(vm.seo) : {};
}

/** The tag filter reads searchParams, so it streams inside Suspense (cacheComponents). */
async function Blog({
  locale,
  searchParams,
}: {
  locale: Locale;
  searchParams: PageProps<"/[locale]/blog">["searchParams"];
}) {
  const tag = (await searchParams).tag;
  const vm = await getBlogPage(locale, typeof tag === "string" && tag ? tag.slice(0, 50) : null);
  if (!vm) notFound();
  return themes.render(activeTheme(vm.site), "Blog", { vm });
}

export default async function BlogRoute({ params, searchParams }: PageProps<"/[locale]/blog">) {
  const locale = await localeOf(params);
  return (
    <Suspense>
      <Blog locale={locale} searchParams={searchParams} />
    </Suspense>
  );
}
