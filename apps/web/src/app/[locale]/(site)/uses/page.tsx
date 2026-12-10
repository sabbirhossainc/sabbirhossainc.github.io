import type { Locale } from "@portfolio/contracts";
import type { Metadata } from "next";
import { type LocaleParams, localeOf } from "@/i18n/params";
import { notFound } from "next/navigation";
import { getComingSoonPage } from "@/server/loaders/growth";
import { pageAccess } from "@/server/loaders/site";
import { toMetadata } from "@/server/metadata";
import { activeTheme } from "@/themes/active";
import { themes } from "@/themes/registry";

/** /uses has no content page yet: it answers only in the coming-soon state. */
async function load(locale: Locale) {
  return (await pageAccess("uses")) === "coming_soon" ? getComingSoonPage("uses", locale) : null;
}

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = await localeOf(params);
  const vm = await load(locale);
  return vm ? toMetadata(vm.seo) : {};
}

export default async function Uses({ params }: LocaleParams) {
  const locale = await localeOf(params);
  const vm = await load(locale);
  if (!vm) notFound();
  return themes.render(activeTheme(vm.site), "ComingSoon", { vm });
}
