# Bangla at /bn (Phase 12)

## How it fits together

- English lives at the bare URLs (`/about`), Bangla under `/bn` (`/bn/about`). next-intl routing
  uses `localePrefix: "as-needed"`; `localeDetection` and the automatic cookie are off, so only the
  language switcher ever writes `NEXT_LOCALE`.
- A bare `/` with `NEXT_LOCALE=bn` redirects to `/bn` (only while `locale.bn` is live). Anyone else
  gets English plus a dismissible hint bar when their browser prefers Bangla. There is no
  server-side redirect on `Accept-Language`.
- The `locale.bn` flag: **hidden** = `/bn` is a 404; **preview** = renders, `noindex`, no switcher,
  no hreflang, not in the sitemap; **live** = everything on.
- Missing Bangla falls back to English with `lang="en"` on the English text. Pages that are mostly
  fallback are `noindex`; hreflang and sitemap alternates appear only where both versions exist.
- Sitemaps are per language: `/sitemap/en.xml` and `/sitemap/bn.xml`; the Bangla feed is
  `/bn/rss.xml`.
- Interface text: `apps/web/messages/{en,bn}.json` (labels and switcher) and the default theme's
  `strings.ts` (theme chrome). A Vitest check keeps the two catalogues in step.

## Writing Bangla

Style guide: চলিত ভাষা, "আপনি"; product and tech names stay in Latin script; ফ্রন্টএন্ড, ব্যাকএন্ড,
ডাটাবেস, অ্যাপ; দাঁড়ি (।) not a full stop; never type digits or dates, the site formats them with
`Intl` (`bn-BD`). The job title "Full-stack Developer" stays Latin. The seeded Bangla is in
`packages/db/src/seed/data-bn.ts`.

## Admin

Each list has English | বাংলা tabs. On the Bangla tab every row shows a status: **Done**, **Needs
review**, **Outdated** (the English changed after the Bangla) or **Missing**. The dashboard shows
the coverage. "I have skimmed the Bangla" stores one timestamp (setting `i18n.skimmedAt`) and turns
Needs review into Done.

## Launch

Existing databases need `pnpm db:seed` to add the Bangla rows (it only inserts what is missing).
Then, in Admin → Flags, set `locale.bn` to **live**.
