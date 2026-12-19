# Spec Delta

## Purpose

Moves the admin from the `/admin` path prefix to the root of its own host, now that it has the admin subdomain to itself.

## ADDED Requirements

### Requirement: Admin is served at its host's root

The admin SHALL be served at the root of the admin host: the dashboard at `/` and every other page directly under it (for example `/articles`, `/sign-in`, `/verify`), with the authentication endpoints under `/api/auth`. The old `/admin` prefix SHALL NOT be served or redirected: `/admin` and its sub-paths, and any other `/api` path, SHALL return a plain 404 marked `noindex`.

#### Scenario: Admin host root

- **WHEN** the owner requests `https://admin.sabbirhossain.dev/`
- **THEN** the dashboard loads (after the gate)

#### Scenario: A page under the root

- **WHEN** the owner opens `https://admin.sabbirhossain.dev/articles`
- **THEN** the articles page loads (after the gate)

#### Scenario: Old admin prefix

- **WHEN** anyone requests `/admin` or a path under `/admin/` on the admin host
- **THEN** the response is a plain 404 marked `noindex`, whatever the session

#### Scenario: Return path after the second factor

- **WHEN** the verify page receives a `next` that is off-site (such as `//evil.example`), the sign-in or verify page itself, or under `/admin` or `/api`
- **THEN** it returns the owner to the dashboard instead

## MODIFIED Requirements

### Requirement: Access gate is preserved

The admin SHALL keep the existing gate: no session goes to the sign-in page; a signed-in account that is not the owner gets a 404; an owner session without a second factor goes to the verify page; every admin page and action re-checks ownership on the server. Every admin response SHALL be `noindex` and uncacheable and SHALL carry the strict nonce-based CSP.

#### Scenario: Signed out

- **WHEN** a visitor with no session requests `/`
- **THEN** they are redirected to `/sign-in`

#### Scenario: Not the owner

- **WHEN** a signed-in account that is not the owner requests any admin page
- **THEN** the response is a 404

#### Scenario: Missing second factor

- **WHEN** the owner is signed in without a verified second factor and requests `/projects`
- **THEN** they are redirected to the verify page with a `next` back to `/projects`

#### Scenario: Response headers

- **WHEN** any admin page is served
- **THEN** it carries `X-Robots-Tag: noindex, nofollow`, `Cache-Control: private, no-store` and a nonce-based `Content-Security-Policy`

## REMOVED Requirements

### Requirement: Admin URLs are unchanged

**Reason**: The admin has its own host, so the `/admin` prefix is redundant. Pages move to the host's root (see "Admin is served at its host's root").
**Migration**: Old `/admin/...` bookmarks and the link in inbox notification emails sent before the change now return 404; the owner opens the same page without the prefix. The GitHub OAuth callback (`/api/auth/callback/github`) is unchanged.
