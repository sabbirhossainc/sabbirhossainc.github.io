import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { searchSite } from "@/server/actions/search";
import { getNotFound } from "@/server/loaders/pages";
import { getShell } from "@/server/loaders/shell";
import { getLocaleState } from "@/server/public";
import { activeTheme } from "@/themes/active";
import { themes } from "@/themes/registry";

export const metadata: Metadata = {
  title: { absolute: "Page not found · Md. Sabbir Hossain" },
  robots: { index: false },
};

/**
 * Unknown URLs render under the root layout, so this adds the public shell
 * itself, in the URL's language. A hidden /bn is not revealed: it shows the
 * English page.
 */
export default async function NotFound() {
  const requested = (await getLocale()) === "bn" ? "bn" : "en";
  const locale = (await getLocaleState(requested)) === "hidden" ? "en" : requested;
  const [vm, { site, nav }] = await Promise.all([getNotFound(locale), getShell(locale)]);
  const { Layout } = activeTheme(site);
  return (
    <Layout site={site} nav={nav} actions={{ search: searchSite.bind(null, locale) }}>
      {themes.render(activeTheme(vm.site), "NotFound", { vm })}
    </Layout>
  );
}
