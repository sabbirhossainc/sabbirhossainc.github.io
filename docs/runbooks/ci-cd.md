# CI/CD runbook

What runs, what it needs, and the one-time setup that only the owner can do. Written in Phase 10;
the plan's CI/CD section is the design, this is the operating manual.

## Workflows

| File                | When                                    | What it does                                                                                                                                                                                                                                            |
| ------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ci.yml`            | Pull request into `main`                | Jobs `checks` (format, lint, typecheck, Vitest incl. contract tests, boundaries), `migrations` (schema matches SQL; fresh apply; seed twice), `stories` (Ladle build), `e2e` (Playwright, English, incl. axe and header checks), `lighthouse` (Lighthouse CI on the production build), `pr-title` (Conventional Commits). No secrets needed. |
| `deploy.yml`        | Push to `main`; run by hand (cutover)   | Migrates production, then builds and deploys the public site and the admin with the Vercel CLI (public first), smoke-tests `SITE_URL` and, once set, `ADMIN_URL`. `release-please` then opens or tags release PRs. Needs the owner's approval (environment `production`).                                                               |
| `backup.yml`        | Nightly 02:30 Dhaka                     | SQL dump of production Turso, proves it restores into SQLite, age-encrypts, keeps 90 days as an artifact.                                                                                                                                               |
| `publish-cron.yml`  | Every 15 minutes                        | `POST /api/cron/publish` (scheduled posts).                                                                                                                                                                                                             |
| `sync.yml`          | Daily 03:00 Dhaka, and by hand          | `POST /api/cron/sync` (GitHub repos, deploy info) then `/api/cron/rollup` (analytics daily totals, 90-day prune).                                                                                                                                       |
| `umami-backup.yml`  | Weekly                                  | `pg_dump` of Umami's Neon database, age-encrypted. See `umami-backup.md`.                                                                                                                                                                               |

Scheduled workflows only run from the default branch (`main`), and a manual run (`workflow_dispatch`)
needs the workflow file there too. Until `SITE_URL` and `CRON_SECRET` exist the two cron workflows print
a notice and succeed.

Vercel's own Git deploys are off (each app's `vercel.json`: `git.deploymentEnabled: false`), so a
deploy can never run before its migration.

## One-time setup (owner)

Done for the launch (December 2026); kept as the reference for rebuilding the setup. Nothing in the repo
can do them for you.

### 1. Vercel projects (b1e; the admin project since split-admin-app)

Two projects from this repo, one per app. Both: Framework preset Next.js, "Include source files outside
of the Root Directory" on (the default), Git deploys off (each app's `vercel.json`).

1. **Public site:** Root Directory `apps/web`, domain `sabbirhossain.dev`.
2. **Admin:** Root Directory `apps/admin`, domain `admin.sabbirhossain.dev`.
3. Environment variables, for Production only (there are no preview deployments; CI tests local builds).
   Names are the ones the code reads (`packages/server/src/env.ts`); each app's `.env.example` lists its set.
   Production refuses a request that needs a missing one.
   - **Both, same value:** `DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `SECRET_BOX_KEY`, `ANALYTICS_SECRET`,
     `OWNER_EMAIL`, `OWNER_GITHUB_ID`, `BETTER_AUTH_SECRET`, `REVALIDATE_SECRET`, `BLOB_READ_WRITE_TOKEN`,
     `RESEND_API_KEY`.
   - **Public only:** `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `CRON_SECRET`, and
     `NEXT_PUBLIC_UMAMI_WEBSITE_ID` from `umami-backup.md`.
   - **Admin only:** `SITE_URL` (`https://sabbirhossain.dev`), `BETTER_AUTH_URL`
     (`https://admin.sabbirhossain.dev`), `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and the Umami
     website id and API user from `umami-backup.md`.
4. Create a Vercel token (Account Settings → Tokens, scoped to the team that owns the projects) and
   note the **org id** and both **project ids** (Project → Settings).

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
| `production`  | **you**            | `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` (public), `VERCEL_ADMIN_PROJECT_ID`, `VERCEL_ADMIN_TOKEN` and `VERCEL_ADMIN_ORG_ID` (only when the admin project has its own scope or token), `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | `SITE_URL` = `https://sabbirhossain.dev`, `ADMIN_URL` = `https://admin.sabbirhossain.dev` (set it once the domain points at the admin project) |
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

The first release (`v2.0.0`) was pinned with `release-as`; that line was removed after the release, so
release-please now picks the version from the commits. Release PRs are opened with the default token unless
`RELEASE_PLEASE_TOKEN` is set, so their checks don't start: close and reopen the PR to run CI.

### 5. Branch rulesets

```sh
gh auth login                                # as the repository owner
.github/scripts/apply-rulesets.sh            # applies .github/rulesets/main.json; safe to run again
```

`main` requires a pull request (0 approvals, conversations resolved), the checks `checks`,
`migrations`, `stories`, `e2e`, `lighthouse` and `pr-title`, a branch that is up to date, no force pushes and no
deletion, and squash merges only. (During the rebuild a `v2` branch had its own ruleset and `main` also allowed
merge commits for the one-time `v2 → main` cutover; both were removed after the v2.0.0 release.)

GitHub only offers a check as "required" after it has run once, so open the first PR, let CI finish,
then apply the ruleset.

## Daily use

- **Open a PR** into `main`: CI runs (format, lint, types, unit, migrations, stories, e2e, Lighthouse) on a
  local build. There are no preview deployments: `preview.yml` was removed after launch.
- **Merge** with squash; the PR title becomes the commit, so it must be a Conventional Commit.
- **Deploy** happens on push to `main`, after you approve the `production` environment. Run it by hand
  (Actions → Deploy production) to redeploy; tick "seed" only for an empty database.
- **Run a cron job now**: Actions → "Daily sync and rollup" → Run workflow.

## Backups and the restore drill

Nightly `backup.yml` produces `portfolio-<timestamp>.sql.gz.age` (artifact `portfolio-db-<run id>`,
90 days). The workflow already proves the dump restores into SQLite before encrypting it. A real
restore drill (quarterly; see `quality.md` for the scripted checks and the owner steps):

```sh
age --decrypt -i backup.key -o db.sql.gz portfolio-….sql.gz.age
gunzip db.sql.gz
turso db create portfolio-restore --from-dump db.sql      # or: sqlite3 restore.db < db.sql
# point a local DATABASE_URL at it and click through the site and /admin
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
