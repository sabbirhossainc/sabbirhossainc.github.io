# content-cache-refresh Specification

## Purpose

Defines how content saved in the admin reaches the cached public pages now that the admin and the public site run as separate apps, how that refresh is protected, and what the owner sees when it fails.

## Requirements

### Requirement: Admin saves refresh the public site

When the owner saves, publishes, unpublishes, reorders or deletes content in the admin, the public pages showing that content SHALL serve the new version on the next request, with no stale-while-revalidate window.

#### Scenario: Edit an article

- **WHEN** the owner edits a published article's title in the admin and saves
- **THEN** the next request for that article on the public site shows the new title

#### Scenario: Toggle a feature flag

- **WHEN** the owner changes a page's flag from live to coming soon
- **THEN** the next request for that page on the public site shows the coming-soon state

### Requirement: The refresh endpoint is protected

The public app's refresh endpoint SHALL accept only POST requests that carry the shared refresh secret, SHALL only invalidate the cache tags named in the request, and SHALL reject anything else without side effects.

#### Scenario: Missing or wrong secret

- **WHEN** a request reaches the refresh endpoint without the secret or with a wrong one
- **THEN** it gets a 401 and no cache entry is invalidated

#### Scenario: Wrong method

- **WHEN** a GET request reaches the refresh endpoint
- **THEN** it gets a 405

#### Scenario: Malformed body

- **WHEN** an authorised request has no tags, too many tags, or tags that are not strings
- **THEN** it gets a 400 and no cache entry is invalidated

### Requirement: A failed refresh is visible and recoverable

If the public site cannot be refreshed, the admin SHALL still keep the saved change, SHALL tell the owner that the public site may show the old version, and SHALL record the failure in the audit log.

#### Scenario: Public site unreachable

- **WHEN** the owner saves an article while the refresh endpoint is unreachable
- **THEN** the article is saved, the owner sees a warning that the public site wasn't refreshed, and the audit log records the failed refresh with the tags it covered

#### Scenario: Retry

- **WHEN** the refresh fails on the first attempt and succeeds on a retry within the same save
- **THEN** the owner sees no warning

### Requirement: Scheduled and system jobs keep refreshing

Scheduled publishing and other system jobs that change public content SHALL keep refreshing the public site after the split.

#### Scenario: Scheduled publish

- **WHEN** the scheduled publish job publishes an article whose time has come
- **THEN** the next request for the article list on the public site includes it
