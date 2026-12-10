# CI/CD runbook

What runs, what it needs, and the one-time setup that only the owner can do. Written in Phase 10;
the plan's CI/CD section is the design, this is the operating manual.

## Workflows

| File                | When                                    | What it does                                                                                                                                                                                                                                            |
| ------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ci.yml`            | Pull request into `v2` or `main`        | Jobs `checks` (format, lint, typecheck, Vitest incl. contract tests, boundaries), `migrations` (schema matches SQL; fresh apply; seed twice), `stories` (Ladle build), `e2e` (Playwright, English, incl. axe and header checks), `lighthouse` (Lighthouse CI on the production build), `pr-title` (Conventional Commits). No secrets needed. |
| `preview.yml`       | Pull request opened, pushed, closed     | Creates Turso database `pr-<n>`, migrates and seeds it, deploys a Vercel preview, comments the URL. Destroys the database on close. Skipped for forks.                                                                                                  |
| `deploy.yml`        | Push to `main`; run by hand (cutover)   | Migrates production, builds, deploys with the Vercel CLI, smoke-tests `SITE_URL`. `release-please` then opens or tags release PRs. Needs the owner's approval (environment `production`).                                                               |
| `backup.yml`        | Nightly 02:30 Dhaka                     | SQL dump of production Turso, proves it restores into SQLite, age-encrypts, keeps 90 days as an artifact.                                                                                                                                               |
| `publish-cron.yml`  | Every 15 minutes                        | `POST /api/cron/publish` (scheduled posts).                                                                                                                                                                                                             |
| `sync.yml`          | Daily 03:00 Dhaka, and by hand          | `POST /api/cron/sync` (GitHub repos, deploy info) then `/api/cron/rollup` (analytics daily totals, 90-day prune).                                                                                                                                       |
| `umami-backup.yml`  | Weekly                                  | `pg_dump` of Umami's Neon database, age-encrypted. See `umami-backup.md`.                                                                                                                                                                               |

Scheduled workflows only run from the default branch, and a manual run (`workflow_dispatch`) needs the
workflow file on it too, so set the default branch to `v2` until the cutover merge. While `main` is still the v1 site they do
nothing; they start when `v2` is merged at the cutover. Until `SITE_URL` and `CRON_SECRET` exist the
two cron workflows print a notice and succeed.

Vercel's own Git deploys are off (`apps/web/vercel.json`: `git.deploymentEnabled: false`), so a
deploy can never run before its migration.

## One-time setup (owner)

Do these after pushing `v2`. Nothing in the repo can do them for you.

### 1. Vercel project (b1e)

1. Create the project from this repo. **Root Directory: `apps/web`**, with "Include source files
   outside of the Root Directory" on (the default). Framework preset: Next.js.
2. Environment variables, per environment (Production, Preview). Names are the ones the code reads
   (`apps/web/.env.example`, `apps/web/src/server/env.ts`):
   `ADMIN_HOST` (production only: `admin.sabbirhossain.dev`; see `cutover.md`),
   `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `SECRET_BOX_KEY`, `ANALYTICS_SECRET`, `OWNER_EMAIL`,
   `OWNER_GITHUB_ID`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GITHUB_CLIENT_ID`,
   `GITHUB_CLIENT_SECRET`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`,
   `BLOB_READ_WRITE_TOKEN`, `CRON_SECRET`, and the Umami ones from `umami-backup.md`.
   Production refuses to start if a required one is missing.
   Previews get `DATABASE_URL`/`DATABASE_AUTH_TOKEN` from the workflow at deploy time, so leave those
   two unset for Preview.
3. Create a Vercel token (Account Settings → Tokens, scoped to the team that owns the project) and
   note the **org id** and **project id** (`.vercel/project.json` after `vercel link`, or Project →
   Settings).

Plan names `SECRETS_KEY` and `ANALYTICS_SALT_SEED`; the code's names are `SECRET_BOX_KEY` and
`ANALYTICS_SECRET`. Use the code's.

### 2. Turso (b1e)

1. Create the production database and a group (`turso group create default` if none).
2. Create an API token for the Platform API (`turso auth api-tokens mint ci`), and read the
   organisation slug (`turso org list`; your username on a personal account).
3. A read-only database token for the nightly backup:
   `turso db tokens create portfolio-prod --read-only`.

### 3. GitHub environments (Settings → Environments)

| Environment   | Required reviewers | Secrets                                                                                                      | Variables                                    |
| ------------- | ------------------ | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| `production`  | **you**            | `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`               | `SITE_URL` = `https://sabbirhossain.dev`     |
| `preview`     | none               | `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `TURSO_API_TOKEN`                                       | `TURSO_ORG`, `TURSO_GROUP` (default `default`) |
| `scheduled`   | **none** (a reviewer would stall every 15-minute run) | `CRON_SECRET` (same value as in Vercel), `TURSO_DATABASE_URL`, `TURSO_BACKUP_TOKEN` (the read-only token) | `SITE_URL`, `BACKUP_AGE_RECIPIENT` (an `age1…` public key) |
| `umami-backup`| none               | see `umami-backup.md`                                                                                        |                                              |

`TURSO_AUTH_TOKEN` in `production` is the read-write database token the migration needs.
Generate the age key pair once (`age-keygen -o backup.key`), put the public key in
`BACKUP_AGE_RECIPIENT`, and keep `backup.key` offline.

Also in Settings → Actions → General: allow GitHub Actions to create and approve pull requests
(release-please), and set workflow permissions to read-only by default.

### 4. Release PRs and CI

A pull request opened with the default `GITHUB_TOKEN` doesn't start other workflows, so release PRs
would sit with no checks and could not be merged under the ruleset. Create a fine-grained personal
access token (this repo; Contents and Pull requests: read/write) and add it as the repository
secret `RELEASE_PLEASE_TOKEN`. Without it the workflow still runs, but you would have to push an
empty commit to the release branch to trigger CI.

`release-please-config.json` pins the first release to `2.0.0` (`release-as`). **After v2.0.0 is
released, delete the `release-as` line**, or every later release PR will propose 2.0.0 again.

### 5. Branch rulesets

The first pull request into `v2` is the first run of every workflow; fix whatever it reports before
applying the rulesets.

```sh
gh auth login                                # as the repository owner
.github/scripts/apply-rulesets.sh v2         # now, once CI has run once on a PR
.github/scripts/apply-rulesets.sh main       # at the cutover, after v2 is merged
```

Both require a pull request (0 approvals, conversations resolved), the checks `checks`,
`migrations`, `stories`, `e2e`, `lighthouse` and `pr-title`, a branch that is up to date, no force pushes and no
deletion. `v2` allows squash merges only; `main` allows squash and merge commits, because the one-time
`v2 → main` cutover is a merge commit (edit `.github/rulesets/main.json` to squash only afterwards,
then run the script again).

GitHub only offers a check as "required" after it has run once, so open the first PR, let CI finish,
then apply the ruleset.

## Daily use

- **Open a PR** into `v2`: CI and a preview run; the preview URL lands in a comment. Sign-in on a
  preview URL fails unless that URL is a callback in the GitHub OAuth app.
- **Merge** with squash; the PR title becomes the commit, so it must be a Conventional Commit.
- **Deploy** happens on push to `main`. For the launch, run "Deploy production" by hand from `v2`
  with "seed" ticked (cutover steps in the plan).
- **Run a cron job now**: Actions → "Daily sync and rollup" → Run workflow.

## Backups and the restore drill

Nightly `backup.yml` produces `portfolio-<timestamp>.sql.gz.age` (artifact `portfolio-db-<run id>`,
90 days). The workflow already proves the dump restores into SQLite before encrypting it. A real
restore drill (quarterly; see `quality.md` for the scripted checks and the owner steps):

```sh
age --decrypt -i backup.key -o db.sql.gz portfolio-….sql.gz.age
gunzip db.sql.gz
turso db create portfolio-restore --from-dump db.sql      # or: sqlite3 restore.db < db.sql
# point a preview or local DATABASE_URL at it and click through the site and /admin
turso db destroy portfolio-restore --yes
```

Faster, within a day: `turso db create portfolio-restore --from-db portfolio-prod --timestamp
<RFC3339>`.

`pnpm db:dump > dump.sql` produces the same dump from any `DATABASE_URL`.

## Rollback

- **Bad release:** Vercel → Deployments → Instant Rollback to the previous production deployment,
  then fix forward.
- **Bad migration or data:** restore as above and point `DATABASE_URL` at the restored database.
  Migrations are expand-then-contract, so the previous release keeps working with the new schema.

The Playwright config has two projects since Phase 12: `en` (every spec but `bangla.spec.ts`) and
`bn` (only that spec, in a Bangla browser). Before building, the web server step runs
`packages/db/scripts/e2e-bn-live.ts`, which flips `locale.bn` to live in the throwaway local
database and refuses to touch anything but a `file:` URL. `ci.yml` runs `pnpm e2e`, so it needed no
change.

## What CI deliberately does not do yet

- **A nonce-based CSP**: ruled out for the public site (it needs fully dynamic rendering); see
  `quality.md` for the reasoning and the tighter `/admin` policy.
