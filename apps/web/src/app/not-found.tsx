import type { Metadata } from "next";
import { searchSite } from "@/server/actions/search";
import { getNotFound } from "@/server/loaders/pages";
import { getShell } from "@/server/loaders/shell";
import { activeTheme } from "@/themes/active";
import { themes } from "@/themes/registry";

export const metadata: Metadata = {
  title: { absolute: "Page not found · Md. Sabbir Hossain" },
  robots: { index: false },
};

/** Unknown URLs render under the root layout, so this adds the public shell itself. */
export default async function NotFound() {
  const [vm, { site, nav }] = await Promise.all([getNotFound("en"), getShell("en")]);
  const { Layout } = activeTheme(site);
  return (
    <Layout site={site} nav={nav} actions={{ search: searchSite }}>
      {themes.render(activeTheme(vm.site), "NotFound", { vm })}
    </Layout>
  );
}
