# User Guide — EventFlow

EventFlow is a local-first event management app: everything is stored in your browser — no account, no server. On first visit it loads a clearly-marked **demo dataset** so you can explore immediately.

## Getting around

- **Landing page** (`/`) — what EventFlow does and a "Get started" entry into the app.
- **App shell** (`/app/*`) — sidebar navigation on desktop, drawer menu on mobile.
- **⌘K / Ctrl+K** — global search across events and participants from anywhere.
- **Toasts** — confirmations after actions; destructive actions (delete event, cancel registration) show an **Undo** button for ~8 seconds.
- **Help** (`/app/help`) — searchable in-app documentation for every feature.

## Dashboard (`/app`)

Live totals (events, registrations, attendance rate), upcoming-event deadline reminders, registration-trend and category charts, and recent activity. Everything is computed from your real data — nothing is hardcoded.

## Events (`/app/events`)

- **New event** → fill title, description, category, venue, capacity, start/end times and registration deadline (validated: end after start, deadline before start, capacity ≥ 1).
- Cards show capacity usage; the **⋯** menu offers Edit, Duplicate, Publish, Mark completed and Delete.
- Search, category/status filters, sorting and pagination are in the filter bar; **Export CSV** downloads the filtered list.
- Deleting an event removes its registrations and attendance too — **Undo** in the toast restores everything.

## Event detail (`/app/events/:id`)

Stats (registrations/capacity, deadline, attendance rate), participant roster, and actions: Edit, Register, CSV export, .ics download, Print report, status changes, Delete (with Undo). "Recently viewed" links appear at the bottom.

## Registrations (`/app/registrations`)

Two tabs:

- **Participants** — directory with event-count and attendance stats per person.
- **All registrations** — every registration with status/event filters; **Cancel** frees the capacity slot and can be undone.

**Add participant** creates a person record. **Import CSV** accepts `name,email` (required) plus optional `phone,organization,event` columns; rows with bad emails, missing fields or duplicate emails are skipped and reported — nothing is silently dropped.

## Calendar (`/app/calendar`)

Month grid of events; filter by category; click a day for its events; download .ics files. Week start (Sunday/Monday) follows Settings.

## Attendance (`/app/attendance`)

Pick an event → roster of non-cancelled registrants → mark **P**resent / **A**bsent / unmark, individually or in bulk for the filtered list. Summary cards show the attendance rate (present ÷ marked). Export the roster to CSV.

## Analytics (`/app/analytics`)

Range filter (7/30/90 days/all), registration trends, status and category distributions, capacity utilization and an event-performance table.

## Activity (`/app/activity`)

Chronological log of real actions: events created/updated/deleted/restored, registrations added/cancelled, attendance updates, imports, resets.

## Settings (`/app/settings`)

- **Appearance** — light / dark / system theme (applies instantly, remembered across visits, no flash on reload).
- **Preferences** — date format (short/medium/long) and calendar week start — both genuinely applied across the app.
- **Data & storage** — record counts, storage estimate, **Export full backup (JSON)**, **Import backup** (validated), **Reset demo data**, **Clear all data**.

## Data safety tips

- Export a JSON backup before big changes or periodically — IndexedDB can be cleared by the browser.
- CSV exports are for spreadsheets; the JSON backup is the full-fidelity snapshot.
- Everything is local: don't enter data you couldn't afford to lose without a backup.
