# Spec Delta

## Purpose

Defines the admin home page (`/`): an overview of the site's recent traffic, the work waiting for the owner, and recent changes, each linking to the page where the owner acts on it.

## ADDED Requirements

### Requirement: Headline visitors metric

The dashboard SHALL show the number of visitors from the site's own analytics for a period of 7 or 30 days (7 by default), with a daily chart of that period. The period SHALL live in the URL. A link SHALL lead to the Analytics page for the same period.

#### Scenario: Default period

- **WHEN** the owner opens `/admin`
- **THEN** the headline shows visitors for the last 7 days and a chart with one point per day

#### Scenario: Switch period

- **WHEN** the owner chooses "30 days"
- **THEN** the URL gains the 30-day period, the headline and chart show 30 days, and reloading keeps it

### Requirement: Chart has a text alternative

The headline chart SHALL come with a text summary that a screen reader can read (total, busiest day and the change from the previous period), and SHALL not rely on colour alone.

#### Scenario: Screen reader summary

- **WHEN** a screen reader reaches the chart
- **THEN** it reads a summary such as "312 visitors in 7 days, busiest Dec 16 with 81, up 12% on the previous 7 days"

### Requirement: Analytics outage does not break the dashboard

If the analytics source fails, the headline SHALL show an error state in the same place with a retry link, and the rest of the dashboard SHALL still render.

#### Scenario: Analytics down

- **WHEN** the analytics query fails
- **THEN** the headline region says the numbers couldn't be loaded and offers "Try again", while the summary cards and recent changes still show

### Requirement: Summary cards

Below the headline the dashboard SHALL show three summary cards, each a link to the page where the owner acts: unread messages (Inbox), unpublished articles (Articles) and Bangla coverage (percent done, with the per-status counts and the "I have skimmed the Bangla" action while not yet skimmed).

#### Scenario: Unread messages card

- **WHEN** there are 3 unread messages
- **THEN** the Inbox card shows 3 and following it opens `/admin/inbox`

#### Scenario: Skim action

- **WHEN** the Bangla has not been marked skimmed and the owner uses "I have skimmed the Bangla"
- **THEN** the coverage card updates and the action no longer shows

### Requirement: Site counters

The dashboard SHALL keep the site counters it shows today (projects, hidden home sections, live pages), each linking to its page, as stat tiles.

#### Scenario: Hidden sections tile

- **WHEN** two home sections are hidden
- **THEN** a "Hidden home sections" tile shows 2 and links to `/admin/sections`

### Requirement: Token expiry alerts

When a deploy-provider token expires within the warning window or has expired, the dashboard SHALL show an alert above the headline that names the provider, says when it expires or that it has expired, and links to Integrations.

#### Scenario: Expiring Vercel token

- **WHEN** the Vercel token expires in 5 days
- **THEN** an alert reads "Your Vercel token expires in 5 days." with a "Replace it" link to `/admin/integrations`

### Requirement: Recent changes rail

A right rail SHALL list the latest audit entries (up to 8) as a timeline with the time and the action, and link to the full audit log. With no entries it SHALL show one muted sentence instead.

#### Scenario: No changes

- **WHEN** the audit log is empty
- **THEN** the rail shows "No changes yet." and still links to the audit log

### Requirement: Dashboard loads in place

While the dashboard's data loads, each region SHALL show a skeleton of its final shape inside the shell, marked busy for assistive technology. No full-page spinner SHALL be shown.

#### Scenario: Slow load

- **WHEN** the dashboard data takes two seconds to arrive
- **THEN** the shell is usable and each region shows a skeleton with `aria-busy="true"` until its data renders
