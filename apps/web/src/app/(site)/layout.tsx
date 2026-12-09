import { searchSite } from "@/server/actions/search";
import { getShell } from "@/server/loaders/shell";
import { activeTheme } from "@/themes/active";

/** The active public theme's shell: header, footer, Dock, ⌘K. */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { site, nav } = await getShell("en");
  const { Layout } = activeTheme(site);
  return (
    <Layout site={site} nav={nav} actions={{ search: searchSite }}>
      {children}
    </Layout>
  );
}
