import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Script from "next/script";
import { Beacon } from "@/components/analytics/beacon";
import { env } from "@/server/env";
import { searchSite } from "@/server/actions/search";
import { getShell } from "@/server/loaders/shell";
import { activeTheme } from "@/themes/active";

/**
 * The active public theme's shell: header, footer, Dock, ⌘K. Analytics live
 * here and nowhere else, so the admin is never tracked: own events, Umami
 * once its website id is set (D52), and Vercel's two on Vercel itself.
 */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { site, nav } = await getShell("en");
  const { Layout } = activeTheme(site);
  return (
    <Layout site={site} nav={nav} actions={{ search: searchSite }}>
      {children}
      <Beacon />
      {env.UMAMI_WEBSITE_ID && (
        <Script
          src={`${env.UMAMI_URL}/script.js`}
          data-website-id={env.UMAMI_WEBSITE_ID}
          data-do-not-track="true"
          strategy="afterInteractive"
        />
      )}
      {process.env.VERCEL && (
        <>
          <Analytics />
          <SpeedInsights />
        </>
      )}
    </Layout>
  );
}
