# Spec Delta

## ADDED Requirements

### Requirement: Admin uses layered greys

The admin's surfaces SHALL be greys in layers, each one step from the last: canvas, panel, card, raised. Text SHALL come in three greys (base, muted, faint). Borders SHALL be translucent hairlines. Both schemes SHALL define every layer, and greys SHALL carry no hue cast.

#### Scenario: Dark surfaces

- **WHEN** an owner page renders in the dark scheme
- **THEN** the canvas computes to `rgb(8, 8, 8)`, the panel to `rgb(22, 22, 22)` and a card to `rgb(36, 36, 36)`

#### Scenario: Light surfaces

- **WHEN** an owner page renders in the light scheme
- **THEN** the canvas computes to `rgb(250, 250, 250)`, the panel to `rgb(255, 255, 255)` and body text to `rgb(22, 22, 22)`

### Requirement: The admin green is the only accent

The admin's single accent SHALL be the green of its previous theme (shadcn preset `b7DMt9OZ0`). It SHALL mark primary buttons, "on" states (switches, selected segments and dates), the current nav item's marker, accent links and the focus ring. The admin SHALL NOT use the public site's brand colours (its red, orange or gradient). Yellow and red SHALL otherwise appear only as status colours.

#### Scenario: Primary button

- **WHEN** an admin page with a primary button renders in the light scheme
- **THEN** the button's fill is the preset green `oklch(0.527 0.154 150.069)` with its light text `oklch(0.982 0.018 155.826)`

#### Scenario: Switch on

- **WHEN** an admin switch is on
- **THEN** its track uses the accent red, and when off it uses a grey layer

#### Scenario: No preset green

- **WHEN** any owner page renders
- **THEN** no element uses the former preset's green as an accent; green appears only on success status

### Requirement: Depth comes from hairlines

Cards, inputs, buttons, menus and dialogs SHALL show their edge and depth with a hairline ring, a faint top highlight and soft shadows that grow with elevation (input, raised, floating, overlay), not with solid borders.

#### Scenario: Menu above a card

- **WHEN** a dropdown menu opens over a card
- **THEN** the menu has a stronger shadow than the card and a hairline ring on its edge

### Requirement: Status colours

Success, warning, danger and info SHALL each have a background, foreground and border colour in both schemes. Status SHALL never be shown by colour alone: a dot or badge is always paired with text.

#### Scenario: Token expired

- **WHEN** an expired integration token is listed
- **THEN** it shows the word "Expired" in the danger colour, not only a red dot

### Requirement: Admin uses Inter at a dense scale

Admin text SHALL use self-hosted Inter with a 13px base size, a regular weight of 440 and a medium weight of 530. Page and section titles SHALL be 15px medium, and only headline values SHALL reach 21px. Nothing in the admin SHALL be larger. Money, counts and dates in tables SHALL use tabular figures. Bangla SHALL fall back to a Bengali-capable face.

#### Scenario: Body text

- **WHEN** an owner page renders
- **THEN** body text computes to Inter, 13px, weight 440

#### Scenario: Page title

- **WHEN** an owner page renders
- **THEN** its level-1 heading computes to 15px, weight 530

#### Scenario: Bangla content in a form

- **WHEN** the owner edits a Bangla translation in an admin form
- **THEN** the Bangla text renders with proper Bengali glyphs

### Requirement: Machine values use a monospace face

IDs, slugs, keys, commands and code SHALL use the system monospace face at 12px. Prose SHALL NOT use it.

#### Scenario: Slug cell

- **WHEN** a list shows a record's slug
- **THEN** the slug renders in the monospace face

### Requirement: Dense controls

Buttons, inputs and selects SHALL be 28px tall with a 6px radius on fine pointers, and at least 40px tall on coarse pointers. Table rows SHALL be about 48px with hairline dividers and a hover fill.

#### Scenario: Fine pointer

- **WHEN** an admin form renders on a desktop with a mouse
- **THEN** its text inputs and buttons are 28px tall

#### Scenario: Touch screen

- **WHEN** the same form renders on a touch screen
- **THEN** its inputs and buttons are at least 40px tall

### Requirement: Motion stays short and optional

Transitions SHALL last about 150ms. With `prefers-reduced-motion: reduce` they SHALL be removed. With `forced-colors: active`, borders and focus rings SHALL stay visible.

#### Scenario: Reduced motion

- **WHEN** the OS asks for reduced motion and the owner opens a menu
- **THEN** it appears with no transition

## MODIFIED Requirements

### Requirement: Admin look is independent of the public theme

The admin SHALL NOT load the public theme's stylesheet, fonts or tokens, and SHALL NOT reuse the public brand's colours. A change to the public theme SHALL NOT change how the admin looks.

#### Scenario: Public theme changes

- **WHEN** the public theme's tokens or fonts are changed and both apps are rebuilt
- **THEN** admin pages look the same as before the change

#### Scenario: Shared components keep working

- **WHEN** an admin page uses shared shadcn/ui components (buttons, tables, dialogs, forms, menus, command palette)
- **THEN** they render with the admin's tokens and sizes, with no unstyled or missing parts

#### Scenario: Public site unchanged

- **WHEN** the admin's look is applied and the public app is rebuilt
- **THEN** the public site's pages look the same as before, and no file under the shared component package was changed

#### Scenario: Readable in both schemes

- **WHEN** the automated accessibility check runs on the admin sign-in page and on owner pages in each scheme
- **THEN** it reports no colour-contrast violations

## REMOVED Requirements

### Requirement: Admin uses the preset palette

**Reason**: The admin moves to the layered greys of the console brief, keeping only the preset's green as its single accent (see "Admin uses layered greys" and "The admin green is the only accent").
**Migration**: The preset `b7DMt9OZ0` neutral tokens in the admin stylesheet are replaced by the brief's greys; its green stays as the accent. `components.json` keeps its shadcn settings for adding components, but its `baseColor` no longer describes the admin's palette.

### Requirement: Admin uses the preset font

**Reason**: Inter on a dense 13px scale replaces Space Grotesk (see "Admin uses Inter at a dense scale").
**Migration**: The Space Grotesk font setup in the admin is replaced by Inter. The Bangla fallback is kept.

### Requirement: Light and dark schemes follow the system

**Reason**: The scheme now defaults to the system but the owner can override it (decision D31 is superseded; see "Theme choice" in `admin-shell`).
**Migration**: With no stored choice the admin behaves as before. A chosen scheme is stored in the browser and can be reset by choosing System.
