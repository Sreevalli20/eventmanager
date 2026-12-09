# Testing — EventFlow

All commands run from the repository root with Node.js (developed on Node 24, Windows 11).

## Commands

| Command | What it does |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Vite dev server → http://localhost:5173 |
| `npm run typecheck` | `tsc -b --noEmit` — strict TypeScript check |
| `npm run lint` | ESLint (flat config: typescript-eslint, react-hooks, react-refresh) |
| `npm test` | Vitest unit/component/integration suite (jsdom + fake-indexeddb) |
| `npm run test:coverage` | Same suite with v8 coverage report (`coverage/`) |
| `npm run test:e2e` / `npx playwright test` | Playwright e2e — desktop Chromium + mobile (Pixel-profile) projects |
| `npm run build` | Typecheck + production build → `dist/` with route-level code splitting |
| `npm run preview` | Serve the production build locally |
| `npm audit` | Dependency vulnerability audit |

## Test inventory (latest verified run)

- **Unit/integration/component: 64 tests across 11 files — all passing.**
  - `src/lib/*.test.ts` — date/CSV/analytics/registration/validation/utils logic (capacity, deadline, duplicate guards; date-format and week-start preferences; CSV escaping/parsing; attendance-rate math).
  - `src/storage/*.test.ts` — IndexedDB repository against fake-indexeddb: CRUD, unique compound indexes, backup/restore round-trip, seed idempotency.
  - `src/pages/*.test.tsx`, `src/features/events/EventForm.test.tsx` — RTL component tests with a real `AppProvider` + fake IndexedDB: dashboard stats, page smoke tests for all 11 routes, event-form validation, and destructive-action undo flows.
- **E2E: 20 tests — all passing** (`e2e/app.spec.ts`), each scenario on both desktop and mobile viewports: landing, app navigation to every route, dashboard stats, ⌘K search, event create + reload persistence, registration create/cancel, attendance persistence, CSV import validation, settings preferences actually applying.

## What is covered where

| Layer | Tooling | Notes |
|---|---|---|
| Pure logic (`src/lib`) | Vitest | ~80–97% line coverage |
| Storage (`src/storage`) | Vitest + fake-indexeddb | ~95% line coverage; real IndexedDB semantics incl. unique indexes |
| Pages/components | Vitest + RTL | Smoke + interaction tests; deeper flows also covered by e2e |
| Browser journeys | Playwright | Real Chromium, desktop + mobile emulation, persistence across reload |

## Coverage honesty

`npm run test:coverage` reports ~60% lines overall — logic and storage layers are well covered; page-level *unit* coverage is ~45% because complex page interactions are exercised through the Playwright suite instead (coverage tools do not instrument e2e). This is a deliberate, documented trade-off, not hidden.

## Regression prevention

- Every defect found in the independent audits has a dedicated regression test (settings preferences, mobile overflow via e2e viewport assertions, undo flows, chunk-error recovery guard).
- `npm run build` runs the typecheck first, so type errors cannot reach production.
- CI is intentionally not configured; verification is local + Vercel CLI deploy (see `DEPLOYMENT.md`).
