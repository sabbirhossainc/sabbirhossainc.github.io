import type { ContactMessage, MessageStatus, Page } from "../domain/entities";
import { DomainError, notFound } from "../domain/errors";
import type { Owner } from "../domain/owner";
import type { EmailProvider, RateLimiter } from "../ports/infra";
import type { InboxRepository } from "../ports/repositories";
import { ContactInput, MessageStatusInput } from "../schemas";
import { afterWrite, type Shared } from "./shared";

export const MIN_FILL_MS = 3_000;
const LIMIT = { max: 5, windowMs: 60 * 60_000 };

export interface SubmitContext {
  /** Hash of the client IP (never the IP itself). */
  ipHash: string;
  /** Turnstile was verified on the server before this call. */
  humanVerified: boolean;
}

/**
 * Contact form: honeypot, minimum fill time and a rate limit decide; content
 * heuristics only mark spam. Everything is stored; the owner gets an email
 * for messages that aren't spam.
 */
export class InboxService {
  constructor(
    private d: Shared & {
      inbox: InboxRepository;
      email: EmailProvider;
      limiter: RateLimiter;
      ownerEmail: string;
    },
  ) {}

  async submit(raw: unknown, ctx: SubmitContext): Promise<{ received: true }> {
    const v = ContactInput.parse(raw);
    if (!ctx.humanVerified) throw new DomainError("FORBIDDEN", "Please complete the check");
    if (!(await this.d.limiter.consume(`contact:${ctx.ipHash}`, LIMIT.max, LIMIT.windowMs)))
      throw new DomainError("RATE_LIMITED", "Too many messages. Try again later.");

    const reasons: string[] = [];
    if (v.website) reasons.push("honeypot");
    if (this.d.clock.now().getTime() - v.startedAt < MIN_FILL_MS) reasons.push("too_fast");
    if ((v.body.match(/https?:\/\//g) ?? []).length > 3) reasons.push("many_links");
    const status: MessageStatus = reasons.length ? "spam" : "new";

    const id = await this.d.inbox.create({
      name: v.name,
      email: v.email,
      subject: v.subject,
      body: v.body,
      status,
      spamReasons: reasons,
      ipHash: ctx.ipHash,
    });
    if (status === "new") {
      // Best effort: the message is stored already, so a mail outage loses nothing.
      await this.d.email
        .send({
          to: this.d.ownerEmail,
          replyTo: v.email,
          subject: `New message: ${v.subject || v.name}`.slice(0, 150),
          text: `${v.name} <${v.email}>\n\n${v.body}\n\nInbox: /admin/inbox/${id}`,
        })
        .catch(() => undefined);
    }
    // Same answer either way, so bots learn nothing.
    return { received: true };
  }

  // ---- admin ----
  list(
    q: { status?: MessageStatus; limit?: number; offset?: number } = {},
  ): Promise<Page<ContactMessage>> {
    return this.d.inbox.list({
      ...(q.status ? { status: q.status } : {}),
      limit: Math.min(q.limit ?? 50, 200),
      offset: q.offset ?? 0,
    });
  }

  unreadCount(): Promise<number> {
    return this.d.inbox.countByStatus("new");
  }

  async setStatus(owner: Owner, raw: unknown): Promise<void> {
    const v = MessageStatusInput.parse(raw);
    if (!(await this.d.inbox.setStatus(v.id, v.status))) throw notFound("Message");
    await afterWrite(this.d, owner, "message.status", "contact_message", v.id, [], {
      status: v.status,
    });
  }
}
