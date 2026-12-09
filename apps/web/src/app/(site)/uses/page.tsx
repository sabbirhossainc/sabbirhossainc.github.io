import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getComingSoonPage } from "@/server/loaders/growth";
import { pageAccess } from "@/server/loaders/site";
import { toMetadata } from "@/server/metadata";
import { activeTheme } from "@/themes/active";
import { themes } from "@/themes/registry";

/** /uses has no content page yet: it answers only in the coming-soon state. */
async function load() {
  return (await pageAccess("uses")) === "coming_soon" ? getComingSoonPage("uses", "en") : null;
}

export async function generateMetadata(): Promise<Metadata> {
  const vm = await load();
  return vm ? toMetadata(vm.seo) : {};
}

export default async function Uses() {
  const vm = await load();
  if (!vm) notFound();
  return themes.render(activeTheme(vm.site), "ComingSoon", { vm });
}
