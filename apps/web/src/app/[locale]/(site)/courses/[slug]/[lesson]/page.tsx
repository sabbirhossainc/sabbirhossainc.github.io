import type { Metadata } from "next";
import { localeOf, eachLocale } from "@/i18n/params";
import { notFound } from "next/navigation";
import { courseParams, getLessonPage } from "@/server/loaders/growth";
import { toMetadata } from "@/server/metadata";
import { activeTheme } from "@/themes/active";
import { themes } from "@/themes/registry";

export async function generateStaticParams() {
  const params = await courseParams();
  return eachLocale(params.length ? params : [{ slug: "__none__", lesson: "__none__" }]);
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/courses/[slug]/[lesson]">): Promise<Metadata> {
  const locale = await localeOf(params);
  const { slug, lesson } = await params;
  const vm = await getLessonPage(slug, lesson, locale);
  return vm ? toMetadata(vm.seo) : {};
}

export default async function Lesson({ params }: PageProps<"/[locale]/courses/[slug]/[lesson]">) {
  const locale = await localeOf(params);
  const { slug, lesson } = await params;
  const vm = await getLessonPage(slug, lesson, locale);
  if (!vm) notFound();
  return themes.render(activeTheme(vm.site), "Lesson", { vm });
}
