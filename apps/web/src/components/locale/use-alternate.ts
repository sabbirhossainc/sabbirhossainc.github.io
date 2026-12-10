"use client";

import { useEffect, useState } from "react";

/**
 * The URL of this page in another language, read from the page's own
 * <link rel="alternate" hreflang>. Those are written only where a translation
 * exists, so this doubles as "does this page exist in Bangla?". Null until
 * found; the head is watched briefly because streamed metadata can arrive late.
 */
export function readAlternate(lang: string): string | null {
  const link = document.head.querySelector<HTMLLinkElement>(
    `link[rel="alternate"][hreflang="${lang}"]`,
  );
  if (!link) return null;
  try {
    const u = new URL(link.href);
    return u.origin === window.location.origin || u.hostname.endsWith("sabbirhossain.dev")
      ? u.pathname
      : null;
  } catch {
    return null;
  }
}

export function useAlternate(lang: string, key: string): string | null {
  const [href, setHref] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setHref(readAlternate(lang));
    read();
    const watch = new MutationObserver(read);
    watch.observe(document.head, { childList: true, subtree: true });
    const stop = setTimeout(() => watch.disconnect(), 4000);
    return () => {
      watch.disconnect();
      clearTimeout(stop);
    };
  }, [lang, key]);
  return href;
}
