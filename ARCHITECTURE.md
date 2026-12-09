# Architecture

## Principles

- **Local-first**: IndexedDB is the system of record; React state is a read-through cache refreshed after every mutation.
- **Separation of concerns**: UI components never touch IndexedDB directly — they call repository functions or `AppContext` actions.
- **Strict TypeScript**: `strict: true`, `noUnusedLocals`, `noUncheckedSideEffectImports`; domain types live in `src/types`.

## Layers

```
┌─────────────────────────────────────────────┐
│ Pages (routes)  src/pages/*                 │
├─────────────────────────────────────────────┤
│ Features      src/features/events           │  shared composite UI + form logic
├─────────────────────────────────────────────┤
│ UI kit        src/components/ui             │  design-system primitives
├─────────────────────────────────────────────┤
│ AppContext    src/context/AppContext.tsx    │  state, refresh, toasts, activity log
├─────────────────────────────────────────────┤
│ Domain logic  src/lib/{analytics,           │  pure functions — fully unit-tested
│               registration,validation}.ts   │
├─────────────────────────────────────────────┤
│ Repository    src/storage/repo.ts           │  typed CRUD over idb
├─────────────────────────────────────────────┤
│ IndexedDB     src/storage/db.ts             │  schema v1, stores + indexes
└─────────────────────────────────────────────┘
```

## Storage schema (DB `eventflow-db`, version 1)

| Store | Key | Indexes |
|---|---|---|
| `events` | `id` | — |
| `participants` | `id` | — |
| `registrations` | `id` | `byEvent`, `byParticipant`, unique `byEventParticipant` |
| `attendance` | `id` | `byEvent`, unique `byEventParticipant` |
| `activities` | `id` | `byTime` |
| `meta` | `key` | — |

The unique compound index on `[eventId, participantId]` enforces one registration/attendance record per person per event at the storage layer.

## Key design decisions

- **`canRegister()`** centralizes all registration guardrails (status, dates, deadline, duplicates, capacity) — used by the UI *and* CSV import.
- **Activity log** is written on every mutation and rendered in Activity Center + Dashboard.
- **Route-based code splitting** via `React.lazy`; `recharts`/`framer-motion` are manual chunks.
- **Theme** resolved from `localStorage` + `prefers-color-scheme`, applied as `.dark` class on `<html>`.
- **Dates**: event times are stored as local-naive `YYYY-MM-DDTHH:mm`; registration timestamps are UTC ISO. All bucketing uses `localDateKey()` to avoid UTC drift.
- **CSV import** validates file size (≤2 MB), required columns, email format, dedupes by email, and reports skipped rows — never silently drops data.

## Testing strategy

| Level | Tooling | Location |
|---|---|---|
| Unit | Vitest | `src/lib/*.test.ts`, `src/storage/*.test.ts` |
| Component/Integration | Vitest + RTL + fake-indexeddb | `src/**/*.test.tsx` |
| E2E | Playwright | `e2e/app.spec.ts` (chromium + mobile projects) |

## Known limitations

- Single-user, single-device. No sync, auth, or server validation.
- `window.print()` reports use browser print; charts may need landscape for wide tables.
- IndexedDB can be evicted by the browser under storage pressure — use JSON backups.
