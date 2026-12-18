# public-theme-selection Specification

## Purpose

Defines who chooses the public site's theme: it is set in the public site's code and changed through a code change and deploy, never from the admin.

## Requirements

### Requirement: The public theme is chosen in code

The public site SHALL render with the theme its code names as active. No stored setting or admin action SHALL change which theme the public site uses.

#### Scenario: Stored setting is ignored

- **WHEN** the database's `site.theme` setting holds a value other than the theme named in code
- **THEN** public pages still render in the theme named in code

#### Scenario: Unknown theme in code

- **WHEN** the code names a theme that is not registered
- **THEN** public pages render in the default theme

### Requirement: The admin has no theme controls

The admin SHALL NOT offer any control to pick the public theme, set the default colour scheme, or preview themes.

#### Scenario: Settings page

- **WHEN** the owner opens the admin's Settings page
- **THEN** it shows no "UI theme" or "Colour scheme default" section

#### Scenario: Old preview address

- **WHEN** the owner requests `/admin/preview`
- **THEN** the admin's not-found page is shown and no preview is offered
