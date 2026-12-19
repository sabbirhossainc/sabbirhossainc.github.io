# Design

## Context

See proposal.md (Why). The current state that shapes the approach:

- **Styling.** `apps/admin/src/app/globals.css` holds the preset `b7DMt9OZ0` tokens (oklch, `:root` and `.dark`), the `@theme inline` mappings and the pointer-cursor rule. It already `@source`s `packages/ui/src`. `src/fonts.ts` loads Space Grotesk and Noto Sans Bengali through `next/font/google`. `components.json` uses style `radix-nova`, base colour `mist`, and aliases `ui` to `@portfolio/ui/components`.
- **Shared components.** Admin pages import shadcn/ui from `@portfolio/ui` (button, input, table, dialog, dropdown-menu, command, sidebar, collapsible, breadcrumb, sheet, skeleton, switch, tabs, tooltip, sonner). The same files serve the public site, so they must not change. They carry `data-slot` hooks, and Button also has `data-variant` and `data-size`. `sidebar.tsx` has an `inset` variant, a mobile `Sheet`, a `sidebar_state` cookie, `SidebarMenuSub` (a sub-list with a left rule) and a `--sidebar-width` CSS variable that `SidebarProvider`'s `style` can override.
- **Shell.** `(panel)/layout.tsx` calls `requireOwner()` inside `Suspense`, then renders an `aside` (title, View site, `AdminNav`, "Signed in as" and Sign out) and `main#main`. `AdminNav` already marks the longest-prefix match `aria-current="page"`. `ADMIN_NAV` (in `server/admin/entities.ts`) has 4 groups and 25 links, and no icons.
- **Theme.** `next-themes` uses `attribute="class"`, `defaultTheme="system"` and `enableSystem`, with no toggle (D31). Its inline script already runs under the admin CSP. `style-src` allows `'unsafe-inline'`, and scripts are nonce-based.
- **Dashboard.** `(panel)/page.tsx` loads unread count, articles, projects, sections, flags, audit (8 entries), the analytics `dashboard("own", 7 days)` call (which returns `summary` and a daily `series`), integrations and Bangla coverage. It renders six stat cards, a coverage card and a recent-changes list.
- **Tests.** Playwright specs in `apps/admin/e2e` sign in with a minted session and query by role and text (for example `heading "Analytics" level 1`, `aria-current` on links). `quality.spec.ts` runs axe. Vitest covers server helpers.

## Goals / Non-Goals

**Goals:**

- The admin looks like the brief's console (layers, hairlines, density, shell, page anatomy) with its previous green accent, and works in both schemes and at 390px.
- Do it inside `apps/admin` only. `packages/ui`, `packages/ui-theme-default` and `apps/web` stay byte-identical.
- Keep every existing admin behaviour, URL and accessible name that tests or the owner rely on, unless a spec here changes it.

**Non-Goals:**

- No new data, server actions or SDK calls, except reading the analytics series for 30 days as well as 7.
- No URL-driven drawers, record search, billing, members or API-key templates (proposal: out of scope).
- No redesign of the sign-in and verify pages' layout. They only pick up the new tokens and font.

## Decisions

### D1. Two-tier tokens, mapped onto the shadcn names

The brief's semantic tokens are added under their own names (`--bg-deep`, `--bg-base`, `--bg-layer-01..04`, `--text-muted`, `--text-faint`, `--border-muted|base|strong`, `--overlay-hover|pressed`, `--{success,warning,danger,info}-{bg,fg,border}`, `--elevation-*`, `--chart-*`), with the brief's dark and light values. They are then mapped onto the shadcn tokens the shared components read:

| shadcn token                         | maps to                                             |
| ------------------------------------ | --------------------------------------------------- |
| `--sidebar`                          | `--bg-deep` (canvas)                                |
| `--background`                       | `--bg-base` (panel)                                 |
| `--card`, `--popover`                | `--bg-layer-01`                                     |
| `--muted`, `--secondary`, `--accent` | `--bg-layer-02`                                     |
| `--muted-foreground`                 | `--text-muted`                                      |
| `--border`, `--input`                | `--border-muted`, `--border-base`                   |
| `--primary` / `--primary-foreground` | `--accent-fill` / `--accent-on-fill` (preset green) |
| `--ring`, `--sidebar-ring`           | `--accent-line`                                     |
| `--destructive`                      | `--danger-fg`                                       |
| `--chart-1..5`                       | `--chart-actual`, grey steps                        |

`@theme inline` adds utilities for what shadcn has no slot for: `bg-canvas`, `bg-panel`, `bg-raised`, `text-faint`, `border-line`, `shadow-raised|floating|overlay|input`, and the status trios. The accent is the previous admin theme's green (preset `b7DMt9OZ0`): `--accent-fill` for buttons, `--accent-line` for the focus ring and current-item marker, `--text-accent` for links. No public brand colour is used (spec: independence). The scheme stays on the `.dark` class, which `next-themes` and the `dark:` variant already use, rather than the brief's `data-color-scheme` attribute.

_Contrast:_ light uses the preset's `oklch(0.527 0.154 150.069)` for fill, line and text, with `oklch(0.982 0.018 155.826)` on the fill. Dark uses the preset's dark fill `oklch(0.448 0.119 151.328)` with the same light text, and its brighter `oklch(0.723 0.219 149.579)` for the line and accent text so they stay readable on the dark greys. Axe confirms the final values.

_Alternative considered:_ replace the shadcn names with the brief's names everywhere. Rejected: every shared component reads the shadcn names, so that would mean forking `packages/ui`.

### D2. Inter variable through next/font, weights remapped

`src/fonts.ts` loads `Inter` with `weight: "variable"`, the `latin` and `latin-ext` subsets and the variable `--font-inter`. `--font-sans` becomes `var(--font-inter), var(--font-noto-bengali), system-ui, sans-serif`. In `@theme`, `--font-weight-normal: 440` and `--font-weight-medium: 530` remap the existing `font-normal` and `font-medium` classes. `font-semibold` (600) stays for rare emphasis. `html` gets `font-size: 13px` (via `--text-base`) and the brief's type scale as `--text-2xs..xl` overrides with matching line heights, so shadcn's `text-sm` resolves to 13px and the base scale stays consistent.

_Alternative considered:_ keep Tailwind's scale and add `text-13`-style classes. Rejected: every shared component uses `text-sm` and `text-xs`, and remapping the scale reaches them without touching them.

### D3. Primitive density through data-slot overrides in the admin stylesheet

The shared primitives get the brief's sizes (28px controls, 6px radius, hairline elevation instead of borders, 48px table rows, 480px dialogs) from rules in `apps/admin/src/app/globals.css`, keyed on `[data-slot=…]`, `[data-variant=…]` and `[data-size=…]`, inside `@layer utilities`. There the attribute selectors' higher specificity beats the components' single-class utilities. A `@media (pointer: coarse)` block raises controls to 40px. Each component is checked in the browser after its rule lands. A component with no usable hook gets a thin admin-local wrapper in `src/components/ui/` instead of an edit to `packages/ui`.

_Trade-off:_ a page that passes a size class such as `h-10` loses to the override. Those call sites (found with grep during the task) switch to the matching `size` prop or `!` utilities.

_Alternative considered:_ copy the primitives into the admin (`shadcn add` with a local `ui` alias). Rejected: two copies of every component drift apart, and the split kept `packages/ui` as the single component set on purpose.

### D4. The shell is the shared shadcn Sidebar, inset variant

`(panel)/layout.tsx` renders `SidebarProvider` (with `--sidebar-width: 16rem`, `defaultOpen` read from the `sidebar_state` cookie on the server) → `Sidebar variant="inset" collapsible="offcanvas"` → `SidebarInset` (the panel). The inset variant already draws a canvas around a rounded panel. The admin CSS sets the panel's radius to `10px 10px 14px 14px`, the 8px gutter, and `h-dvh` with `overflow: hidden` on the wrapper, so only the inset scrolls.

- **Nav.** `ADMIN_NAV` gains a lucide icon per group (and for Dashboard) plus a stable group `id`. Each group is a `Collapsible` with a `SidebarMenuButton` trigger and a `SidebarMenuSub` holding its items (the tree line). The current-item rule stays the existing longest-prefix function, moved to a pure helper with unit tests.
- **Group state.** It lives in one cookie, `admin_nav_groups`, a JSON map of group id to boolean, read on the server so the first paint is right (no flash). The current page's group is forced open. A cookie, not `localStorage`, because the server needs it for the first paint.
- **Mobile.** Below 768px the shared Sidebar renders as a `Sheet`. An admin rule makes that sheet full-screen (`--sidebar-width-mobile: 100vw`). A "Menu" bar above the panel (`SidebarTrigger` plus label) opens it. Choosing a link calls `setOpenMobile(false)`.
- **Top bar.** A 48px `header` at the top of the inset holds `SidebarTrigger` (named "Hide sidebar" or "Show sidebar"), `Breadcrumb`, a spacer, a "View site" link and `AccountMenu`.

_Alternative considered:_ a hand-rolled shell. Rejected: the shared Sidebar already handles keyboard use, the mobile sheet, the cookie and collapse states. It already lives in `packages/ui`, so using it costs nothing.

### D5. Breadcrumb from the nav, record name from the page

A pure function `crumbsFor(pathname, ADMIN_NAV)` returns group › page (longest-prefix match), unit-tested over all 25 links and the dynamic routes. Detail and edit pages add the record's name by rendering `<CrumbTitle title={…} />`, a client component that sets the last crumb through a small context in the shell. Until it hydrates, the last crumb reads "Edit" or "New", taken from the path. The page's level-1 heading keeps saying what the page does ("Edit project"), so nothing is lost before hydration. The group crumb is plain text: a group is not a page.

_Alternative considered:_ a `@crumb` parallel route slot rendered on the server. Rejected for now: every dynamic segment would need its own slot file and a duplicate fetch, for a nicety the page header already provides.

### D6. Account menu and theme choice

`AccountMenu` is a shared `DropdownMenu` opened from an `Avatar` (the owner's initials, from the guard's owner record, passed down from the server). Its items: name and email (label), Profile, Security, a Theme sub-menu (`DropdownMenuRadioGroup` bound to `next-themes`' `useTheme`: System, Light, Dark), View site (new tab), and Sign out, a form posting to the existing `signOut` action. `ThemeProvider` keeps `defaultTheme="system"` and gains `storageKey="admin-theme"`, so the admin's choice can't collide with the public site's key on a shared origin during local development. Superseding D31 is recorded in the spec delta.

### D7. Command palette

`CommandPalette` is a client component built from the shared `Dialog` and `Command` (cmdk) parts. The shared `CommandDialog` is not used as is: its screen-reader title sits outside `DialogContent`, so it would stay in the page while the palette is closed. With no `Dialog.Trigger`, the palette remembers the element focused when it opened and returns focus there on close (or to `#main` if that element is gone). A `keydown` listener on `window` opens it on `(ctrlKey || metaKey) && key === "k"`, with `preventDefault`, so it works inside fields without typing into them. Entries come from a pure `paletteEntries(ADMIN_NAV, ENTITIES)`: one group per nav group, plus a "Create" group (New article, New project, and "New <entity>" for each entity with a create route). Choosing an entry calls `router.push` and closes the palette. The Search button in the sidebar shows the shortcut as a `kbd` hint (⌘K on macOS, Ctrl K elsewhere, worked out on the client).

### D8. Page layout as admin-local components

New components in `src/components/admin/layout/`: `Page` (`width="two-column" | "wide" | "narrow"`, plus a `rail` slot that stacks under the main column below 1024px), `PageHeader` (extended with `count` and kept API-compatible with `back`), `Section`, `SettingsCard` and `SettingsRow` (label and description on the left, control on the right, stacked when narrow), `StatTile`, `EmptyState`, `ErrorState`, `DangerZone`, `RailWidget` and `Timeline`. Widths are 960px plus an 80px gap plus a 352px rail for two-column, 1384px for wide and 960px for narrow. They stay in the admin, not in `packages/ui`, because they are the admin's own look (admin-appearance: independence).

Page mapping: dashboard → two-column; lists (projects, articles, media, inbox, audit, entity lists, analytics, integrations, flags, sections) → wide; settings, security, profile and all create and edit forms → narrow.

### D9. Dashboard chart as server-rendered SVG

`HeadlineChart` is a server component that draws the daily series as an SVG line with a soft area fill, gridlines at 0.5px and uppercase axis labels for the first day, the middle and "TODAY", all in token colours. A visually hidden paragraph gives the text summary, built by a pure, unit-tested `summarise(series, previousTotal)` (spec: text alternative). The period comes from `?days=7|30` through a segmented control of links (like the Analytics page's existing range links). The previous period's total comes from a second `analytics.dashboard` call over the preceding window, run in parallel. Each dashboard region has its own `Suspense` with a shaped skeleton, so the analytics call can fail into `ErrorState` without taking down the cards (spec: outage).

_Alternative considered:_ the shared `chart.tsx` (recharts). Rejected for this one chart: it adds client JavaScript and an inline `<style>` for what is a static picture. The Analytics page can adopt recharts later if it needs tooltips.

### D10. Test-first per task, both schemes, two viewports

Execution follows Superpowers: `test-driven-development` for each task, with a failing test first (Vitest for the pure helpers `activeItem`, `crumbsFor`, `paletteEntries` and `summarise`; Playwright for shell behaviour and the computed styles the specs name), then `verification-before-completion` before calling a task done. `quality.spec.ts` gains an axe run over dashboard, a list page and a form page × light and dark × 1280px and 390px. Visual checks use the `run` skill to screenshot the admin locally in both schemes after each phase.

## Risks / Trade-offs

- [The green accent sits close to the success green, so a primary button may read as a status] → Status colours always come with a text label and appear as tinted callouts or dots, never as filled buttons; danger uses the brief's softer red (`#f17471` dark, `#b82d35` light) and is always text-labelled. Destructive actions stay in a `DangerZone` as red text or outline buttons, never filled. Each page has at most one filled primary button.
- [The data-slot overrides depend on how `packages/ui` marks its components, and a future `shadcn` update could rename a slot] → Every override sits in one block of `globals.css` with a comment naming its slot. A Playwright check measures a button's and an input's computed height, so a silent break fails CI.
- [The type-scale remap (`text-sm` → 13px) makes all admin text denser, including long Markdown in the editor preview] → The preview keeps its own `prose` scale (`--container-prose`, larger line height). Check it in the editor task.
- [The cookie-backed group state adds a small cookie on every admin request] → It's a few bytes, `path=/`, `SameSite=Lax`, holding no personal data.
- [E2E selectors tied to the old sidebar ("Signed in as", the Sign out button in the aside) break] → Update them in the same task that replaces the block. The account menu keeps the accessible name "Sign out".
- [Inter variable with `latin-ext` adds font bytes] → `next/font` self-hosts and subsets it. Only the variable file loads, and Noto Sans Bengali stays `preload: false`.

## Migration Plan

1. Work on branch `feat/admin-console-look` off `main`, in phases that each leave the admin working: tokens and font, then primitives, then shell, then page layout components, then pages, then dashboard, then palette and theme.
2. Ask before every commit (project rule). Commits follow Conventional Commits, one per phase where practical. Open one PR into `main` when the owner says so.
3. Deploy is the existing admin pipeline. No data or env changes.
4. Rollback: revert the PR. The only state left behind is the `admin-theme` localStorage key and the `admin_nav_groups` and `sidebar_state` cookies, which the old admin ignores.

## Open Questions

- The exact dark-scheme accent text tint (`#ff6b6b` is the starting point) is settled by the axe run. It doesn't change the approach.
- Which lucide icon each nav group gets is picked during the shell task.
