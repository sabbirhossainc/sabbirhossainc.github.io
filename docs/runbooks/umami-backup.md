# Umami: setup and backup

Umami runs as its own Vercel project at `stats.sabbirhossain.dev`, with a free Neon Postgres database
from the Vercel Marketplace (D52). These steps are the owner's; Claude cannot create the accounts.

## 1. Deploy Umami (g9e)

1. Vercel → Add New → Project → import the official `umami-software/umami` repo (fork it so updates are yours to pull).
2. Vercel → Storage → Marketplace → **Neon** → create a database and connect it to this project.
3. Environment variables on the Umami project:
   - `DATABASE_URL`: the **pooled** connection string (host contains `-pooler`).
   - `DIRECT_DATABASE_URL`: the **direct** connection string (no `-pooler`). Used for migrations and backups.
   - `APP_SECRET`: `openssl rand -base64 32`.
4. Deploy. The first build creates the tables.

## 2. Domain and first login (g9g)

1. Project → Domains → add `stats.sabbirhossain.dev`; at the DNS host add a `CNAME` for `stats` to the target Vercel shows.
2. Open `https://stats.sabbirhossain.dev`, sign in as `admin` / `umami`, and **change that password at once**
   (Profile → Password).
3. Settings → Websites → Add website: name `sabbirhossain.dev`, domain `sabbirhossain.dev`. Copy its **Website ID**.
4. Settings → Users → Create user: `portfolio-api`, role **View only**, a long random password. The dashboard
   uses it to read stats; it can't change anything.
5. In the portfolio's Vercel project set:
   - `NEXT_PUBLIC_UMAMI_WEBSITE_ID` = the Website ID (turns the tracking script on)
   - `UMAMI_URL` = `https://stats.sabbirhossain.dev`
   - `UMAMI_API_USERNAME` = `portfolio-api`, `UMAMI_API_PASSWORD` = its password
   - `CRON_SECRET` = `openssl rand -base64 32` (also a GitHub Actions secret, for the cron workflows in Phase 10)

   `NEXT_PUBLIC_` values are built into the app, so **redeploy** after changing it (Actions → Deploy production).
6. Check that Umami accepts the ID. This sends one test page view to `/__umami-check`:
   ```sh
   curl -s -X POST https://stats.sabbirhossain.dev/api/send -H 'content-type: application/json' \
     -H 'user-agent: Mozilla/5.0 (X11; Linux x86_64) Chrome/131.0' \
     -d '{"type":"event","payload":{"website":"<Website ID>","hostname":"sabbirhossain.dev","url":"/__umami-check"}}'
   ```
   A `{"cache":…}` answer means it works. `Website not found.` means the ID is wrong: copy it again from
   Settings → Websites → Edit. The site also has to send that same ID: `data-website-id` in its HTML.

Both Umami's own script and the portfolio's own events then record; **Admin → Analytics** has the source switch.
Also turn on **Web Analytics** and **Speed Insights** in the portfolio's Vercel project (Analytics tab); the
components are already in the layout and load only on Vercel.

## 3. Weekly backup (g9j)

`.github/workflows/umami-backup.yml` dumps Neon every Sunday, encrypts with age and keeps it 90 days.

1. Either reuse the portfolio backup key (its public key is the `BACKUP_AGE_RECIPIENT` variable, the private key is
   `.backup/backup.key`, git-ignored), or make a separate one with `age-keygen -o umami-backup.key`. **Keep the
   private key outside the repo, in a password manager.** The line starting `# public key: age1…` is the public key.
   age 1.4 makes post-quantum keys (`age1pq1…`); the workflows install a pinned age 1.4 for that reason, so don't
   switch them back to Ubuntu's `apt` package, which can't encrypt to them.
2. GitHub → Settings → Environments → new environment `umami-backup` → secrets:
   - `AGE_PUBLIC_KEY`: the `age1…` public key
   - `UMAMI_DIRECT_DATABASE_URL`: the Neon **direct** connection string
3. Actions → Umami backup → Run workflow once and check it is green.

## 4. Restore drill (do it once, then each quarter)

You need the PostgreSQL 17 client tools (`winget install PostgreSQL.PostgreSQL.17` on Windows; they land in
`C:\Program Files\PostgreSQL\17\bin`). `pg_restore` must be at least the version of `pg_dump` that made the dump.

1. Download the `umami-backup` artifact from a run and unzip it.
2. Decrypt with `-o`, not `>`: Windows PowerShell 5.1 rewrites redirected output as UTF-16, and `pg_restore`
   then says "input file does not appear to be a valid archive".
   ```sh
   age --decrypt -i umami-backup.key -o umami.dump umami-YYYYMMDDTHHMMSSZ.dump.age
   ```
   The file starts with `PGDMP` and is about the size of the `.age` file.
3. In the Neon console (Vercel → Storage → the database → Open in Neon), open the Umami project:
   - **Branches** → **Create branch** `restore-drill` from `main`. This is a Neon database branch, not a git
     branch, and it starts as a copy of production.
   - On that branch: **Databases** → **New database** `restore_drill`, same owner role as the Umami database.
     Restoring into the branch's copy of production would clash with the tables already there.
   - **Connect**: branch `restore-drill`, database `restore_drill`, connection pooling **off** (no `-pooler`
     in the host). Copy the string.
4. Restore. In PowerShell, keep the leading `&`, and keep the connection string in quotes:
   ```powershell
   & "C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" --no-owner --no-privileges --exit-on-error `
     --clean --if-exists --schema=public --dbname "<restore_drill connection string>" umami.dump
   ```
   Umami's tables are all in `public`. `--schema=public` skips Neon's `neon_auth` schema, which Neon creates in
   every new database (dumps made since 12 Dec 2026 leave it out anyway). `--clean --if-exists` lets you
   re-run it after a failed attempt. No output means success.
5. In the Neon SQL Editor, check the restored database against production:
   - `select count(*) from website;` should return 1 or more on `restore_drill`, which proves real rows came back.
   - `select count(*) from website_event;` on `restore_drill` should equal production or be a little lower:
     anything recorded after the backup is only in production.
6. Delete the `restore-drill` branch, which also removes `restore_drill`, and delete `umami.dump`: it is
   your analytics data, unencrypted.

Last drill: 12 Dec 2026, passed (`website_event` was 0 on both sides; Umami had recorded nothing yet).
