import type { EmailMessage, EmailProvider } from "@portfolio/portfolio-sdk";

/** Local and CI: prints instead of sending. */
export class ConsoleEmail implements EmailProvider {
  constructor(private log: (line: string) => void = console.info) {}
  async send(m: EmailMessage) {
    this.log(`[email] to=${m.to} subject=${JSON.stringify(m.subject)} (${m.text.length} chars)`);
  }
}

type Fetch = typeof fetch;

/**
 * Resend's REST API (POST /emails), called with fetch so no vendor SDK is
 * bundled. A failed send throws; the message is already stored by then, so
 * the inbox never loses it.
 */
export class ResendEmail implements EmailProvider {
  constructor(
    private opts: { apiKey: string; from: string },
    private http: Fetch = fetch,
  ) {}

  async send(m: EmailMessage) {
    const res = await this.http("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.opts.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: this.opts.from,
        to: [m.to],
        subject: m.subject,
        text: m.text,
        ...(m.replyTo ? { reply_to: m.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Resend refused the email (${res.status})`);
  }
}
