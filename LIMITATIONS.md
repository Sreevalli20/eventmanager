# Limitations — EventFlow

Stated plainly so evaluators and users know exactly what this application is and is not.

## Architectural limitations (by design)

1. **Local-first, single-user.** All data lives in the browser's IndexedDB (`eventflow-db`). There are no accounts, no authentication, no roles, no multi-user workspaces, no real-time collaboration and no cross-device synchronization. Two browsers/devices do not share data.
2. **No server.** There is no backend, API or server-side validation. Zod schemas and `canRegister()` guards are *convenience* checks inside the client — anyone who can open the app's storage can modify it. This is appropriate for a single-user local app, not a substitute for server enforcement in a multi-user product.
3. **Data fragility.** IndexedDB persists across reloads and restarts, but browsers can evict site data (storage pressure, "clear browsing data", private-mode quirks). **Export JSON backups regularly** (Settings → Export full backup). The app surfaces a storage-usage estimate to help.
4. **No encryption at rest.** Participant data is stored unencrypted; anyone with access to the device/profile can read it. Do not store sensitive personal data you could not afford to expose.
5. **Organizer-side registration only.** Participants cannot self-register via a public link; the organizer registers them manually or via CSV import.
6. **Calendar is month-view only**; .ics export covers calendar-app interop but there is no two-way calendar sync.
7. **No notifications** — no email/SMS reminders; deadline reminders appear only inside the app (dashboard).
8. **Print reports** rely on `window.print()`; wide tables may need landscape orientation.

## Product limitations

- Undo toasts cover event deletion and registration cancellation within an ~8-second window; after expiry, recovery is only possible via a prior JSON backup.
- Attendance has no QR-code or self check-in; marking is manual (per-participant or bulk).
- CSV import covers participants (+ optional event assignment); there is no event or attendance CSV *import*.
- Search covers events and participants; analytics are computed on the full local dataset, which is instant at this scale but untested at very large volumes.

## Verification limitations (honest disclosure)

- **Coverage:** ~60% lines overall (see `TESTING.md`); page-level unit coverage ~45%, compensated by e2e.
- **Accessibility:** Lighthouse Accessibility scores 100 and manual checks pass, but no full screen-reader (NVDA/VoiceOver) audit or physical-device lab test has been performed.
- **Lighthouse:** measured on the production landing page; app pages are covered by e2e and build analysis, not individually Lighthouse-scored.
- **Real-world usage:** no real organization has used this build; all evaluation evidence is automated tests, manual review and live-deployment checks. Demo data is generated, not customer data.

## If a managed/multi-user backend is required

The correct evolution is a managed backend (e.g., Supabase: Postgres + Auth + Row-Level Security + Realtime), keeping `src/storage/repo.ts` as the data-access seam to be swapped for API calls. **This has not been implemented** — it is a substantial architecture change and requires explicit authorization.
