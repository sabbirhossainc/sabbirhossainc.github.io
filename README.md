# sabbirhossain.dev (v2)

Full-stack portfolio of Md. Sabbir Hossain. pnpm + Turborepo monorepo (D33).

| Path                     | What                                                        |
| ------------------------ | ----------------------------------------------------------- |
| `apps/web`               | Next.js 16 app (App Router, Tailwind v4, `cacheComponents`) |
| `packages/portfolio-sdk` | Typed SDK: the only way the UI reads or writes data         |
| `packages/db`            | Drizzle schema and migrations for SQLite / Turso            |
| `packages/integrations`  | GitHub, Vercel, Netlify, Umami, Resend adapters             |
| `packages/config`        | Shared TypeScript config                                    |
| `docs/`                  | Phase 0 baseline and content drafts                         |

```sh
pnpm install
pnpm dev          # http://localhost:3000
pnpm typecheck && pnpm lint && pnpm test
pnpm e2e          # Playwright (first run: pnpm --filter @portfolio/web exec playwright install chromium)
```

v1 (the static site) lives on `main` and tag `v1-legacy`.
