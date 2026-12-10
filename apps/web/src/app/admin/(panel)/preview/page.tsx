import { searchSite } from "@/server/actions/search";
import { getHomePage } from "@/server/loaders/home";
import { getShell } from "@/server/loaders/shell";
import { requireOwner } from "@/server/guard";
import { PageRenderer } from "@/themes/page-renderer";
import { themes } from "@/themes/registry";

export const metadata = { title: "Theme preview" };

/** Owner-only `?theme=` preview of the home page, without touching the cached public pages. */
export default async function Preview(props: PageProps<"/admin/preview">) {
  await requireOwner();
  const sp = await props.searchParams;
  const theme = themes.get(typeof sp.theme === "string" ? sp.theme : null);
  const [vm, { site, nav }] = await Promise.all([getHomePage("en"), getShell("en")]);
  const { Layout } = theme;
  return (
    <div className="rounded-lg border">
      <p className="border-b p-2 text-xs text-muted-foreground">Previewing theme “{theme.id}”</p>
      <Layout site={site} nav={nav} actions={{ search: searchSite.bind(null, "en") }}>
        <PageRenderer vm={vm} theme={theme} />
      </Layout>
    </div>
  );
}
