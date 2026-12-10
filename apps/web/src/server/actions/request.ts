import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { env } from "../env";

/** The client IP from the platform's forwarding header; never stored as is. */
export async function clientIp(): Promise<string | null> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || h.get("x-real-ip") || null;
}

/** Keyed hash of the IP, for rate limits and the inbox (no raw IPs at rest). */
export function hashIp(ip: string | null): string {
  return createHmac("sha256", env.ANALYTICS_SECRET)
    .update(ip ?? "unknown")
    .digest("base64url")
    .slice(0, 32);
}
