import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/json-ld";
import { getHomePage } from "@/server/loaders/home";
import { toMetadata } from "@/server/metadata";
import { activeTheme } from "@/themes/active";
import { PageRenderer } from "@/themes/page-renderer";

export async function generateMetadata(): Promise<Metadata> {
  return toMetadata((await getHomePage("en")).seo);
}

export default async function Home() {
  const vm = await getHomePage("en");
  return (
    <>
      <JsonLd seo={vm.seo} />
      <PageRenderer vm={vm} theme={activeTheme(vm.site)} />
    </>
  );
}
