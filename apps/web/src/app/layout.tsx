import { bengali, jetbrains } from "@portfolio/ui-theme-default/fonts";
import { Toaster } from "@portfolio/ui/components/sonner";
import { TooltipProvider } from "@portfolio/ui/components/tooltip";
import { cn } from "@portfolio/ui/lib/utils";
import type { Metadata } from "next";
import { MotionProvider } from "@/components/providers/motion-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://sabbirhossain.dev"),
  title: "Md. Sabbir Hossain · Full-stack Developer",
  description: "Portfolio of Md. Sabbir Hossain, Full-stack Developer in Dhaka.",
};

/**
 * The document and providers only. The public theme's shell lives in
 * (site)/layout.tsx and the admin's in admin/layout.tsx, so neither wraps
 * the other.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // next-themes sets the class before paint, so the server markup can differ.
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("h-full antialiased", jetbrains.variable, bengali.variable)}
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider>
          <MotionProvider>
            <TooltipProvider>
              {children}
              <Toaster />
            </TooltipProvider>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
