import type { Metadata } from "next";
import { getAwardsPage } from "@/server/loaders/growth";
import { flaggedMetadata, renderFlagged } from "@/themes/flagged";

export async function generateMetadata(): Promise<Metadata> {
  return flaggedMetadata(await getAwardsPage("en"));
}

export default async function Page() {
  return renderFlagged("Awards", await getAwardsPage("en"));
}
