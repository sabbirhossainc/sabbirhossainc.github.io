# design-tokens Specification

## Purpose

Defines the colour token contract of the public site: which semantic and brand tokens exist, their values in the dark and light schemes, which scheme a visitor sees first, and the contrast every scheme must meet.

## Requirements

### Requirement: Components read colour only from semantic tokens

Every UI component on the public site SHALL take its colours from the shadcn/ui semantic token set (background, foreground, card, popover, primary, secondary, muted, accent, destructive, border, input, ring, chart-1..5, sidebar-*) or from the brand extension tokens. Changing a token value SHALL restyle every component that uses it, with no per-component edits.

#### Scenario: Token change propagates

- **WHEN** the value of the `primary` token is changed in the theme's token file
- **THEN** buttons, links, focus rings and every other component using `primary` render the new colour after a rebuild, without any component source change

#### Scenario: Vendored components stay untouched

- **WHEN** the theme is applied
- **THEN** no file of the shared shadcn/ui and Magic UI component library is modified to achieve it

### Requirement: Dark scheme uses the brand palette

The dark scheme SHALL use the `docs/theme.md` palette: page background `#070707`, card and popover `#121212`, borders and inputs `#252525`, primary text `#f5f5f5`, secondary text `#a3a3a3`, recessed surfaces such as the sidebar `#080808`, and the brand accent red `#ff3333` to orange `#ff9248`.

#### Scenario: Dark surfaces and text

- **WHEN** a page renders in the dark scheme
- **THEN** the page background computes to `rgb(7, 7, 7)`, body text to `rgb(245, 245, 245)` and muted text to `rgb(163, 163, 163)`

#### Scenario: Dark cards and borders

- **WHEN** a card renders in the dark scheme
- **THEN** its surface computes to `rgb(18, 18, 18)` and its border to `rgb(37, 37, 37)`

### Requirement: Light scheme is derived from the brand palette

The light scheme SHALL use neutral, near-white surfaces with near-black text and the same red-to-orange brand accent, adjusted only where needed to meet the contrast requirement.

#### Scenario: Light surfaces

- **WHEN** a page renders in the light scheme
- **THEN** the background is a neutral near-white with no teal or other hue cast, and text is near-black

#### Scenario: Light accent stays on brand

- **WHEN** a primary button or link renders in the light scheme
- **THEN** its colour is a red from the brand family, not the previous teal

### Requirement: Brand extension tokens

The theme SHALL provide brand tokens that shadcn/ui has no slot for, in both schemes and usable as utility classes: brand gradient start and end colours, the brand gradient itself, an accent glow, a warm glass surface, a subtle elevation surface and a hover surface.

#### Scenario: Gradient available as utilities

- **WHEN** a component applies the brand gradient utility to a background or to text
- **THEN** it renders a left-to-right gradient from `#ff3333` to `#ff9248`

#### Scenario: Glow and surfaces available

- **WHEN** a component uses the accent glow, glass surface or hover surface utility
- **THEN** it renders `rgba(255, 120, 60, 0.12)`, `rgba(255, 229, 222, 0.035)` and `rgba(255, 255, 255, 0.04)` respectively in the dark scheme

### Requirement: Dark is the default colour scheme

A visitor with no saved colour scheme choice SHALL see the dark scheme, whatever their operating system preference. A choice made with the theme toggle SHALL be remembered across page loads and visits.

#### Scenario: First visit with a light OS preference

- **WHEN** a visitor with no saved choice and a light OS preference opens any page
- **THEN** the page renders in the dark scheme

#### Scenario: Toggle to light is remembered

- **WHEN** the visitor switches to the light scheme with the toggle and reloads the page
- **THEN** the page renders in the light scheme

### Requirement: Contrast meets WCAG AA in both schemes

Body text, muted text, link text and text on primary-coloured controls SHALL meet WCAG 2.1 AA contrast (4.5:1 for normal text) in both schemes. Brand gradient colours used purely as decoration are exempt.

#### Scenario: Automated accessibility check per scheme

- **WHEN** the automated accessibility check runs on the public pages in the dark scheme and again in the light scheme
- **THEN** it reports no colour-contrast violations

#### Scenario: Text on primary controls

- **WHEN** a primary button renders in either scheme
- **THEN** its label contrasts with its background by at least 4.5:1

### Requirement: Destructive stays distinct from the brand accent

Because the brand accent is red, destructive actions and errors SHALL remain identifiable without relying on colour alone.

#### Scenario: Destructive action

- **WHEN** a destructive button or error message renders
- **THEN** it carries a text label or icon that states its meaning, in addition to the destructive colour

### Requirement: Browser and install colours match the dark scheme

The web app manifest's background and theme colours SHALL match the dark scheme background.

#### Scenario: Manifest colours

- **WHEN** the web app manifest is requested
- **THEN** its `background_color` and `theme_color` are `#070707`
