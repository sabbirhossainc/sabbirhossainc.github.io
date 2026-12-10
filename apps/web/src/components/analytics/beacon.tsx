"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const ENDPOINT = "/api/v1/events";
const RESUME = "/pdf/sabbir_hossain_resume.pdf";

type EventType = "pageview" | "read" | "contact_submit" | "resume_download" | "outbound";

function send(type: EventType, path: string) {
  // Respect Do Not Track and Global Privacy Control, even though nothing personal is kept.
  if (
    navigator.doNotTrack === "1" ||
    (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl
  )
    return;
  const body = JSON.stringify({
    type,
    path,
    locale: document.documentElement.lang === "bn" ? "bn" : "en",
    referrer: document.referrer || null,
  });
  // sendBeacon survives page unloads; fetch with keepalive is the fallback.
  if (!navigator.sendBeacon?.(ENDPOINT, new Blob([body], { type: "application/json" })))
    void fetch(ENDPOINT, { method: "POST", body, keepalive: true }).catch(() => {});
}

/**
 * Own events (D50): a pageview per route change, a "read" after 20 s on a
 * blog post, and clicks on the résumé and on outbound links. No cookies, no
 * identifiers in the browser; the server hashes the visit.
 */
export function Beacon() {
  const path = usePathname();

  useEffect(() => {
    send("pageview", path);
    if (!/^\/(bn\/)?blog\/[^/]+/.test(path)) return;
    const t = window.setTimeout(() => {
      if (document.visibilityState === "visible") send("read", path);
    }, 20_000);
    return () => window.clearTimeout(t);
  }, [path]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a) return;
      const url = new URL((a as HTMLAnchorElement).href, location.href);
      if (url.pathname === RESUME) send("resume_download", location.pathname);
      else if (url.origin !== location.origin && /^https?:$/.test(url.protocol))
        send("outbound", location.pathname);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
