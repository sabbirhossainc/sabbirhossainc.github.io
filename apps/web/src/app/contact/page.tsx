import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { submitContact } from "@/server/actions/contact";
import { getContactPage } from "@/server/loaders/pages";
import { toMetadata } from "@/server/metadata";
import { activeTheme } from "@/themes/active";
import { themes } from "@/themes/registry";

export async function generateMetadata(): Promise<Metadata> {
  const vm = await getContactPage("en");
  return vm ? toMetadata(vm.seo) : {};
}

export default async function Contact() {
  const vm = await getContactPage("en");
  if (!vm) notFound();
  return themes.render(activeTheme(vm.site), "Contact", { vm, action: submitContact });
}
