# Proposal

## Why

The admin, now its own app, still looks like stock shadcn/ui: a plain left list of 25 links, a 2xl page title and roomy forms. The owner wants a denser, calmer working tool. `docs/opencode-console-ui.md` describes one: grey surfaces with hairline depth, an inset content panel, a top bar with breadcrumbs, a one-sentence header on every page, settings rows and plain empty states. Now that the split has landed and the admin owns its stylesheet, it can take this look without touching the public site.

## What Changes

- **BREAKING (visual)**: the admin's neutrals are no longer shadcn preset `b7DMt9OZ0`'s mist. It uses the brief's grey layers (canvas, panel, card, raised) with hairline rings for depth. The preset's green stays as the single accent. Nothing is taken from the public site's brand.
- **BREAKING (visual)**: the admin's font changes from Space Grotesk to self-hosted Inter on a dense scale: 13px base, weights 440 and 530, nothing above 21px. Bangla still falls back to Noto Sans Bengali.
- The admin gets a new app shell: a canvas with an inset rounded panel that alone scrolls, a 256px sidebar of collapsible nav groups with icons and a tree line, a 48px top bar (sidebar toggle, breadcrumb, View site, account menu) and a full-screen menu on small screens.
- **BREAKING (URLs)**: admin pages move from `/admin/...` to the admin host's root, since the admin has its own subdomain. Old `/admin/...` links return 404.
- An account menu replaces the sidebar's "Signed in as … / Sign out" block. It shows the owner, links to Profile and Security, offers a theme choice (System, Light, Dark) and signs out.
- **BREAKING (behaviour)**: the colour scheme is no longer system-only (decision D31). It still defaults to the system, but the owner can choose Light or Dark and the choice persists.
- A command palette (Ctrl K / ⌘K, and a Search button in the sidebar) jumps to any admin page and runs the "New …" create actions.
- Shared page building blocks: the page header (title, count, one-sentence description, right-aligned actions), three page widths (two-column with a right rail, wide, narrow), section, card, stat tile, settings card with rows, empty state and danger zone. Every existing admin page moves onto them.
- The dashboard (`/`) becomes an overview: a headline visitors metric with a 7- or 30-day chart and a text summary, three summary cards (inbox, drafts, Bangla coverage), the token-expiry alerts, and a right rail with recent changes.
- Shared shadcn/ui primitives (buttons, inputs, tables, dialogs, menus) take the denser sizes and hairline elevation through admin-scoped CSS only. No file in `packages/ui` changes.

Out of scope: record-level search in the palette (articles or projects by title), URL-driven detail drawers, the brief's billing, plans, members and API-key templates, and any change to the public site.

## Capabilities

### New Capabilities

- `admin-shell`: the admin's frame around every owner page: canvas and inset panel, sidebar with collapsible groups, top bar with breadcrumb and account menu, theme choice, command palette, small-screen menu, and the shared page layout (header, widths, rail, empty states).
- `admin-dashboard`: what the admin home page shows and how: headline metric with chart and text alternative, summary cards, alerts and the recent-changes rail.

### Modified Capabilities

- `admin-appearance`: the preset palette and font requirements are replaced by the console greys with the preset green accent and by Inter on a dense scale. "Follows the system" becomes "defaults to the system, owner can override". Independence from the public theme is restated: the admin uses none of the public brand's colours.
- `admin-app`: the admin moves from the `/admin` prefix to the root of its own host (`/`, `/articles`, `/sign-in`, …). The old prefix becomes a plain 404, not a redirect (owner's choice). The access gate is unchanged apart from the new paths.
- `public-theme-selection`: the "old preview address" scenario follows the new paths.

## Impact

- `apps/admin/src/app/globals.css`: new tokens, `@theme inline` mappings, and admin-scoped primitive overrides keyed on `data-slot`.
- `apps/admin/src/fonts.ts`: Inter replaces Space Grotesk.
- `apps/admin/src/app/admin/(panel)/layout.tsx`, `components/admin/admin-nav.tsx` and `page-header.tsx`, plus new shell components (top bar, breadcrumb, account menu, command palette, mobile menu) and layout components (page, section, settings row, stat tile, empty state).
- `apps/admin/src/server/admin/entities.ts`: `ADMIN_NAV` gains icons and group metadata.
- `apps/admin/src/components/theme-provider.tsx`: the stored theme choice.
- Every page under `apps/admin/src/app/admin/(panel)/`, and the sign-in and verify pages (tokens and font only).
- `apps/admin/e2e/*`: selectors that relied on the old sidebar or headings, plus new checks (palette, theme choice, axe in both schemes and at 390px).
- Dependencies: none new. Inter comes through `next/font/google`, and `cmdk` (behind `packages/ui` `command.tsx`), `lucide-react` and `next-themes` are already present.
- The public app, `packages/ui` and `packages/ui-theme-default` are not changed.
