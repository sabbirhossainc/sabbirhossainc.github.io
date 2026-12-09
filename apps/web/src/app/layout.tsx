import { bengali, jetbrains } from "@portfolio/ui-theme-default/fonts";
import { Toaster } from "@portfolio/ui/components/sonner";
import { TooltipProvider } from "@portfolio/ui/components/tooltip";
import { cn } from "@portfolio/ui/lib/utils";
import type { Metadata } from "next";
import { MotionProvider } from "@/components/providers/motion-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { searchSite } from "@/server/actions/search";
import { getShell } from "@/server/loaders/shell";
import { activeTheme } from "@/themes/active";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://sabbirhossain.dev"),
  title: "Md. Sabbir Hossain · Full-stack Developer",
  description: "Portfolio of Md. Sabbir Hossain, Full-stack Developer in Dhaka.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { site, nav } = await getShell("en");
  const { Layout } = activeTheme(site);
  return (
    // next-themes sets the class before paint, so the server markup can differ.
    <html
      lang={site.locale}
      suppressHydrationWarning
      className={cn("h-full antialiased", jetbrains.variable, bengali.variable)}
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider>
          <MotionProvider>
            <TooltipProvider>
              <Layout site={site} nav={nav} actions={{ search: searchSite }}>
                {children}
              </Layout>
              <Toaster />
            </TooltipProvider>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
