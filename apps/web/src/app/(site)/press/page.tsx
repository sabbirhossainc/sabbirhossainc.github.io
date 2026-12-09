import type { Metadata } from "next";
import { getPressPage } from "@/server/loaders/growth";
import { flaggedMetadata, renderFlagged } from "@/themes/flagged";

export async function generateMetadata(): Promise<Metadata> {
  return flaggedMetadata(await getPressPage("en"));
}

export default async function Page() {
  return renderFlagged("Press", await getPressPage("en"));
}
