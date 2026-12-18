"use client";

import { ThemeProvider as NextThemes } from "next-themes";
import type { ReactNode } from "react";

/**
 * Dark by default, whatever the OS preference (adopt-brand-theme-and-typography
 * D3, replacing D31's system default). The toggle overrides it and is
 * remembered; enableSystem stays so a stored "system" choice still works.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemes attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
      {children}
    </NextThemes>
  );
}
