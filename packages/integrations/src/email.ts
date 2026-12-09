import type { EmailMessage, EmailProvider } from "@portfolio/portfolio-sdk";

/** Local and CI: prints instead of sending. Resend arrives with the contact page (Phase 5). */
export class ConsoleEmail implements EmailProvider {
  constructor(private log: (line: string) => void = console.info) {}
  async send(m: EmailMessage) {
    this.log(`[email] to=${m.to} subject=${JSON.stringify(m.subject)} (${m.text.length} chars)`);
  }
}
