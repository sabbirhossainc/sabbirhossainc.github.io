import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { notFound } from "next/navigation";
import Script from "next/script";
import { Beacon } from "@/components/analytics/beacon";
import { LanguageHint } from "@/components/locale/language-hint";
import { LanguageSwitcher } from "@/components/locale/language-switcher";
import { localeOf } from "@/i18n/params";
import { searchSite } from "@/server/actions/search";
import { env } from "@/server/env";
import { getShell } from "@/server/loaders/shell";
import { getLocaleState } from "@/server/public";
import { activeTheme } from "@/themes/active";

/**
 * The active public theme's shell: header, footer, Dock, ⌘K. Analytics live
 * here and nowhere else, so the admin is never tracked: own events, Umami
 * once its website id is set (D52), and Vercel's two on Vercel itself.
 *
 * /bn answers 404 while locale.bn is hidden; in preview it renders (noindex,
 * no link to it) and the switcher appears once it is live.
 */
export default async function SiteLayout({ children, params }: LayoutProps<"/[locale]">) {
  const locale = await localeOf(params);
  if ((await getLocaleState(locale)) === "hidden") notFound();
  const { site, nav } = await getShell(locale);
  const { Layout } = activeTheme(site);
  const bilingual = site.locales.length > 1;
  const messages = await getMessages();
  return (
    <NextIntlClientProvider locale={locale} messages={{ Locale: messages.Locale as never }}>
      <Layout
        site={site}
        nav={nav}
        actions={{ search: searchSite.bind(null, locale) }}
        slots={
          bilingual ? { headerEnd: <LanguageSwitcher />, banner: <LanguageHint /> } : undefined
        }
      >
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
    </NextIntlClientProvider>
  );
}
