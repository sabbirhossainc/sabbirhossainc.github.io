import { ActionButton } from "./action-button";
import { refreshDeploy, syncProject, unlockProjectField } from "@/server/admin/actions";

interface Props {
  id: string;
  sourceRepo: string | null;
  repoPrivate: boolean;
  origin: "github" | "manual";
  stars: number;
  lastSyncedAt: Date | null;
  lockedFields: string[];
  deployProvider: "vercel" | "netlify" | "none";
  deployState: string | null;
  deployUrl: string | null;
  lastDeployedAt: Date | null;
}

const when = (d: Date | null) =>
  d ? d.toISOString().replace("T", " ").slice(0, 16) + " UTC" : "never";

/** GitHub sync and deploy status for one project, above its edit form. */
export function ProjectSyncPanel(p: Props) {
  if (p.origin === "manual" && p.deployProvider === "none") return null;
  const unlock = (f: string) => unlockProjectField.bind(null, p.id, f);
  return (
    <section
      aria-label="GitHub and deploy"
      className="mb-6 grid max-w-3xl gap-4 rounded-lg border p-4 text-sm"
    >
      {p.sourceRepo && (
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p>
              <span className="font-semibold">GitHub</span> ·{" "}
              {p.repoPrivate ? (
                <span>{p.sourceRepo} (private)</span>
              ) : (
                <a
                  href={`https://github.com/${p.sourceRepo}`}
                  className="underline underline-offset-4"
                  rel="noreferrer"
                >
                  {p.sourceRepo}
                </a>
              )}{" "}
              · ★ {p.stars} · synced {when(p.lastSyncedAt)}
            </p>
            {!p.repoPrivate && (
              <ActionButton action={syncProject.bind(null, p.id)} success="Synced">
                Sync now
              </ActionButton>
            )}
          </div>
          {p.lockedFields.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground">Edited by hand, so sync skips:</span>
              {p.lockedFields.map((f) => (
                <ActionButton key={f} action={unlock(f)} size="xs" success={`${f} unlocked`}>
                  {f} · unlock
                </ActionButton>
              ))}
            </div>
          )}
        </div>
      )}
      {p.deployProvider !== "none" && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p>
            <span className="font-semibold">Deploy</span> · {p.deployProvider} ·{" "}
            <span data-testid="deploy-state">{p.deployState ?? "not checked"}</span>
            {p.deployUrl && (
              <>
                {" "}
                ·{" "}
                <a href={p.deployUrl} className="underline underline-offset-4" rel="noreferrer">
                  {p.deployUrl.replace(/^https:\/\//, "")}
                </a>
              </>
            )}{" "}
            · last deploy {when(p.lastDeployedAt)}
          </p>
          <ActionButton action={refreshDeploy.bind(null, p.id)} success="Deploy status refreshed">
            Check deploy
          </ActionButton>
        </div>
      )}
    </section>
  );
}
