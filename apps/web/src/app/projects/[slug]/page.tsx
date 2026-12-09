import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { caseStudySlugs, getProjectPage } from "@/server/loaders/pages";
import { toMetadata } from "@/server/metadata";
import { activeTheme } from "@/themes/active";
import { themes } from "@/themes/registry";

/** Case studies are prerendered; new ones render on first visit, then cache. */
export async function generateStaticParams() {
  const slugs = await caseStudySlugs();
  return (slugs.length ? slugs : ["__none__"]).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const vm = await getProjectPage((await params).slug, "en");
  return vm ? toMetadata(vm.seo) : {};
}

export default async function Project({ params }: PageProps<"/projects/[slug]">) {
  const vm = await getProjectPage((await params).slug, "en");
  if (!vm) notFound();
  return themes.render(activeTheme(vm.site), "Project", { vm });
}
