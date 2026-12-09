/**
 * Cloudflare Turnstile, verified on the server (siteverify). Cloudflare's
 * documented test secret "1x0000000000000000000000000000000AA" always passes
 * and "2x0000000000000000000000000000000AA" always fails, which is how e2e
 * runs without a real widget.
 */
export interface HumanCheck {
  verify(token: string, remoteIp: string | null): Promise<boolean>;
}

export const TURNSTILE_TEST_KEYS = {
  siteKey: "1x00000000000000000000AA",
  secretKey: "1x0000000000000000000000000000000AA",
} as const;

const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export class TurnstileCheck implements HumanCheck {
  constructor(
    private secret: string,
    private http: typeof fetch = fetch,
  ) {}

  async verify(token: string, remoteIp: string | null): Promise<boolean> {
    if (!token || token.length > 2048) return false;
    const body = new URLSearchParams({ secret: this.secret, response: token });
    if (remoteIp) body.set("remoteip", remoteIp);
    try {
      const res = await this.http(SITEVERIFY, {
        method: "POST",
        body,
        signal: AbortSignal.timeout(8_000),
      });
      if (!res.ok) return false;
      const data = (await res.json()) as { success?: boolean };
      return data.success === true;
    } catch {
      // Network trouble fails closed: the visitor can retry.
      return false;
    }
  }
}
