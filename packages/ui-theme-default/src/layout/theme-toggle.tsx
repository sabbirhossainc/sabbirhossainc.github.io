"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { AnimatedThemeToggler } from "@portfolio/ui/components/animated-theme-toggler";
import { cn } from "@portfolio/ui/lib/utils";

const subscribe = () => () => {};

/** Magic UI's toggler, controlled by next-themes so there is one source of truth. */
export function ThemeToggle({ className }: { className?: string }) {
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
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      title="Toggle theme"
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-full text-foreground hover:bg-accent [&_svg]:size-4",
        className,
      )}
    />
  );
}
