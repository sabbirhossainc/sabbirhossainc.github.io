# typography Specification

## Purpose

Defines the site's typefaces and their roles (headings, body, monospace accents, Bangla), how they are delivered, and the global type rules, so the public site reads with one consistent voice.

## Requirements

### Requirement: Headings use Space Grotesk

Level 1 to 3 headings and any element marked as heading or display text SHALL use Space Grotesk, falling back to Inter, then `system-ui`, then the generic sans-serif.

#### Scenario: Heading font

- **WHEN** a page with an `h1`, `h2` or `h3` renders in English
- **THEN** the heading's font stack begins with the self-hosted Space Grotesk face (and its size-matched fallback), followed by Inter, `system-ui` and `sans-serif`

#### Scenario: Heading tracking

- **WHEN** an `h1`, `h2` or `h3` renders in English
- **THEN** its letter spacing is `-0.02em`

### Requirement: Body text uses Space Grotesk

Body text, links, buttons and other interface text that is neither a heading nor technical text SHALL use the same face as headings: Space Grotesk, falling back to Inter, then `system-ui`, then the generic sans-serif. It SHALL NOT use a monospace face. The native OS font SHALL NOT be the primary body face, so the site reads the same on every platform.

#### Scenario: Paragraph font

- **WHEN** a paragraph, link or button label renders in English
- **THEN** its font stack begins with the self-hosted Space Grotesk face and contains no monospace family

### Requirement: Technical text uses JetBrains Mono

Code, preformatted blocks, and elements marked as monospace (index and step tags, badges, numeric and technical labels) SHALL use JetBrains Mono, falling back to `ui-monospace`, then `monospace`, with tabular numerals.

#### Scenario: Code font

- **WHEN** inline code or a code block renders
- **THEN** its font stack begins with the self-hosted JetBrains Mono face (and its size-matched fallback), followed by `ui-monospace` and `monospace`

#### Scenario: Tabular numerals

- **WHEN** an element marked as monospace shows digits
- **THEN** its `font-variant-numeric` is `tabular-nums`

### Requirement: Webfonts are self-hosted and do not block rendering

Space Grotesk and JetBrains Mono SHALL be served from the site's own origin with a swap display strategy and a size-matched fallback, so text is visible before the webfont loads and layout shift stays within the existing performance budget. Inter SHALL NOT be downloaded.

#### Scenario: No third-party font requests

- **WHEN** a page loads
- **THEN** no request is made to a third-party font host and no Inter font file is requested

#### Scenario: Text visible before fonts load

- **WHEN** a page loads on a slow connection
- **THEN** headings and body text are visible in a fallback face before the webfonts arrive

### Requirement: Bangla text keeps its own face

Text in Bangla SHALL continue to use Noto Sans Bengali with its existing larger size, looser line height and no letter spacing, unaffected by the Latin font roles.

#### Scenario: Bangla heading

- **WHEN** a heading renders on a Bangla page
- **THEN** it uses Noto Sans Bengali with letter spacing `0`
