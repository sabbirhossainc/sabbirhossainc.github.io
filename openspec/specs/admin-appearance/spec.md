# admin-appearance Specification

## Purpose

Defines how the admin looks, on its own terms: the colour palette and font from shadcn preset `b7DMt9OZ0`, the pointer cursor on buttons, light and dark schemes, and independence from whatever theme the public site uses.

## Requirements

### Requirement: Admin uses the preset palette

The admin's colour tokens SHALL be the theme part of shadcn preset `b7DMt9OZ0` (mist base colour, green theme, mist chart colours), defined as shadcn/ui semantic tokens for both the light and the dark scheme.

#### Scenario: Primary colour

- **WHEN** an admin page with a primary button renders
- **THEN** the button uses the preset's green primary colour, not the public site's teal or brand red

#### Scenario: Neutral surfaces

- **WHEN** an admin page renders
- **THEN** backgrounds, borders and muted text use the preset's mist neutrals

### Requirement: Admin uses the preset font

Admin text, headings included, SHALL use Space Grotesk as set by the preset (headings inherit the body font), self-hosted, with Bangla content falling back to a Bengali-capable face.

#### Scenario: Body and headings

- **WHEN** an admin page renders
- **THEN** body text and headings both use the self-hosted Space Grotesk face

#### Scenario: Bangla content in a form

- **WHEN** the owner edits a Bangla translation in an admin form
- **THEN** the Bangla text renders with proper Bengali glyphs

### Requirement: Buttons show a pointer cursor

Enabled buttons and elements with the button role SHALL show the pointer cursor on hover. Disabled ones SHALL NOT.

#### Scenario: Enabled button

- **WHEN** the owner hovers an enabled admin button
- **THEN** the cursor is a pointer

#### Scenario: Disabled button

- **WHEN** the owner hovers a disabled admin button
- **THEN** the cursor is not a pointer

### Requirement: Light and dark schemes follow the system

The admin SHALL offer the preset's light and dark schemes and pick one from the operating system preference.

#### Scenario: Dark OS preference

- **WHEN** the owner's OS prefers dark and they open the admin
- **THEN** the admin renders in the preset's dark scheme

### Requirement: Admin look is independent of the public theme

The admin SHALL NOT load the public theme's stylesheet, fonts or tokens. A change to the public theme SHALL NOT change how the admin looks.

#### Scenario: Public theme changes

- **WHEN** the public theme's tokens or fonts are changed and both apps are rebuilt
- **THEN** admin pages look the same as before the change

#### Scenario: Shared components keep working

- **WHEN** an admin page uses shared shadcn/ui components (buttons, tables, dialogs, forms, sidebar)
- **THEN** they render with the admin's tokens and no unstyled or missing parts

#### Scenario: Readable in both schemes

- **WHEN** the automated accessibility check runs on the admin sign-in page in each scheme
- **THEN** it reports no colour-contrast violations
