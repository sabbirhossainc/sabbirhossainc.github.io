"use client";

import { ThemeProvider as NextThemes } from "next-themes";
import type { ReactNode } from "react";

/**
 * The admin defaults to the system scheme; the owner can pick Light or Dark in
 * the account menu (spec admin-shell, superseding D31). Its own storage key, so
 * it never collides with the public site's on a shared origin.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemes
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      storageKey="admin-theme"
    >
      {children}
    </NextThemes>
  );
}
