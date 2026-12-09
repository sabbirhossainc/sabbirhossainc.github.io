import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getSearchPage } from "@/server/loaders/pages";
import { activeTheme } from "@/themes/active";
import { themes } from "@/themes/registry";

export const metadata: Metadata = {
  title: { absolute: "Search · Md. Sabbir Hossain" },
  robots: { index: false, follow: true },
};

async function Results({ searchParams }: { searchParams: PageProps<"/search">["searchParams"] }) {
  const q = (await searchParams).q;
  const vm = await getSearchPage("en", typeof q === "string" ? q : "");
  if (!vm) notFound();
  return themes.render(activeTheme(vm.site), "Search", { vm });
}

export default function SearchRoute({ searchParams }: PageProps<"/search">) {
  return (
    <Suspense>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}
