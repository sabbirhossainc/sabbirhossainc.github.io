import type { Metadata } from "next";
import { localeOf, eachLocale } from "@/i18n/params";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/json-ld";
import { getArticlePage, postSlugs } from "@/server/loaders/pages";
import { toMetadata } from "@/server/metadata";
import { activeTheme } from "@/themes/active";
import { themes } from "@/themes/registry";

/** cacheComponents needs at least one param; with no posts yet, a placeholder 404s. */
export async function generateStaticParams() {
  const slugs = await postSlugs();
  return eachLocale((slugs.length ? slugs : ["__none__"]).map((slug) => ({ slug })));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/blog/[slug]">): Promise<Metadata> {
  const locale = await localeOf(params);
  const vm = await getArticlePage((await params).slug, locale);
  return vm ? toMetadata(vm.seo) : {};
}

export default async function Article({ params }: PageProps<"/[locale]/blog/[slug]">) {
  const locale = await localeOf(params);
  const vm = await getArticlePage((await params).slug, locale);
  if (!vm) notFound();
  return (
    <>
      <JsonLd seo={vm.seo} />
      {themes.render(activeTheme(vm.site), "Article", { vm })}
    </>
  );
}
