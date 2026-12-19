import { cn } from "@portfolio/ui/lib/utils";
import type { ReactNode } from "react";

export type PageWidth = "two-column" | "wide" | "narrow";

/**
 * A page's width and columns (spec admin-shell, design D8): two-column (960px
 * main, 80px gap, 352px rail; the rail drops below under 1024px), wide (1384px)
 * or narrow (960px). All centred in the panel.
 */
export function Page({
  width,
  rail,
  children,
  className,
}: {
  width: PageWidth;
  rail?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  if (width === "two-column")
    return (
      <div
        data-slot="page"
        data-width={width}
        className={cn(
          "mx-auto grid w-full max-w-[1392px] gap-10 lg:grid-cols-[minmax(0,960px)_352px] lg:gap-20",
          className,
        )}
      >
        <div data-slot="page-main" className="min-w-0">
          {children}
        </div>
        {rail && (
          <div data-slot="page-rail" className="grid min-w-0 content-start gap-8">
            {rail}
          </div>
        )}
      </div>
    );
  return (
    <div
      data-slot="page"
      data-width={width}
      className={cn(
        "mx-auto w-full min-w-0",
        width === "wide" ? "max-w-[1384px]" : "max-w-[960px]",
        className,
      )}
    >
      {children}
    </div>
  );
}
