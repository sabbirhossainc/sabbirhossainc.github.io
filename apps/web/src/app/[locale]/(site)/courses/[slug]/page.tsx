import type { Metadata } from "next";
import { localeOf, eachLocale } from "@/i18n/params";
import { notFound } from "next/navigation";
import { courseParams, getCoursePage } from "@/server/loaders/growth";
import { toMetadata } from "@/server/metadata";
import { activeTheme } from "@/themes/active";
import { themes } from "@/themes/registry";

/** cacheComponents needs at least one param; with no courses yet, a placeholder 404s. */
export async function generateStaticParams() {
  const slugs = [...new Set((await courseParams()).map((p) => p.slug))];
  return eachLocale((slugs.length ? slugs : ["__none__"]).map((slug) => ({ slug })));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/courses/[slug]">): Promise<Metadata> {
  const locale = await localeOf(params);
  const vm = await getCoursePage((await params).slug, locale);
  return vm ? toMetadata(vm.seo) : {};
}

export default async function Course({ params }: PageProps<"/[locale]/courses/[slug]">) {
  const locale = await localeOf(params);
  const vm = await getCoursePage((await params).slug, locale);
  if (!vm) notFound();
  return themes.render(activeTheme(vm.site), "Course", { vm });
}
