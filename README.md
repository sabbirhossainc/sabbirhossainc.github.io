# sabbirhossain.dev (v2)

Full-stack portfolio of Md. Sabbir Hossain. pnpm + Turborepo monorepo (D33).

| Path                     | What                                                                     |
| ------------------------ | ------------------------------------------------------------------------ |
| `apps/web`               | The public site: Next.js 16 (App Router, Tailwind v4, `cacheComponents`) |
| `apps/admin`             | The admin (admin.sabbirhossain.dev): its own Next.js 16 app and look     |
| `packages/server`        | Server code both apps share: env, composition root, Markdown             |
| `packages/portfolio-sdk` | Typed SDK: the only way the UI reads or writes data                      |
| `packages/db`            | Drizzle schema and migrations for SQLite / Turso                         |
| `packages/integrations`  | GitHub, Vercel, Netlify, Umami, Resend adapters                          |
| `packages/config`        | Shared TypeScript config                                                 |
| `docs/`                  | Phase 0 baseline and content drafts                                      |

```sh
pnpm install
pnpm dev          # public site http://localhost:3000, admin http://localhost:3001/admin
pnpm typecheck && pnpm lint && pnpm test
pnpm e2e          # Playwright, both apps (first run: pnpm --filter @portfolio/web exec playwright install chromium)
```

Each of `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `e2e` and
`deps:check` also has a per-app form, `:web` or `:admin`:

```sh
pnpm dev:web      # public site only, http://localhost:3000
pnpm dev:admin    # admin only, http://localhost:3001/admin
pnpm build:admin && pnpm start:admin
pnpm e2e:web
```

Each app has its own `.env.example`. A save in the admin refreshes the public
site's cache through `POST /api/revalidate` (shared `REVALIDATE_SECRET`).
Locally, both apps keep uploads in the repo's `.uploads` folder.

v1 (the static site) lives on `main` and tag `v1-legacy`.
