import type { Metadata } from "next";
import { type LocaleParams, localeOf } from "@/i18n/params";
import { notFound } from "next/navigation";
import { submitContact } from "@/server/actions/contact";
import { getContactPage } from "@/server/loaders/pages";
import { toMetadata } from "@/server/metadata";
import { activeTheme } from "@/themes/active";
import { themes } from "@/themes/registry";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = await localeOf(params);
  const vm = await getContactPage(locale);
  return vm ? toMetadata(vm.seo) : {};
}

export default async function Contact({ params }: LocaleParams) {
  const locale = await localeOf(params);
  const vm = await getContactPage(locale);
  if (!vm) notFound();
  return themes.render(activeTheme(vm.site), "Contact", {
    vm,
    action: submitContact.bind(null, locale),
  });
}
