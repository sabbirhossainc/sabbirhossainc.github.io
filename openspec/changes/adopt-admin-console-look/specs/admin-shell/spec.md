# Spec Delta

## Purpose

Defines the frame around every owner-only admin page: the canvas and content panel, sidebar navigation, top bar, account menu, command palette, small-screen menu and the shared page layout the pages are built on.

## ADDED Requirements

### Requirement: Inset panel is the only scroll area

On screens 768px wide and up, owner pages SHALL render as a canvas holding a fixed sidebar and a rounded content panel inset 8px from the window edges. Only the panel SHALL scroll; the sidebar and the panel's top bar SHALL stay in place.

#### Scenario: Long page scrolls inside the panel

- **WHEN** the owner scrolls a long admin list at a 1280px-wide viewport
- **THEN** the panel content scrolls while the sidebar and the top bar keep their positions

#### Scenario: Panel surface differs from the canvas

- **WHEN** an owner page renders in either colour scheme
- **THEN** the panel's background is a different token from the canvas behind the sidebar

### Requirement: Sidebar groups collapse

The sidebar SHALL list Dashboard as a top-level item, followed by each nav group as a collapsible group with an icon. A group's items SHALL hang off a vertical tree line and carry no icon. Each group SHALL expose its open state to assistive technology.

#### Scenario: Collapse a group

- **WHEN** the owner activates the "About me" group header
- **THEN** its items are hidden and the header reports `aria-expanded="false"`

#### Scenario: Current page's group is open

- **WHEN** the owner opens `/admin/skills` with the "About me" group previously collapsed
- **THEN** the "About me" group is expanded and "Skills" is marked `aria-current="page"`

### Requirement: Group open state persists

The open or closed state of each sidebar group SHALL persist across page loads in the same browser, except that the group holding the current page SHALL always be open.

#### Scenario: Reload keeps a collapsed group closed

- **WHEN** the owner collapses "Growth pages", then reloads a page outside that group
- **THEN** "Growth pages" is still collapsed

### Requirement: One nav item is current

The sidebar SHALL mark exactly one item as the current page: the item whose path is the longest prefix of the current URL.

#### Scenario: Nested route

- **WHEN** the owner is on `/admin/projects/import/review`
- **THEN** "Import or add" is current and "Projects" is not

### Requirement: Top bar shows a breadcrumb

The panel's top bar SHALL show a breadcrumb: the nav group, then the page, then the record (or the step, such as "New") on routes below a page. The page crumb SHALL be a link when something follows it. The group is plain text, because it is not a page. The last crumb SHALL be marked as the current page.

#### Scenario: Detail page breadcrumb

- **WHEN** the owner opens an article's edit page
- **THEN** the breadcrumb reads "Work and writing › Articles › <article title>" with "Articles" linking to `/admin/articles`

#### Scenario: Dashboard breadcrumb

- **WHEN** the owner opens `/admin`
- **THEN** the breadcrumb shows only "Dashboard"

### Requirement: Sidebar can be hidden on wide screens

On screens 768px wide and up, a toggle in the top bar SHALL hide and show the sidebar, letting the panel take the full width. The choice SHALL persist across page loads.

#### Scenario: Hide the sidebar

- **WHEN** the owner activates the sidebar toggle
- **THEN** the sidebar is hidden, the panel widens, and the toggle's accessible name says it shows the sidebar

### Requirement: Account menu

The top bar SHALL have an account menu, opened from the owner's avatar, that shows the owner's name and email, links to Profile and Security, offers the theme choice, links to the public site in a new tab, and signs out.

#### Scenario: Sign out from the menu

- **WHEN** the owner opens the account menu and chooses "Sign out"
- **THEN** the session ends and they land on `/admin/sign-in`

#### Scenario: Keyboard use

- **WHEN** the owner focuses the avatar and presses Enter, then the arrow keys
- **THEN** the menu opens and focus moves between its items, and Escape closes it and returns focus to the avatar

### Requirement: Theme choice

The admin SHALL offer System, Light and Dark. System SHALL be the default and follow the operating system. A chosen scheme SHALL apply at once, persist across page loads in that browser, and render without a flash of the other scheme.

#### Scenario: Choose Light on a dark OS

- **WHEN** the owner's OS prefers dark and they choose Light in the account menu
- **THEN** the admin switches to the light scheme, and a reload still shows light

#### Scenario: Back to System

- **WHEN** the owner chooses System with a dark OS preference
- **THEN** the admin renders dark again

### Requirement: Command palette

Ctrl K (⌘K on macOS) and a Search button in the sidebar SHALL open a command palette. It SHALL list every admin nav page, grouped as in the sidebar, plus the create actions ("New article", "New project" and each entity's "New …"). Typing SHALL filter the list, and choosing an entry SHALL navigate there.

#### Scenario: Jump to a page

- **WHEN** the owner presses Ctrl K, types "testim" and presses Enter
- **THEN** the palette closes and `/admin/testimonials` loads

#### Scenario: Create action

- **WHEN** the owner opens the palette and chooses "New article"
- **THEN** `/admin/articles/new` loads

#### Scenario: Palette is accessible

- **WHEN** the palette is open
- **THEN** focus is trapped in it, arrow keys move the selection, Escape closes it, and focus returns to where it was

#### Scenario: Shortcut inside a text field

- **WHEN** the owner presses Ctrl K while typing in a form field
- **THEN** the palette opens and the field's text is unchanged

### Requirement: Small-screen menu

Below 768px the sidebar SHALL be replaced by a "Menu" bar above the panel that opens a full-screen menu with the same groups, the Search button and a close control. Choosing a page SHALL close the menu.

#### Scenario: Navigate on a phone

- **WHEN** the owner, at a 390px-wide viewport, opens Menu and chooses "Inbox"
- **THEN** the menu closes and `/admin/inbox` loads

#### Scenario: No horizontal scroll

- **WHEN** any owner page renders at 390px wide or at 200% zoom on a 1280px viewport
- **THEN** the shell itself does not scroll horizontally

### Requirement: Every page starts with the same header

Every owner page SHALL start with a header holding a title (with an optional count), a one-sentence description, and actions aligned right that wrap below the title on narrow screens. The page title SHALL be the page's only level-1 heading.

#### Scenario: List page header

- **WHEN** the owner opens `/admin/projects`
- **THEN** the page shows a level-1 heading "Projects" followed by the number of projects, a one-sentence description, and the create action on the right

### Requirement: Pages use one of three widths

Each owner page SHALL use one of three layouts, centred in the panel: two-column (a main column with a right rail, which drops below the main column under 1024px), wide (single full-width column for lists and logs), or narrow (single column for settings and forms).

#### Scenario: Rail drops below

- **WHEN** the dashboard renders at 900px wide
- **THEN** the right rail appears below the main column, not beside it

### Requirement: Empty regions explain themselves

A list, table or card with no data SHALL show an empty state in the same place, with a title that says what is missing and a sentence that says what makes it appear, plus the next step when there is one.

#### Scenario: Empty inbox

- **WHEN** the owner opens the inbox with no messages
- **THEN** the page shows "No messages yet" and a sentence saying that messages from the contact form appear here

### Requirement: Shell is accessible

The shell SHALL expose a navigation landmark for the sidebar and for the breadcrumb, a banner for the top bar and a main landmark for the panel, and keep a skip link to the main content. Every icon-only control SHALL have an accessible name. The automated accessibility check SHALL report no violations on owner pages in either scheme.

#### Scenario: Skip link

- **WHEN** the owner presses Tab once on any owner page
- **THEN** a "Skip to content" link appears, and following it moves focus to the main landmark

#### Scenario: Automated check

- **WHEN** the accessibility check runs on the dashboard, a list page and a form page, in light and in dark
- **THEN** it reports no violations
