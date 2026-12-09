# Requirements — EventFlow

Functional requirements derived from `PROBLEM-STATEMENT.md`. Each requirement lists its implementation evidence; see `FEATURE-TRACEABILITY.md` for the full problem→feature→test matrix.

## FR-1 Event management

| ID | Requirement | Implementation |
|---|---|---|
| FR-1.1 | Create events with title, description, category, venue, capacity, start/end, registration deadline, image | `src/features/events/EventForm.tsx`, Zod `eventSchema` in `src/lib/validation.ts` |
| FR-1.2 | Edit and delete events; delete removes dependent registrations and attendance, with undo | `src/pages/Events.tsx`, `src/pages/EventDetail.tsx`, `src/pages/undo.test.tsx` |
| FR-1.3 | Status lifecycle: draft → published → completed/cancelled | Status actions in Events row menu and EventDetail; `canRegister` enforces published-only registration |
| FR-1.4 | Search, filter (category, status), sort, paginate event list | `src/pages/Events.tsx` |
| FR-1.5 | Duplicate an event as a new draft | `handleDuplicate` in `src/pages/Events.tsx` |
| FR-1.6 | Persist events across reloads/restarts | IndexedDB `events` store via `src/storage/repo.ts` |

## FR-2 Registration

| ID | Requirement | Implementation |
|---|---|---|
| FR-2.1 | Register a participant (existing or new) to an event | `RegisterDialog` in `src/pages/EventDetail.tsx` |
| FR-2.2 | Enforce no duplicates, capacity limit, registration deadline, published status | `canRegister()` in `src/lib/registration.ts` — shared by UI and CSV import |
| FR-2.3 | Cancel a registration, freeing the capacity slot, with undo | `src/pages/Registrations.tsx`, undo restores the exact prior record |
| FR-2.4 | List participants and registrations with filters and search | `src/pages/Registrations.tsx` |
| FR-2.5 | Import participants (+ optional event assignment) from CSV with row-level error reporting | `ImportDialog` in `src/pages/Registrations.tsx`; ≤2 MB cap, required `name`/`email` columns, email format + dedupe validation |

## FR-3 Attendance

| ID | Requirement | Implementation |
|---|---|---|
| FR-3.1 | Mark each registrant present/absent/unmarked per event | `src/pages/Attendance.tsx` |
| FR-3.2 | Bulk-mark a filtered roster | Bulk controls in `src/pages/Attendance.tsx` |
| FR-3.3 | Compute attendance rate = present ÷ marked (unmarked excluded) | `src/lib/analytics.ts`, verified in `analytics.test.ts` |
| FR-3.4 | Export attendance roster to CSV | `attendanceToCSV` in `src/storage/export.ts` |

## FR-4 Scheduling & discovery

| ID | Requirement | Implementation |
|---|---|---|
| FR-4.1 | Month calendar of events with category filters and day details | `src/pages/CalendarPage.tsx` |
| FR-4.2 | Configurable week start (Sun/Mon) | Settings → `eventflow-week-start`, consumed by CalendarPage |
| FR-4.3 | Global search across events and participants | ⌘K palette in `src/components/layout/AppLayout.tsx` |
| FR-4.4 | .ics calendar export per event | `eventToICS` in `src/storage/export.ts` |

## FR-5 Reporting & analytics

| ID | Requirement | Implementation |
|---|---|---|
| FR-5.1 | Dashboard stats, trends, distributions, deadline reminders, recent activity | `src/pages/Dashboard.tsx`, `src/lib/analytics.ts` |
| FR-5.2 | Analytics page with range filter, utilization and event performance | `src/pages/Analytics.tsx` (recharts, lazy chunk) |
| FR-5.3 | CSV exports for events, participants, registrations, attendance | `src/storage/export.ts` + page toolbars |
| FR-5.4 | Print-friendly event report | `window.print()` on EventDetail |
| FR-5.5 | Chronological activity log of real mutations | `activities` store + `src/pages/Activity.tsx` |

## FR-6 Data management & preferences

| ID | Requirement | Implementation |
|---|---|---|
| FR-6.1 | Theme light/dark/system persisted, no flash on load | `src/hooks/useTheme.ts`, pre-paint script in `index.html` |
| FR-6.2 | Date-format preference actually applied to all date rendering | `getDateFormatPref()` in `src/lib/utils.ts` |
| FR-6.3 | Full JSON backup export and validated restore | `exportBackup`/`restoreBackup` in `src/storage/repo.ts`, Settings page |
| FR-6.4 | Demo-data reset and clear-all with confirmation | `src/pages/Settings.tsx` |
| FR-6.5 | Storage usage estimate and record counts | `storageUsage()` in `src/storage/db.ts` |

## FR-7 Quality & delivery

| ID | Requirement | Implementation |
|---|---|---|
| FR-7.1 | Strict TypeScript, ESLint clean | `tsconfig.app.json` strict; `npm run typecheck`, `npm run lint` |
| FR-7.2 | Automated tests at unit, component and e2e levels | Vitest suite (`src/**/*.test.*`), Playwright (`e2e/app.spec.ts`) |
| FR-7.3 | Production deployment with SPA routing | `vercel.json` rewrite; Vercel CLI deploy |
| FR-7.4 | SEO metadata, sitemap, robots | `index.html`, `public/sitemap.xml`, `public/robots.txt` |

## Non-functional requirements

- **NFR-1 Local-first**: zero network calls for application data; works fully offline after first load.
- **NFR-2 Responsive**: usable from mobile viewport (360 px+) through desktop; no horizontal overflow.
- **NFR-3 Accessible**: WCAG-oriented semantics, keyboard navigation, focus management, `prefers-reduced-motion`.
- **NFR-4 Performant**: route-level code splitting; charts isolated to a lazy chunk; self-hosted fonts.
- **NFR-5 Honest UX**: destructive actions confirm *and* offer undo; demo data is labelled; limitations are documented.
