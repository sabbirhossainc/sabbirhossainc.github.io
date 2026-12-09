import type { Metadata } from "next";
import { getCommunityPage } from "@/server/loaders/growth";
import { flaggedMetadata, renderFlagged } from "@/themes/flagged";

export async function generateMetadata(): Promise<Metadata> {
  return flaggedMetadata(await getCommunityPage("en"));
}

export default async function Page() {
  return renderFlagged("Community", await getCommunityPage("en"));
}
