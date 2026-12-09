import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { courseParams, getLessonPage } from "@/server/loaders/growth";
import { toMetadata } from "@/server/metadata";
import { activeTheme } from "@/themes/active";
import { themes } from "@/themes/registry";

export async function generateStaticParams() {
  const params = await courseParams();
  return params.length ? params : [{ slug: "__none__", lesson: "__none__" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/courses/[slug]/[lesson]">): Promise<Metadata> {
  const { slug, lesson } = await params;
  const vm = await getLessonPage(slug, lesson, "en");
  return vm ? toMetadata(vm.seo) : {};
}

export default async function Lesson({ params }: PageProps<"/courses/[slug]/[lesson]">) {
  const { slug, lesson } = await params;
  const vm = await getLessonPage(slug, lesson, "en");
  if (!vm) notFound();
  return themes.render(activeTheme(vm.site), "Lesson", { vm });
}
