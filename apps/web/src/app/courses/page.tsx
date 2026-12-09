import type { Metadata } from "next";
import { getCoursesPage } from "@/server/loaders/growth";
import { flaggedMetadata, renderFlagged } from "@/themes/flagged";

export async function generateMetadata(): Promise<Metadata> {
  return flaggedMetadata(await getCoursesPage("en"));
}

export default async function Page() {
  return renderFlagged("Courses", await getCoursesPage("en"));
}
