# admin-app Specification

## Purpose

Defines where the admin panel is served and who can reach it: a separate app and deployment from the public site, on its own host, behind the owner and second-factor gate.

## Requirements

### Requirement: Admin is a separate app and deployment

The admin panel SHALL be built and deployed independently of the public site. A build or deployment of one SHALL NOT require building or deploying the other, and neither app's code SHALL import the other's.

#### Scenario: Independent builds

- **WHEN** only the admin app is built
- **THEN** the build succeeds without building the public app, and vice versa

#### Scenario: No cross-app imports

- **WHEN** the dependency check runs
- **THEN** it reports an error for any import from the public app into the admin app or from the admin app into the public app

### Requirement: Admin URLs are unchanged

The admin SHALL be served on the admin host under the same paths as before the split (`/admin` and its sub-paths), with the authentication endpoints under `/api/auth`. The bare admin host root SHALL redirect to `/admin`.

#### Scenario: Existing admin link

- **WHEN** the owner opens a bookmarked `https://admin.sabbirhossain.dev/admin/articles`
- **THEN** the articles page of the admin loads (after the gate)

#### Scenario: Admin host root

- **WHEN** someone requests `https://admin.sabbirhossain.dev/`
- **THEN** they are redirected to `/admin`

#### Scenario: Other paths on the admin host

- **WHEN** someone requests a path on the admin host that is neither under `/admin` nor under `/api/auth`
- **THEN** the response is a 404 marked `noindex`

### Requirement: Access gate is preserved

The admin SHALL keep the existing gate: no session goes to the sign-in page; a signed-in account that is not the owner gets a 404; an owner session without a second factor goes to the verify page; every admin page and action re-checks ownership on the server. Every admin response SHALL be `noindex` and uncacheable and SHALL carry the strict nonce-based CSP.

#### Scenario: Signed out

- **WHEN** a visitor with no session requests `/admin`
- **THEN** they are redirected to `/admin/sign-in`

#### Scenario: Not the owner

- **WHEN** a signed-in account that is not the owner requests any admin page
- **THEN** the response is a 404

#### Scenario: Missing second factor

- **WHEN** the owner is signed in without a verified second factor and requests `/admin`
- **THEN** they are redirected to the verify page with a `next` back to `/admin`

#### Scenario: Response headers

- **WHEN** any admin page is served
- **THEN** it carries `X-Robots-Tag: noindex, nofollow`, `Cache-Control: private, no-store` and a nonce-based `Content-Security-Policy`

### Requirement: Existing sign-in methods keep working

GitHub sign-in, and the passkeys, TOTP authenticators and backup codes registered before the split, SHALL keep working after it without re-enrolment.

#### Scenario: Passkey after the split

- **WHEN** the owner signs in with a passkey registered before the split
- **THEN** the sign-in succeeds

#### Scenario: GitHub callback

- **WHEN** the owner signs in with GitHub
- **THEN** the OAuth callback on the admin host completes and the owner reaches the verify step

### Requirement: Public host has no admin

The public host SHALL serve no admin pages and no authentication endpoints. Requests for `/admin`, its sub-paths or `/api/auth` on the public host SHALL return 404.

#### Scenario: Admin path on the public host

- **WHEN** someone requests `https://sabbirhossain.dev/admin`
- **THEN** the response is a 404 and does not reveal that an admin exists

#### Scenario: Auth path on the public host

- **WHEN** someone requests `https://sabbirhossain.dev/api/auth/session`
- **THEN** the response is a 404

### Requirement: Both apps run locally side by side

Local development SHALL run the public site and the admin as two servers on fixed ports (public 3000, admin 3001) against the same local database, and admin uploads SHALL be visible on the public site.

#### Scenario: Upload in development

- **WHEN** the owner uploads an image in the local admin and opens the page that uses it on the local public site
- **THEN** the image loads
