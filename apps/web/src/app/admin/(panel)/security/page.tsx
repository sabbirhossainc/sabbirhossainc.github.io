import { headers } from "next/headers";
import { PageHeader } from "@/components/admin/page-header";
import {
  AddPasskey,
  NewBackupCodes,
  RemovePasskey,
  RevokeOthers,
  RevokeSession,
} from "@/components/admin/security-panels";
import { auth } from "@/server/auth";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";

export const metadata = { title: "Security" };

const when = (d: Date) => d.toISOString().replace("T", " ").slice(0, 16);

/** A rough device label from the user agent; enough to tell sessions apart. */
function device(ua: string | null | undefined) {
  if (!ua) return "Unknown device";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Firefox\//.test(ua)
      ? "Firefox"
      : /Chrome\//.test(ua)
        ? "Chrome"
        : /Safari\//.test(ua)
          ? "Safari"
          : "Browser";
  const os = /Windows/.test(ua)
    ? "Windows"
    : /iPhone|iPad/.test(ua)
      ? "iOS"
      : /Mac OS X/.test(ua)
        ? "macOS"
        : /Android/.test(ua)
          ? "Android"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return os ? `${browser} on ${os}` : browser;
}

export default async function Security() {
  const me = await requireOwner();
  const [f, sessions] = await Promise.all([
    sdk.internal.mfa().factors(me.owner.id),
    auth.api.listSessions({ headers: await headers() }),
  ]);
  const others = sessions.filter((s) => s.id !== me.sessionId);
  return (
    <>
      <PageHeader
        title="Security"
        description="Second factors and signed-in sessions. Changes here ask for a second factor from the last 10 minutes."
      />
      <div className="grid max-w-3xl gap-10">
        <section className="grid gap-2" aria-labelledby="totp-h">
          <h2 id="totp-h" className="font-heading text-lg font-semibold">
            Authenticator app
          </h2>
          <p className="text-sm">
            {f.totp ? "Set up. It is required and can’t be removed." : "Not set up yet."}
          </p>
        </section>

        <section className="grid gap-3" aria-labelledby="pk-h">
          <h2 id="pk-h" className="font-heading text-lg font-semibold">
            Passkeys
          </h2>
          <p className="text-sm text-muted-foreground">
            A passkey can stand in for the six-digit code. It is a second factor only: GitHub
            sign-in still comes first.
          </p>
          {f.passkeys.length ? (
            <ul className="divide-y rounded-md border" data-testid="passkeys">
              {f.passkeys.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                  <span>
                    <span className="font-medium">{p.name}</span>{" "}
                    <span className="text-muted-foreground">added {when(p.createdAt)} UTC</span>
                  </span>
                  <RemovePasskey id={p.id} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm">No passkeys yet.</p>
          )}
          <AddPasskey />
        </section>

        <section className="grid gap-3" aria-labelledby="bk-h">
          <h2 id="bk-h" className="font-heading text-lg font-semibold">
            Backup codes
          </h2>
          <p className="text-sm" data-testid="backup-left">
            {f.backupCodesLeft} of 10 left.
            {f.backupCodesLeft <= 3 && " Make new ones soon."}
          </p>
          <NewBackupCodes />
        </section>

        <section className="grid gap-3" aria-labelledby="ses-h">
          <h2 id="ses-h" className="font-heading text-lg font-semibold">
            Sessions
          </h2>
          <ul className="divide-y rounded-md border" data-testid="sessions">
            {sessions.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                <span>
                  <span className="font-medium">{device(s.userAgent)}</span>{" "}
                  <span className="text-muted-foreground">
                    since {when(s.createdAt)} UTC
                    {s.id === me.sessionId && " · this session"}
                  </span>
                </span>
                {s.id !== me.sessionId && <RevokeSession id={s.id} />}
              </li>
            ))}
          </ul>
          {others.length > 0 && <RevokeOthers />}
        </section>
      </div>
    </>
  );
}
