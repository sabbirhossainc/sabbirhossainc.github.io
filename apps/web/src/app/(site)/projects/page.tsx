import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProjectsPage } from "@/server/loaders/pages";
import { toMetadata } from "@/server/metadata";
import { activeTheme } from "@/themes/active";
import { themes } from "@/themes/registry";

export async function generateMetadata(): Promise<Metadata> {
  const vm = await getProjectsPage("en");
  return vm ? toMetadata(vm.seo) : {};
}

export default async function Projects() {
  const vm = await getProjectsPage("en");
  if (!vm) notFound();
  return themes.render(activeTheme(vm.site), "Projects", { vm });
}
