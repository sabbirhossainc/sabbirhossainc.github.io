import type { Locale } from "@portfolio/contracts";
import { ui } from "../strings";

export function SkipLink({ locale }: { locale: Locale }) {
  return (
    <a
      href="#main"
      className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
    >
      {ui(locale).skip}
    </a>
  );
}
