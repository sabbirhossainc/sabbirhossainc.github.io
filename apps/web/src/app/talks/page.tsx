import type { Metadata } from "next";
import { getTalksPage } from "@/server/loaders/growth";
import { flaggedMetadata, renderFlagged } from "@/themes/flagged";

export async function generateMetadata(): Promise<Metadata> {
  return flaggedMetadata(await getTalksPage("en"));
}

export default async function Page() {
  return renderFlagged("Talks", await getTalksPage("en"));
}
