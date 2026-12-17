import { Button } from "@portfolio/ui/components/button";
import Link from "next/link";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { signOut } from "@/server/admin/actions";
import { ADMIN_NAV } from "@/server/admin/entities";
import { env } from "@/server/env";
import { requireOwner } from "@/server/guard";

async function Shell({ children }: { children: React.ReactNode }) {
  const me = await requireOwner();
  return (
    <div className="flex min-h-full flex-1 flex-col md:flex-row">
      <aside className="border-b p-4 md:sticky md:top-0 md:h-dvh md:w-60 md:shrink-0 md:overflow-y-auto md:border-r md:border-b-0">
        <div className="mb-4 flex items-center justify-between gap-2">
          <Link href="/admin" className="font-heading font-semibold">
            sabbirhossain.dev
          </Link>
          <a
            href={env.SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted-foreground underline-offset-4 hover:underline"
          >
            View site
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
        <AdminNav groups={ADMIN_NAV} />
        <form action={signOut} className="mt-6 grid gap-1">
          <p className="truncate text-xs text-muted-foreground" title={me.email}>
            Signed in as {me.name}
          </p>
          <Button type="submit" variant="outline" size="sm">
            Sign out
          </Button>
        </form>
      </aside>
      <main id="main" className="min-w-0 flex-1 p-4 md:p-8">
        {children}
      </main>
    </div>
  );
}

/** Everything under here is owner-only; the guard runs on every request. */
export default function Panel({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-sm text-muted-foreground">Loading…</p>}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
