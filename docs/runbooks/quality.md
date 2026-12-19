# Quality and security (Phase 11)

What is checked, how, and what is left for the owner. Measured on 10 December 2026.

## Accessibility

- `apps/web/e2e/quality.spec.ts` runs axe (WCAG 2.0/2.1/2.2 A and AA) on `/`, `/about`, `/projects`,
  a case study, `/blog`, `/contact` and `/search`, in the light and the dark theme. It also checks
  that the skip link is the first tab stop, and that every one of the first 12 tab stops shows a
  focus indicator. Colour contrast is part of the axe run, so it is checked in both themes.
- Found and fixed: the ⌘K button and the "SH" logo link had accessible names that didn't contain
  their visible text (WCAG 2.5.3 Label in Name). Names are now "Search ⌘K" and "SH, Md. Sabbir
  Hossain, home".
- Admin pages are not in the axe run; the admin is owner-only and uses stock shadcn/ui.

## SEO and sharing

- `sitemap.xml` (`app/sitemap.ts` → `server/loaders/sitemap.ts`): pages whose flag is `live`,
  published own posts, and case studies. Hidden, preview and coming-soon pages are left out. It is
  cached under the flag, article and project tags, so flipping a flag updates it with the nav.
- `robots.txt` (`app/robots.ts`): allows `/`, disallows `/admin`, `/api/` and `/search`, and names
  the sitemap.
- Canonical, description, Open Graph, Twitter card, Person and BlogPosting JSON-LD and the RSS feed
  were built in Phases 3 and 5; the e2e spec now asserts them.
- Still open: an Open Graph image. Pages share without a picture until one is uploaded as the
  default in the admin's `/settings` (SEO defaults) or per project and post.

## Lighthouse CI

`lighthouserc.json` and the `lighthouse` job in `ci.yml` run Lighthouse (mobile profile, 3 runs per
page) against the production build of `/`, `/about`, `/projects`, a case study, `/blog` and
`/contact`. Reports are kept as an artifact, never uploaded to a public service.

| Measure                          | Measured (local)       | Gate now                    | Plan target |
| -------------------------------- | ---------------------- | --------------------------- | ----------- |
| Accessibility                    | 100 on every page      | error below 100             | 100         |
| Best practices                   | 100                    | error below 100             | 100         |
| SEO                              | 100                    | error below 100             | 100         |
| CLS                              | 0 to 0.001             | error above 0.05            | under 0.05  |
| Performance (simulated mobile)   | 72–94, `/contact` 77   | error below 70 (median)     | 95          |
| LCP (simulated mobile)           | 3.1–3.9 s, `/contact` 4.4 s | error above 5 s (median) | under 2.0 s |
| Total blocking time              | 36–640 ms              | warning above 300 ms        | under 200 ms |

The performance and LCP gates are a floor to stop regressions, not the target. Lighthouse's
mobile profile simulates a Moto G Power on slow 4G with a 4× CPU slowdown; the same page, observed
without that simulation, painted its largest element at 1.2 s (equal to first contentful paint).
The gap is the JavaScript the phone must parse: about 430 KB over 30 requests, with roughly 63 KiB
unused on the home page. Raise the floors as the numbers improve, and re-measure on the Vercel
deployment before trusting any of this for the 95 target.

Levers, in order of expected effect: split the Command menu, Turnstile and Recharts out of the
first load; trim `unused-javascript`; inline or shrink the two render-blocking stylesheets (about
26 KB).

One change came out of this: `Reveal` (Blur Fade) was a client component that server-rendered its
content at `opacity: 0` until hydration. It is now CSS only (`theme.css`), so the text is visible
before JavaScript runs, and reduced motion removes the animation.

## Security headers and CSP

Every path gets `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and
`Strict-Transport-Security` (two years, subdomains included, no preload). `e2e/quality.spec.ts`
asserts them.

**Content Security Policy, and why there is no nonce.**

- Public pages: `script-src 'self' 'unsafe-inline'` plus Turnstile, Umami and Vercel's script hosts.
  Next.js streams its React payload and the theme bootstrap as inline scripts. SRI hashes don't cover
  inline scripts (tried: 53 inline scripts on the home page). Nonces would, but Next.js requires
  fully dynamic rendering for them, which turns off the static shell, CDN caching and Partial
  Prerendering that the performance targets rely on.
- What bounds the risk: stored Markdown goes through `rehype-sanitize`; JSON-LD escapes `<`; no
  user-supplied value reaches a script; `object-src 'none'`, `base-uri 'self'`,
  `form-action 'self'`, `frame-ancestors 'none'`.
- The admin (`apps/admin`): `src/proxy.ts` sets a tighter policy (`server/csp.ts`): same-origin scripts only, no
  third-party hosts, no frames, `connect-src 'self'`. It also keeps `'unsafe-inline'`, because the
  admin shell is prerendered under Cache Components and a prerendered shell cannot carry a
  per-request nonce. A strict admin policy needs its own root layout and fully dynamic rendering;
  revisit it if the admin ever accepts untrusted input.

## Threat-model review

The table in the plan (Admin) against the code and tests.

| Threat | Control in code | Evidence |
| ------ | --------------- | -------- |
| Another GitHub user signs in | Better Auth database hooks refuse any account or email that isn't the owner's; `requireOwner()` checks the id on every request; 404 | `e2e/admin.spec.ts`, `security.spec.ts` |
| Stolen session cookie | `httpOnly`, `sameSite: lax`, `useSecureCookies` in production, 7-day session; second factor expires in 12 h | `server/auth.ts`, `security.spec.ts` |
| Guessing TOTP or backup codes | Lockout after 5 failures, single-use codes | `security.spec.ts` |
| CSRF | Server actions check Origin; `trustedOrigins`; `sameSite: lax` | `server/auth.ts` |
| Stored XSS from content | `rehype-sanitize`, fixed component set, CSP (see above, bounded not eliminated) | `server/markdown.ts` |
| Tokens in a database dump | `encryptOAuthTokens`; AES-256-GCM for Vercel and Netlify tokens | `server/auth.ts`, `phase9.spec.ts` |
| SSRF through GitHub import | Fetches only GitHub hosts | `packages/integrations/src/github.ts` |
| Contact-form abuse | Turnstile verified on the server, honeypot, minimum fill time, rate limit | `server/actions/contact.ts`, `pages.spec.ts` |
| Admin discovery | 404 for non-owners, `noindex`, disallowed in `robots.txt`, absent from the sitemap | `quality.spec.ts` |
| Visitor privacy | No cookies, no stored IPs, daily-salted visitor hash | `phase9.spec.ts` |

Gaps found: none that block launch. Accepted: `'unsafe-inline'` scripts (above). Not yet verified
live: sign-in on the production domain, the OAuth callback URL, and the headers as Vercel serves
them (Vercel can add its own).

## Restore drill

`pnpm --filter @portfolio/db db:restore-drill <dump.sql>` loads a dump into a fresh SQLite file in a
temp directory and checks that it applies, passes `integrity_check` and `foreign_key_check`, and has
rows in `profile`, `project`, `section`, `feature_flag` and `setting`. With `DATABASE_URL` set it
also compares every table's row count with that database. It exits non-zero on any failure; a
corrupt dump was tried and fails.

Run locally on 10 December 2026 against the seeded database: 47 tables, 768 rows, all checks
passed, every table matched.

**Owner: the real drill (quarterly).** Needs the age private key and a production backup artifact:

```sh
# download the latest artifact "portfolio-db-<run id>" from the Nightly database backup run
age --decrypt -i backup.key -o db.sql.gz portfolio-….sql.gz.age
gunzip db.sql.gz
pnpm --filter @portfolio/db db:restore-drill db.sql      # add DATABASE_URL=… to compare with production
```

Then, to prove the app runs on it, create a Turso database from the dump
(`turso db create portfolio-restore --from-dump db.sql`), point a preview's `DATABASE_URL` at it,
click through the site and the admin, and destroy it (`turso db destroy portfolio-restore --yes`).
Tick the box in the plan only after this has been done once with a real artifact.

## Real-device and browser testing (owner)

Automated: Chromium only (Playwright). Not done and cannot be done from here: Safari, Firefox, an
Android phone and an iPhone. Check on each, in light and dark:

1. Home: sticky left column on desktop, one column and the Dock below 1024 px; the Blur Fade reveal
   (scroll-driven in Chrome and Safari 26, plays once on load in Firefox).
2. Theme toggle and "follow the system".
3. ⌘K / Ctrl K and the search page; keyboard-only through the header and a project card.
4. `/contact`: Turnstile renders and a message sends.
5. A case study and a blog post: code blocks, table of contents, share links.
6. Photo Booth card: the "wakes in up to a minute" badge and tooltip (touch: tap).
7. The admin (`https://admin.sabbirhossain.dev`): sign-in, second factor (a passkey on the phone, if registered), one edit.
8. Pinch-zoom to 200% and landscape: nothing clipped or overlapping.
