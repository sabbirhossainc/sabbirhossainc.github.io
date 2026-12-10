"use client";

import type { Locale } from "@portfolio/contracts";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { AnimatedThemeToggler } from "@portfolio/ui/components/animated-theme-toggler";
import { cn } from "@portfolio/ui/lib/utils";
import { ui } from "../strings";

const subscribe = () => () => {};

/** Magic UI's toggler, controlled by next-themes so there is one source of truth. */
export function ThemeToggle({ className, locale }: { className?: string; locale: Locale }) {
  const t = ui(locale);
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const theme = mounted && resolvedTheme === "dark" ? "dark" : "light";
  return (
    <AnimatedThemeToggler
      theme={theme}
      onThemeChange={setTheme}
      aria-label={theme === "dark" ? t.toLight : t.toDark}
      title={t.toggleTheme}
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-full text-foreground hover:bg-accent [&_svg]:size-4",
        className,
      )}
    />
  );
}
