import type { Metadata } from "next";
import { getArticlesPage } from "@/server/loaders/growth";
import { flaggedMetadata, renderFlagged } from "@/themes/flagged";

export async function generateMetadata(): Promise<Metadata> {
  return flaggedMetadata(await getArticlesPage("en"));
}

export default async function Page() {
  return renderFlagged("Articles", await getArticlesPage("en"));
}
