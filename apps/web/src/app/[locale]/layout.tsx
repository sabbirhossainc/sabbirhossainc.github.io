import type { Metadata } from "next";
import { Document } from "@/components/providers/document";
import { localeOf, localeParams } from "@/i18n/params";

export const metadata: Metadata = {
  metadataBase: new URL("https://sabbirhossain.dev"),
  title: "Md. Sabbir Hossain · Full-stack Developer",
  description: "Portfolio of Md. Sabbir Hossain, Full-stack Developer in Dhaka.",
};

/** Both languages prerender (Cache Components needs every root param to have a value). */
export function generateStaticParams() {
  return localeParams();
}

/**
 * Root layout of the public site: the document and providers only. The theme's
 * shell lives in (site)/layout.tsx. The admin has its own root layout.
 */
export default async function RootLayout({ children, params }: LayoutProps<"/[locale]">) {
  const locale = await localeOf(params);
  return <Document lang={locale}>{children}</Document>;
}
