import type { Metadata } from "next";
import { localeOf, eachLocale } from "@/i18n/params";
import { notFound } from "next/navigation";
import { caseStudySlugs, getProjectPage } from "@/server/loaders/pages";
import { toMetadata } from "@/server/metadata";
import { activeTheme } from "@/themes/active";
import { themes } from "@/themes/registry";

/** Case studies are prerendered; new ones render on first visit, then cache. */
export async function generateStaticParams() {
  const slugs = await caseStudySlugs();
  return eachLocale((slugs.length ? slugs : ["__none__"]).map((slug) => ({ slug })));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/projects/[slug]">): Promise<Metadata> {
  const locale = await localeOf(params);
  const vm = await getProjectPage((await params).slug, locale);
  return vm ? toMetadata(vm.seo) : {};
}

export default async function Project({ params }: PageProps<"/[locale]/projects/[slug]">) {
  const locale = await localeOf(params);
  const vm = await getProjectPage((await params).slug, locale);
  if (!vm) notFound();
  return themes.render(activeTheme(vm.site), "Project", { vm });
}
