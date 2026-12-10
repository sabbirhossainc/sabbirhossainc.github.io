import type { Metadata } from "next";
import { type LocaleParams, localeOf } from "@/i18n/params";
import { JsonLd } from "@/components/seo/json-ld";
import { getHomePage } from "@/server/loaders/home";
import { toMetadata } from "@/server/metadata";
import { activeTheme } from "@/themes/active";
import { PageRenderer } from "@/themes/page-renderer";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = await localeOf(params);
  return toMetadata((await getHomePage(locale)).seo);
}

export default async function Home({ params }: LocaleParams) {
  const locale = await localeOf(params);
  const vm = await getHomePage(locale);
  return (
    <>
      <JsonLd seo={vm.seo} />
      <PageRenderer vm={vm} theme={activeTheme(vm.site)} />
    </>
  );
}
