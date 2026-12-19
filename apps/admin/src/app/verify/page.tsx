import { Button } from "@portfolio/ui/components/button";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { VerifyFactors } from "@/components/admin/verify-factors";
import { signOut } from "@/server/admin/actions";
import { sdk } from "@/server/container";
import { requirePendingOwner, safeNext } from "@/server/guard";

export const metadata: Metadata = { title: "Second factor" };

async function Body({ searchParams }: { searchParams: PageProps<"/verify">["searchParams"] }) {
  await connection();
  const me = await requirePendingOwner();
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const fresh = one(sp.fresh) === "1";
  const f = await sdk.internal.mfa().factors(me.userId);
  return (
    <>
      <p className="text-sm text-muted-foreground">
        {fresh
          ? "This change needs a second factor from the last 10 minutes. Confirm it’s you to carry on."
          : "GitHub sign-in is step one. Confirm it’s you with a second factor."}
      </p>
      <VerifyFactors
        enrolled={f.totp}
        hasPasskeys={f.passkeys.length > 0}
        backupCodesLeft={f.backupCodesLeft}
        next={safeNext(one(sp.next))}
      />
    </>
  );
}

/** Step two of signing in, and the re-check before sensitive changes (D32). */
export default function Verify(props: PageProps<"/verify">) {
  return (
    <main id="main" className="grid flex-1 place-items-center bg-canvas p-6">
      <div
        data-slot="auth-card"
        className="grid w-full max-w-md gap-4 rounded-xl bg-panel p-6 shadow-raised ring-1 ring-line"
      >
        <h1 className="font-heading text-lg font-medium">Second factor</h1>
        <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
          <Body searchParams={props.searchParams} />
        </Suspense>
        <form action={signOut}>
          <Button type="submit" variant="ghost" size="sm">
            Sign out
          </Button>
        </form>
      </div>
    </main>
  );
}
