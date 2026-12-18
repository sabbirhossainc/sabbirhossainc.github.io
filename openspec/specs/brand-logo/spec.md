# brand-logo Specification

## Purpose

Defines the public site's logo mark: the SH monogram emblem shown in the site header, how it takes its colours from the brand tokens in each colour scheme, and how it is presented to assistive technology.

## Requirements

### Requirement: Header shows the SH monogram emblem

The site header SHALL show the SH monogram emblem as its home link on every public page and in every locale: two concentric rings, the letters `Sh` (capital S, lowercase h) centred inside the inner ring, and two parallel diagonal accent lines rising left to right at about 30°.

#### Scenario: Emblem in the header

- **WHEN** any public page renders
- **THEN** the header's home link shows a vector emblem with two concentric rings and the letters `Sh` inside them, and no longer shows the plain "Sh" text in a grey ring

#### Scenario: Same emblem in Bangla

- **WHEN** a page under the Bangla locale renders
- **THEN** the header shows the same emblem with the Latin letters `Sh`

### Requirement: Accent lines show only outside the rings

The diagonal accent lines SHALL appear only outside the outer ring, as two short pairs protruding from its top-right and bottom-left sides, and SHALL NOT cross the rings or the letters.

#### Scenario: No line inside the emblem

- **WHEN** the emblem renders at any size
- **THEN** no part of an accent line is drawn inside the outer ring, and each pair protrudes from the ring on the top-right and bottom-left

### Requirement: Rings and accent lines use the brand gradient

The rings and accent lines SHALL be painted with the brand gradient, from the brand start colour on the left to the brand end colour on the right, as one continuous sweep across the whole emblem. The colours SHALL come from the brand tokens, so changing a token restyles the logo.

#### Scenario: Gradient endpoints

- **WHEN** the emblem renders with the default tokens
- **THEN** its leftmost strokes are `#ff3333` and its rightmost strokes are `#ff9248`, blending between them

#### Scenario: Token change propagates

- **WHEN** the brand start or end colour token is changed
- **THEN** the logo's gradient uses the new colour after a rebuild, with no change to the logo's source

### Requirement: Letters use the foreground colour

The letters `Sh` SHALL be filled with the colour scheme's foreground colour in the site's heading typeface, bold, with no stroke.

#### Scenario: Dark scheme letters

- **WHEN** the emblem renders in the dark scheme
- **THEN** the letters compute to `rgb(245, 245, 245)`

#### Scenario: Light scheme letters

- **WHEN** the emblem renders in the light scheme
- **THEN** the letters are the light scheme's near-black foreground

### Requirement: Emblem has no background of its own

The emblem SHALL have a transparent background, so the header surface shows around and inside it in both colour schemes.

#### Scenario: Header surface shows through

- **WHEN** the emblem renders in either scheme
- **THEN** no filled rectangle or disc is drawn behind it, and the area inside the inner ring shows the header's background

### Requirement: Emblem stays legible at header size

At the size it is shown in the header, the two rings SHALL remain visibly separate and the letters SHALL be readable, at standard and high pixel densities.

#### Scenario: Rings distinct at header size

- **WHEN** the header renders at a device pixel ratio of 1
- **THEN** the two rings are drawn as separate strokes with a visible gap between them, and the letters do not touch the inner ring

### Requirement: Logo link keeps its name and destination

The emblem SHALL be hidden from assistive technology; the home link that contains it SHALL keep its locale's accessible name ("SH, {site name}, home" in English and its Bangla equivalent), lead to the locale's home page, and show a visible focus indicator when focused with the keyboard.

#### Scenario: Accessible name

- **WHEN** a screen reader reaches the header home link on an English page
- **THEN** it announces "SH, {site name}, home" once, with no extra text from the emblem

#### Scenario: Keyboard focus

- **WHEN** the home link receives keyboard focus
- **THEN** a visible focus ring surrounds the emblem

#### Scenario: Accessibility check passes

- **WHEN** the automated accessibility check runs on the public pages in each scheme
- **THEN** it reports no violations caused by the logo
