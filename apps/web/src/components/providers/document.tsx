import { bengali, jetbrains, spaceGrotesk } from "@portfolio/ui-theme-default/fonts";
import { Toaster } from "@portfolio/ui/components/sonner";
import { TooltipProvider } from "@portfolio/ui/components/tooltip";
import { cn } from "@portfolio/ui/lib/utils";
import { MotionProvider } from "@/components/providers/motion-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import "@/app/globals.css";

/**
 * The HTML document and providers, shared by the two root layouts: the public
 * site under [locale] (lang follows the URL) and the English-only admin.
 */
export function Document({ lang, children }: { lang: string; children: React.ReactNode }) {
  return (
    // next-themes sets the class before paint, so the server markup can differ.
    <html
      lang={lang}
      suppressHydrationWarning
      className={cn(
        "h-full antialiased",
        spaceGrotesk.variable,
        jetbrains.variable,
        bengali.variable,
      )}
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
