import { MESSAGE_STATUS, type MessageStatus } from "@/server/admin/sdk";
import Link from "next/link";
import { ActionButton } from "@/components/admin/action-button";
import { PageHeader } from "@/components/admin/page-header";
import { setMessageStatus } from "@/server/admin/actions";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";

export const metadata = { title: "Inbox" };

export default async function Inbox(props: PageProps<"/admin/inbox">) {
  const sp = await props.searchParams;
  const status = (MESSAGE_STATUS as readonly string[]).includes(String(sp.status))
    ? (sp.status as MessageStatus)
    : "new";
  const api = sdk.admin((await requireOwner()).owner);
  const page = await api.inbox.list({ status, limit: 50 });
  return (
    <>
      <PageHeader title="Inbox" />
      <nav aria-label="Status" className="mb-4 flex gap-2 text-sm">
        {MESSAGE_STATUS.map((s) => (
          <Link
            key={s}
            href={`/admin/inbox?status=${s}`}
            aria-current={s === status ? "page" : undefined}
            className="rounded-full border px-3 py-0.5 aria-[current=page]:bg-muted aria-[current=page]:font-semibold"
          >
            {s}
          </Link>
        ))}
      </nav>
      <ul className="grid gap-3">
        {page.items.map((m) => (
          <li key={m.id} className="grid gap-1 rounded-lg border p-4">
            <p className="font-medium">
              {m.subject || "(no subject)"}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                from {m.name} &lt;{m.email}&gt;
              </span>
            </p>
            <p className="text-xs text-muted-foreground">
              {m.createdAt.toISOString().slice(0, 16).replace("T", " ")}
              {m.spamReasons.length ? ` · spam: ${m.spamReasons.join(", ")}` : ""}
            </p>
            <p className="whitespace-pre-wrap text-sm">{m.body}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {MESSAGE_STATUS.filter((s) => s !== m.status).map((s) => (
                <ActionButton key={s} action={setMessageStatus.bind(null, m.id, s)}>
                  Mark {s}
                </ActionButton>
              ))}
              <a
                className="text-sm underline"
                href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}
              >
                Reply
              </a>
            </div>
          </li>
        ))}
      </ul>
      {!page.items.length && <p className="text-sm text-muted-foreground">No {status} messages.</p>}
    </>
  );
}
