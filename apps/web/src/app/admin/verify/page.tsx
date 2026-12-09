import { Button } from "@portfolio/ui/components/button";
import type { Metadata } from "next";
import { signOut } from "@/server/admin/actions";

export const metadata: Metadata = { title: "Second factor" };

/**
 * Phase 8 puts TOTP, passkeys and backup codes here. Until then no session
 * can pass the second-factor check, so the admin stays closed outside
 * `next dev` with ADMIN_DEV_SKIP_MFA=1.
 */
export default function Verify() {
  return (
    <main id="main" className="mx-auto grid w-full max-w-md flex-1 content-center gap-4 p-6">
      <h1 className="font-heading text-2xl font-semibold">Second factor</h1>
      <p className="text-sm text-muted-foreground">
        The admin needs a second factor after GitHub sign-in: a TOTP code, a passkey or a backup
        code. Setting one up arrives in the next build phase, so the admin is closed for now.
      </p>
      <form action={signOut}>
        <Button type="submit" variant="outline">
          Sign out
        </Button>
      </form>
    </main>
  );
}
