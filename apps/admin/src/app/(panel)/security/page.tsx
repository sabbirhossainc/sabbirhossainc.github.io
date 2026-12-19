import { headers } from "next/headers";
import { Page } from "@/components/admin/layout/page";
import { PageHeader } from "@/components/admin/layout/page-header";
import { DangerZone, SettingsCard, SettingsRow } from "@/components/admin/layout/settings";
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
    <Page width="narrow">
      <PageHeader
        title="Security"
        description="Second factors and signed-in sessions. Changes here ask for a second factor from the last 10 minutes."
      />
      <SettingsCard title="Second factors">
        <SettingsRow
          label="Authenticator app"
          description={f.totp ? "Set up. It is required and can’t be removed." : "Not set up yet."}
        />
        <SettingsRow
          label="Backup codes"
          description={
            <span data-testid="backup-left">
              {f.backupCodesLeft} of 10 left.
              {f.backupCodesLeft <= 3 && " Make new ones soon."}
            </span>
          }
        >
          <NewBackupCodes />
        </SettingsRow>
      </SettingsCard>

      <SettingsCard title="Passkeys">
        <SettingsRow
          label="Add a passkey"
          description="A passkey can stand in for the six-digit code. It is a second factor only: GitHub sign-in still comes first."
        >
          <AddPasskey />
        </SettingsRow>
        {f.passkeys.length ? (
          <ul data-testid="passkeys">
            {f.passkeys.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between gap-3 border-b border-line px-5 py-3 text-sm last:border-b-0"
              >
                <span>
                  <span className="font-medium">{p.name}</span>{" "}
                  <span className="text-muted-foreground">added {when(p.createdAt)} UTC</span>
                </span>
                <RemovePasskey id={p.id} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-3 text-sm text-muted-foreground">No passkeys yet.</p>
        )}
      </SettingsCard>

      <SettingsCard title="Sessions">
        <ul data-testid="sessions">
          {sessions.map((s) => (
            <li
              key={s.id}
              className="flex items-center justify-between gap-3 border-b border-line px-5 py-3 text-sm last:border-b-0"
            >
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
      </SettingsCard>

      <DangerZone>
        <SettingsRow
          label="Sign out everywhere else"
          description={
            others.length
              ? `Ends the other ${others.length === 1 ? "session" : `${others.length} sessions`} at once. This one stays signed in.`
              : "There are no other sessions to end."
          }
        >
          {others.length > 0 && <RevokeOthers />}
        </SettingsRow>
      </DangerZone>
    </Page>
  );
}
