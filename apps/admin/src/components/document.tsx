import { Toaster } from "@portfolio/ui/components/sonner";
import { TooltipProvider } from "@portfolio/ui/components/tooltip";
import { cn } from "@portfolio/ui/lib/utils";
import { ThemeProvider } from "@/components/theme-provider";
import { bengali, spaceGrotesk } from "@/fonts";
import "@/app/globals.css";

/**
 * The admin's HTML document and providers. English only, plain shadcn/ui and
 * no motion. The colour scheme follows the system (D31); next-themes sets the
 * class before paint, so the server markup can differ.
 */
export function Document({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("h-full antialiased", spaceGrotesk.variable, bengali.variable)}
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider>
          <TooltipProvider>
            {children}
            <Toaster />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
