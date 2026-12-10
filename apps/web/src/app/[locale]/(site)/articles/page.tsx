import type { Metadata } from "next";
import { type LocaleParams, localeOf } from "@/i18n/params";
import { getArticlesPage } from "@/server/loaders/growth";
import { flaggedMetadata, renderFlagged } from "@/themes/flagged";

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = await localeOf(params);
  return flaggedMetadata(await getArticlesPage(locale));
}

export default async function Page({ params }: LocaleParams) {
  const locale = await localeOf(params);
  return renderFlagged("Articles", await getArticlesPage(locale));
}
