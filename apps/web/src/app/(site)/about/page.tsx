import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAboutPage } from "@/server/loaders/pages";
import { toMetadata } from "@/server/metadata";
import { activeTheme } from "@/themes/active";
import { themes } from "@/themes/registry";

export async function generateMetadata(): Promise<Metadata> {
  const vm = await getAboutPage("en");
  return vm ? toMetadata(vm.seo) : {};
}

export default async function About() {
  const vm = await getAboutPage("en");
  if (!vm) notFound();
  return themes.render(activeTheme(vm.site), "About", { vm });
}
