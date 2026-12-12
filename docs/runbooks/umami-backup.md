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

1. Download the `umami-backup` artifact from a run; unzip it.
2. `age --decrypt -i umami-backup.key umami-YYYYMMDDTHHMMSSZ.dump.age > umami.dump`
3. In Neon create a **branch** of the Umami database (never restore over production).
4. `pg_restore --no-owner --no-privileges --dbname "<branch direct connection string>" umami.dump`
5. Point a local Umami (or the Neon console SQL editor) at the branch and check `select count(*) from website_event;`
   matches production within a few rows. Delete the branch.
