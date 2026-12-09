import type { Metadata } from "next";
import { MotionProvider } from "@/components/motion/motion-provider";
import { SiteShell } from "@/components/site/site-shell";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { getShell } from "@/server/loaders/shell";
import { bengali, jetbrains } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Md. Sabbir Hossain · Full-stack Developer",
  description: "Portfolio of Md. Sabbir Hossain, Full-stack Developer in Dhaka.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { site, nav } = await getShell("en");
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
              <SiteShell site={site} nav={nav}>
                {children}
              </SiteShell>
              <Toaster />
            </TooltipProvider>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
