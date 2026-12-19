import { ActionButton } from "@/components/admin/action-button";
import { StatusBadge, StatusCallout } from "@/components/admin/status";
import { Page } from "@/components/admin/layout/page";
import { PageHeader } from "@/components/admin/page-header";
import { TokenForm } from "@/components/admin/token-form";
import { removeIntegrationToken, saveIntegrationToken } from "@/server/admin/actions";
import { sdk } from "@/server/container";
import { requireOwner } from "@/server/guard";

export const metadata = { title: "Integrations" };

const PROVIDERS = [
  {
    id: "vercel" as const,
    label: "Vercel",
    where: "vercel.com/account/tokens",
    steps: [
      "Create a token named “sabbirhossain.dev deploy status”, with the narrowest scope Vercel offers (a project or team when the projects live in one).",
      "Set an expiration, create it, and copy the token: Vercel shows it once.",
    ],
  },
  {
    id: "netlify" as const,
    label: "Netlify",
    where: "app.netlify.com/user/applications#personal-access-tokens",
    steps: [
      "New access token, same name, SAML option unticked, choose an expiration.",
      "Netlify documents no scopes, so the token can do anything your account can. This site only ever sends GET requests with it.",
    ],
  },
];

export default async function Integrations() {
  const api = sdk.admin((await requireOwner()).owner);
  const tokens = await api.integrations.list();
  return (
    <Page width="wide">
      <PageHeader
        title="Integrations"
        description="Vercel and Netlify tokens for deploy status on projects. Saving or removing a token asks for your second factor again. A token is tested with one read call first, stored encrypted, and shown here only by its last four characters."
      />
      <div className="grid max-w-3xl gap-6">
        {PROVIDERS.map((p) => {
          const t = tokens.find((x) => x.provider === p.id);
          const expired = t?.daysLeft !== null && t?.daysLeft !== undefined && t.daysLeft < 0;
          return (
            <section
              key={p.id}
              aria-labelledby={`${p.id}-h`}
              className="grid gap-3 rounded-md bg-card p-4 ring-1 ring-line"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id={`${p.id}-h`} className="font-medium">
                  {p.label}
                </h2>
                {t ? (
                  <p className="text-sm" data-testid={`${p.id}-status`}>
                    {expired ? (
                      <StatusBadge tone="danger">Expired</StatusBadge>
                    ) : (
                      <StatusBadge tone={t.expiringSoon ? "warning" : "success"}>
                        Connected
                      </StatusBadge>
                    )}
                    <span className="text-muted-foreground">
                      {" "}
                      · ends in {t.last4}
                      {t.expiresAt && ` · expires ${t.expiresAt.toISOString().slice(0, 10)}`}
                    </span>
                  </p>
                ) : (
                  <StatusBadge tone="neutral">Not connected</StatusBadge>
                )}
              </div>
              {t?.expiringSoon && (
                <StatusCallout tone={expired ? "danger" : "warning"}>
                  {expired
                    ? "This token has expired, so deploy status is paused."
                    : `This token expires in ${t.daysLeft} day${t.daysLeft === 1 ? "" : "s"}.`}{" "}
                  Create a new one, paste it below, then delete the old one at {p.label}.
                </StatusCallout>
              )}
              {t && (
                <p className="text-sm text-muted-foreground">
                  Last used {t.lastUsedAt ? t.lastUsedAt.toISOString().slice(0, 10) : "never"}.
                </p>
              )}
              <details className="text-sm">
                <summary className="cursor-pointer font-medium">
                  How to create a token ({p.where})
                </summary>
                <ol className="mt-2 grid list-decimal gap-1 pl-5 text-muted-foreground">
                  {p.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </details>
              <TokenForm provider={p.id} label={p.label} save={saveIntegrationToken} />
              {t && (
                <div>
                  <ActionButton
                    action={removeIntegrationToken.bind(null, p.id)}
                    variant="destructive"
                    success={`${p.label} token removed`}
                  >
                    Remove token
                  </ActionButton>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </Page>
  );
}
