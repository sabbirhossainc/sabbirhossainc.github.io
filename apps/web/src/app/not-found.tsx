import type { Metadata } from "next";
import { getNotFound } from "@/server/loaders/pages";
import { activeTheme } from "@/themes/active";
import { themes } from "@/themes/registry";

export const metadata: Metadata = { title: { absolute: "Page not found · Md. Sabbir Hossain" } };

export default async function NotFound() {
  const vm = await getNotFound("en");
  return themes.render(activeTheme(vm.site), "NotFound", { vm });
}
