# Cutover and launch (Phase 13)

One sitting, about three hours. v1 stays online on GitHub Pages until step 4, so nothing breaks
if you stop part-way. Prepared and pushed on 10 Dec 2026: branch `v1` and the
annotated tag `v1.0.0` (both at `7532254`: the last v1 commit on `main`, `0d5d452`, plus a noindex meta tag and
an `X-Robots-Tag` header in `vercel.json`), and the orphan branch
`pages-redirect` (`index.html`, `404.html`, `.nojekyll`; forwards every path to sabbirhossain.dev).

## Before you start (gate)

Owner-reported done on 10 Dec 2026: new v2 Vercel project (Root Directory `apps/web`, Production Branch `v2`,
Production env vars, Blob store), Turso database and tokens, Resend domain, GitHub environments and secrets,
age key pair (`BACKUP_AGE_RECIPIENT` set; private key kept in the git-ignored `.backup/` and a second copy
elsewhere). Still to confirm in practice: a green first pull request and a successful Deploy production run.

**Default branch:** a manual workflow only appears in the Actions tab if its file is on the default branch, and
`main` (v1) has no workflows. Before step 2, set Settings → General → Default branch to `v2` (Pages still
publishes `main` or `pages-redirect` explicitly, so it is unaffected). After the `v2` → `main` merge (step 5),
switch the default branch back to `main`.

- [ ] Phase 10 setup done (`docs/runbooks/ci-cd.md`): Vercel project (Root Directory `apps/web`), Turso
      production database, GitHub environments and secrets, `SITE_URL=https://sabbirhossain.dev`.
- [ ] Vercel env vars set for Production: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GITHUB_CLIENT_ID`/`_SECRET`
      (OAuth app callback `https://sabbirhossain.dev/api/auth/callback/github`), `OWNER_EMAIL`, `OWNER_GITHUB_ID`,
      `SECRET_BOX_KEY`, `ANALYTICS_SECRET`, `CRON_SECRET`, `RESEND_API_KEY`, `BLOB_READ_WRITE_TOKEN`,
      Turnstile keys, Umami variables.
- [ ] `sabbirhossain.dev` and `www` attached in Vercel, DNS live, Resend SPF/DKIM/DMARC verified.
- [ ] A pull request into `v2` has gone green (CI, Lighthouse), so the rulesets can be applied.
- [ ] Authenticator app ready. You will enrol TOTP at the first sign-in and must save the ten backup codes.

## Admin at admin.sabbirhossain.dev

The admin has its own host. In the v2 Vercel project (Production) set `ADMIN_HOST=admin.sabbirhossain.dev` and
`BETTER_AUTH_URL=https://admin.sabbirhossain.dev` (Preview and local leave `ADMIN_HOST` unset). Then:

1. Namecheap → Advanced DNS → CNAME, host `admin`, value as Vercel shows when you add the domain.
2. v2 project → Settings → Domains → add `admin.sabbirhossain.dev` (now, it does not touch the live site).
3. GitHub → Settings → Developer settings → OAuth Apps → the production app: Homepage
   `https://admin.sabbirhossain.dev`, callback `https://admin.sabbirhossain.dev/api/auth/callback/github`.
4. Redeploy so the variables apply. The admin is then at `https://admin.sabbirhossain.dev/admin`; `/admin` on
   `sabbirhossain.dev` answers 404 and the admin host serves nothing else. Passkeys are tied to the host, so
   register them after this is live. Pages marked "preview" are visible only to a signed-in owner, and the owner
   is signed in only on the admin host, so use `/admin/preview` there to look at them.

Because the admin host is separate, you can sign in and enter content **before** `sabbirhossain.dev` moves.

## 0. Keep v1 alive at v1.sabbirhossain.dev (do this before step 2)

Status, 10 Dec 2026: items 1 to 4 are **done** (`v1.sabbirhossain.dev` is valid and returns
`X-Robots-Tag: noindex, nofollow`). Item 5 is in progress; the domain `sabbirhossain.dev` is bought at Namecheap
and still attached to the old project.

The existing Vercel project (v1, domain already attached) becomes the archive; v2 gets a **new** Vercel project.

1. ~~`git push -u origin v1 && git push origin v1.0.0`~~ done (also `v2` and `pages-redirect`).
2. Old project → Settings → Git → **Production Branch = `v1`**. Do this before v2 reaches `main`, or the
   merge makes it build the monorepo and v1 breaks. Changing the setting builds nothing: redeploy the `v1`
   build with "Use production environment". The old project had Node.js 16.x, which Vercel rejects; set it to a
   current version (v1 is static: Framework Other, no build or install command).
3. Namecheap → Advanced DNS → add CNAME, host `v1`, value `cname.vercel-dns.com` (use the value Vercel shows).
4. Old project → Settings → Domains → add `v1.sabbirhossain.dev`; check it loads v1.
5. New project (import the repo, then type the Root Directory in Settings → General, because the import
   picker lists folders from `main`, which has no `apps/web` until the cutover merge): Root Directory `apps/web`, Production Branch `v2`, env vars as in `ci-cd.md`. Its token, org id
   and project id go in the GitHub secrets. Do not attach the apex domain yet.

At step 2 below, just before deploying: remove `sabbirhossain.dev` and `www` from the old project, add them to
the new one. The apex and `www` DNS records stay as they are (both projects are on Vercel). Keep the old project
until you trust v2; it is also the rollback.

## 1. Archive v1 (b10b)

```sh
git fetch origin
git push -u origin v1
git push origin v1.0.0
git push -u origin pages-redirect       # harmless until Pages uses it
```

## 2. Go live from v2 (b10a)

1. Push `v2` if it is not already up to date, and check the default branch is `v2` (see the gate above).
2. Actions → **Deploy production** → Run workflow → branch `v2`, tick **seed**. Approve the `production`
   environment. It migrates Turso, seeds (including the Bangla rows), builds, deploys and smoke tests.
3. Sign in at `https://sabbirhossain.dev/admin`: GitHub, then enrol TOTP, save backup codes.
4. In the admin: upload the phone-free résumé (`/admin/profile`), set the default Open Graph image
   (`/admin/settings`), write the case-study bodies and 1–3 blog posts, check Flags (growth pages stay hidden).
5. Skim the Bangla in `/bn` (preview) and press "I have skimmed the Bangla" on the dashboard.

## 3. Check end to end (b10c)

- [ ] `/`, `/about`, `/projects`, a case study, `/blog`, `/contact` (send a test message, see it in the inbox and your email), `/search`, `/rss.xml`, `/sitemap/en.xml`, `/robots.txt`
- [ ] `/pdf/sabbir_hossain_resume.pdf` downloads and has no phone number
- [ ] Sign out, sign in again with the second factor; add a passkey on this host
- [ ] A non-owner (private window, another GitHub account) gets 404 on `/admin`
- [ ] Switch `locale.bn` to **live** in Admin → Flags when you are happy with `/bn`

## 4. Redirect github.io at once (b10d)

Settings → Pages → Deploy from a branch → `pages-redirect` / (root) → Save. Do not set a custom domain
there and do not rename the repo. Check `https://sabbirhossainc.github.io/`, a deep link such as
`/pdf/sabbir_hossain_resume.pdf` and a made-up path: each should land on the same path at sabbirhossain.dev.

## 5. Merge v2 into main (b10e)

1. Open a PR `v2` → `main`; wait for CI.
2. **Create a merge commit** (not squash). `deploy.yml` runs once more (no-op migrations) and
   release-please opens the `v2.0.0` release PR; merge it.
3. Then (done 11 Dec 2026): remove `release-as` from `release-please-config.json`; run `.github/scripts/apply-rulesets.sh main`
   (edit `.github/rulesets/main.json` to squash only afterwards and run it again); add `lighthouse` to the
   required checks if it is missing.
4. Settings → General → Default branch → back to `main`.
5. Tidy: `git switch main && git pull --ff-only && git tag -l "v*"` shows `v1.0.0` and `v2.0.0`.

## 6. After launch

- [ ] Google Search Console: add `sabbirhossain.dev`, submit `https://sabbirhossain.dev/sitemap/en.xml` now, and `/sitemap/bn.xml` once `locale.bn` is live (it is empty in preview) (p7c; there is no `/sitemap.xml`)
- [ ] GitHub bio, LinkedIn headline and résumé say "Full-stack Developer" and link sabbirhossain.dev (p7d)
- [ ] Follow `umami-backup.md` and the restore drill in `quality.md` if not done
- [ ] Re-measure Lighthouse on the Vercel deployment

## Rollback

- **Bad release:** Vercel Instant Rollback, then fix forward.
- **Bad data or migration:** Turso point-in-time restore (1 day on Free) or the nightly dump; repoint `DATABASE_URL`, redeploy.
- **Abort the launch:** Pages → `v1` / (root) puts v1 back within minutes. If step 5 happened, revert with a PR
  (`git revert -m 1 <merge-sha>`). `v2` and `v1.0.0` stay intact.
