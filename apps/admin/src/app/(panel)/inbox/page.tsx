import { Skeleton } from "@portfolio/ui/components/skeleton";
import { Suspense } from "react";
import { MESSAGE_STATUS, type MessageStatus } from "@/server/admin/sdk";
import { ActionButton } from "@/components/admin/action-button";
import { PageHeader } from "@/components/admin/page-header";
import { setMessageStatus } from "@/server/admin/actions";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";
import { Page } from "@/components/admin/layout/page";
import { EmptyState } from "@/components/admin/layout/states";
import { SegmentedLinks } from "@/components/admin/layout/segmented";

export const metadata = { title: "Inbox" };

export default function Inbox(props: PageProps<"/inbox">) {
  return (
    <Page width="wide">
      <Suspense fallback={<InboxSkeleton />}>
        <InboxContent searchParams={props.searchParams} />
      </Suspense>
    </Page>
  );
}

async function InboxContent({ searchParams }: Pick<PageProps<"/inbox">, "searchParams">) {
  const sp = await searchParams;
  const status = (MESSAGE_STATUS as readonly string[]).includes(String(sp.status))
    ? (sp.status as MessageStatus)
    : "new";
  const api = sdk.admin((await requireOwner()).owner);
  const page = await api.inbox.list({ status, limit: 50 });
  // Only when this view is empty: is the whole inbox empty, or just this tab?
  const anyAtAll = page.total > 0 || (await api.inbox.list({ limit: 1 })).total > 0;
  return (
    <>
      <PageHeader
        title="Inbox"
        count={page.total}
        description="Messages from the contact form, newest first."
      />
      <SegmentedLinks
        label="Status"
        className="mb-4"
        current={status}
        items={MESSAGE_STATUS.map((s) => ({
          value: s,
          label: s[0]!.toUpperCase() + s.slice(1),
          href: `/inbox?status=${s}`,
        }))}
      />
      <ul className="grid gap-3">
        {page.items.map((m) => (
          <li key={m.id} className="grid gap-1 rounded-md bg-card p-4 ring-1 ring-line">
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
      {!page.items.length &&
        (!anyAtAll ? (
          <EmptyState title="No messages yet">
            Messages from the contact form appear here as they arrive.
          </EmptyState>
        ) : status === "new" ? (
          <EmptyState title="No new messages">
            New messages from the contact form appear here. Ones you have read or archived are under
            their own tabs.
          </EmptyState>
        ) : (
          <EmptyState title={`No ${status} messages`}>
            Messages you mark {status} are listed here.
          </EmptyState>
        ))}
    </>
  );
}

function InboxSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading messages">
      <div className="mb-8 grid gap-2">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-full max-w-md" />
      </div>
      <Skeleton className="mb-4 h-8 w-64 rounded-md" />
      <div className="grid gap-3">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-md" />
        ))}
      </div>
    </div>
  );
}
