# EventFlow — Smart Event Management Platform

A premium, local-first, multi-page event management SaaS application built with React, TypeScript, Vite and Tailwind CSS.

![Stack](https://img.shields.io/badge/React-18-61DAFB?logo=react) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript) ![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite) ![Tailwind](https://img.shields.io/badge/Tailwind-CSS-06B6D4?logo=tailwindcss)

## Features

- **Landing page** — polished marketing site with features, workflow, comparison and FAQ
- **Dashboard** — live stats, registration trends, category distribution, deadline reminders, recent activity
- **Events** — full CRUD, categories, capacity tracking, status workflow (draft → published → completed/cancelled), search, filters, sorting, pagination, duplication, CSV export
- **Event details** — stats, participant roster, registration, .ics calendar export, print-friendly report
- **Registrations** — participant directory, registration cancellation, duplicate/capacity/deadline enforcement, CSV import with row-level error reporting, CSV export
- **Calendar** — month view, category filters, day/event detail dialogs, .ics export
- **Attendance** — per-participant and bulk marking, accurate attendance-rate calculations, CSV export
- **Analytics** — date-range trends, status/category distributions, capacity utilization, event performance table
- **Activity Center** — chronological log of real app actions
- **Settings** — theme (light/dark/system), preferences, JSON backup/restore, demo reset, storage info
- **Help** — in-app documentation for every implemented feature
- **Global search** — ⌘K/Ctrl+K palette across events and people

## Architecture

```
src/
├── components/
│   ├── ui/            # design-system primitives (button, card, dialog, table, …)
│   ├── layout/        # AppLayout: sidebar, topbar, global search, mobile drawer
│   └── ErrorBoundary.tsx
├── context/           # AppContext: data loading, toasts, activity logging
├── features/events/   # EventFormDialog + EventThumb (shared)
├── hooks/             # useTheme, useLocalStorage
├── lib/               # utils, analytics, validation, registration rules (+ tests)
├── pages/             # one file per route
├── storage/           # idb wrapper, repository, seed data, CSV/ICS export (+ tests)
└── types/             # domain types
```

Data flow: pages → `AppContext` (in-memory state) → `storage/repo` (IndexedDB via `idb`) → re-render. UI, business rules (`lib/registration.ts`, `lib/analytics.ts`) and persistence are fully separated.

## Tech stack

React 18 · TypeScript (strict) · Vite 8 · Tailwind CSS 3 · React Router 7 · Recharts · Framer Motion · Lucide · React Hook Form + Zod · `idb` (IndexedDB) · Vitest + Testing Library · Playwright

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
```

The app loads a realistic **demo dataset** on first run (clearly marked as demo data). Reset or clear it any time in **Settings**.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Typecheck + production build → `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit/integration/component tests |
| `npm run test:coverage` | Tests with coverage report |
| `npm run test:e2e` | Playwright end-to-end tests |
| `npm run typecheck` | `tsc -b` strict check |

## Testing

- **62 automated tests** across 10 files: date/CSV/analytics/registration/validation/utils unit tests, IndexedDB repository tests (fake-indexeddb), and RTL component/integration tests including a full create-event flow.
- **Playwright e2e** (`e2e/app.spec.ts`): landing → app navigation, dashboard stats, all-route navigation, ⌘K search, event creation with reload persistence, registration create/cancel, attendance persistence, CSV import validation, settings-preference application — desktop + mobile viewport projects.

## Deployment (Vercel CLI)

**Live production URL:** https://eventmanager-blond.vercel.app

```bash
npm install
npm run lint
npm run typecheck
npm test
npm run build
npm install -g vercel
vercel login
vercel            # preview deployment
vercel --prod     # production deployment
```

`vercel.json` provides the SPA rewrite (`/* → /index.html`). No environment variables are required — the app is fully client-side.

> **Note:** `public/robots.txt` and `public/sitemap.xml` reference the production URL `https://eventmanager-blond.vercel.app`. Update them if you deploy to a custom domain.

## Data & privacy

- All data lives in **IndexedDB** inside the user's browser. There is no backend, no accounts, no analytics, no tracking.
- Export a full JSON backup or per-entity CSVs anytime (Settings / page toolbars).
- **Limitations (by design):** no cross-device sync, no multi-user collaboration, no server-side validation. Client-side checks are convenience guards, not security boundaries. Do not store sensitive participant data you cannot afford to lose — export backups regularly.

## License

MIT
