import type { Locale } from "@portfolio/contracts";
import type { Metadata } from "next";
import { type LocaleParams, localeOf } from "@/i18n/params";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getSearchPage } from "@/server/loaders/pages";
import { labels } from "@/server/view-models/labels";
import { activeTheme } from "@/themes/active";
import { themes } from "@/themes/registry";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = await localeOf(params);
  return {
    title: { absolute: `${labels(locale).search} · Md. Sabbir Hossain` },
    robots: { index: false, follow: true },
  };
}

async function Results({
  locale,
  searchParams,
}: {
  locale: Locale;
  searchParams: PageProps<"/[locale]/search">["searchParams"];
}) {
  const q = (await searchParams).q;
  const vm = await getSearchPage(locale, typeof q === "string" ? q : "");
  if (!vm) notFound();
  return themes.render(activeTheme(vm.site), "Search", { vm });
}

export default async function SearchRoute({ params, searchParams }: PageProps<"/[locale]/search">) {
  const locale = await localeOf(params);
  return (
    <Suspense>
      <Results locale={locale} searchParams={searchParams} />
    </Suspense>
  );
}
