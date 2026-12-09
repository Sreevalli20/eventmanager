# Project Scope — EventFlow

## In scope (implemented)

- Public landing page explaining the product.
- Authenticated-style app shell (no real auth — see limitations) with sidebar navigation, mobile drawer, breadcrumbs via page headers, global ⌘K search, toasts and an ErrorBoundary.
- **Dashboard** — aggregate stats, upcoming-event reminders, registration trend chart, category distribution, recent activity.
- **Events** — full CRUD, categories (conference, workshop, webinar, meetup, social, sports, other), capacity tracking, status workflow (draft → published → completed/cancelled), search/filters/sorting/pagination, duplicate, CSV export, delete with undo.
- **Event detail** — stats, participant roster, manual registration dialog (existing or new participant), CSV export, .ics download, print report, status actions, recently-viewed list, delete with undo.
- **Registrations** — participant directory with per-participant stats, all-registrations view with status/event filters, registration cancellation with undo, CSV participant import with row-level validation reporting, CSV exports.
- **Calendar** — month grid, category filters, day/event detail dialogs, week-start preference, .ics export.
- **Attendance** — per-event roster, present/absent/unmark per participant, bulk marking, attendance-rate calculation, CSV export.
- **Analytics** — date-range trends (7/30/90 days/all), status and category distributions, capacity utilization, event performance table (Recharts, lazy-loaded).
- **Activity Center** — chronological log of real mutations (event lifecycle, registrations, attendance, imports, resets, restores).
- **Settings** — theme (light/dark/system), date-format and week-start preferences (actually consumed by the UI), JSON backup export/restore, demo-data reset, clear-all, record counts and storage-usage estimate.
- **Help** — searchable in-app documentation for every implemented feature.
- **Quality infrastructure** — strict TypeScript, ESLint, Zod validation, Vitest + Testing Library + fake-indexeddb unit/component tests, Playwright e2e (desktop + mobile), production build with route-level code splitting, SEO files, Vercel deployment config.

## Explicitly out of scope (not implemented, by design)

- User accounts, authentication, roles or permissions.
- Multi-user collaboration or shared workspaces.
- Cross-device synchronization or cloud storage.
- Real-time updates between users.
- Server-side API, server-side validation or a managed database.
- Email/SMS notifications, payment processing, ticketing/check-in hardware integration.
- Encryption at rest (IndexedDB is protected only by browser site-data isolation).
- Native mobile apps.

## Data boundary

All application data is stored in the browser's IndexedDB (`eventflow-db`, schema version 1). There is no backend. Participant records are realistic **demo data** generated on first run and clearly flagged as demo in the UI where relevant; users can reset or clear it at any time.
