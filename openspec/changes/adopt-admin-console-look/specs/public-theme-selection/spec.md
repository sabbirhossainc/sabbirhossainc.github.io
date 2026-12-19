# Spec Delta

## Purpose

Updates the old preview address scenario for the admin's move to its host's root.

## MODIFIED Requirements

### Requirement: The admin has no theme controls

The admin SHALL NOT offer any control to pick the public theme, set the default colour scheme, or preview themes.

#### Scenario: Settings page

- **WHEN** the owner opens the admin's Settings page
- **THEN** it shows no "UI theme" or "Colour scheme default" section

#### Scenario: Old preview address

- **WHEN** the owner requests `/preview` or `/admin/preview` on the admin host
- **THEN** a not-found response is shown and no preview is offered
