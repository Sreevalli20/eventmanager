# Feature Demonstration Guide

How an evaluator can verify each major feature in ~15 minutes. Live app: https://eventmanager-blond.vercel.app — or locally with `npm run dev` after `npm install`.

The app seeds a **demo dataset** on first run (14 events across all statuses/categories, 32 participants, hundreds of registrations, attendance for completed events). Demo records are generated sample data — not real customer data. Reset or clear anytime in **Settings**.

## Suggested tour

| Step | Where | What to verify | Expected result |
|---|---|---|---|
| 1 | `/` (landing) | Hero, features, workflow, FAQ | Marketing page renders; "Get started" enters `/app` |
| 2 | `/app` (dashboard) | Stats cards, charts, deadline reminders, recent activity | Numbers match seeded data; charts render (lazy chunk loads once) |
| 3 | `/app/events` | Search "React Summit", filter by category/status, sort | List narrows correctly; capacity bars show e.g. 180/250 |
| 4 | Events → **New event** | Create a draft, then publish via ⋯ menu | Toast confirms; event appears; status badge changes |
| 5 | Open the new event | Register a participant (existing or new) | Roster grows; capacity % updates; duplicate registration is blocked with a message |
| 6 | Registrations → All registrations | Cancel a registration | Status → cancelled, capacity slot freed; **Undo** toast restores it |
| 7 | Delete the test event (⋯ → Delete → confirm) | Confirm dialog warns about cascade | Event + its registrations removed; **Undo** restores all within ~8 s |
| 8 | `/app/attendance` | Pick an event, mark P/A, try bulk | Attendance rate = present ÷ marked; persists after reload |
| 9 | `/app/calendar` | Month navigation, category filter, day dialog | Events on correct dates; .ics downloads |
| 10 | `/app/analytics` | Range filter 7/30/90/all | Charts and performance table update |
| 11 | ⌘K / Ctrl+K | Search a participant or event name | Palette lists matches; Enter navigates |
| 12 | `/app/settings` | Toggle dark theme, change date format & week start, check storage | Theme persists across reload; calendar week rotates; preferences visibly change date rendering |
| 13 | Settings → Export backup → Import backup | JSON round-trip | Backup downloads; re-import restores data |
| 14 | Registrations → Import CSV | Upload a CSV with `name,email` (+ optional `event`) | Valid rows import; invalid rows reported, not silently dropped |
| 15 | Mobile viewport (~390 px) | Repeat navigation via drawer, open a dialog | No horizontal page zoom; dialog buttons reachable |

## Reproducing key evidence

- **Persistence:** create an event → reload → still there (IndexedDB).
- **Undo:** any delete/cancel shows an 8-second Undo toast.
- **Validation:** event form rejects end ≤ start and deadline ≥ start; registration blocks duplicates/capacity/deadline.
- **Exports:** CSV buttons on Events/Registrations/Attendance/Event-detail pages; .ics on event detail and calendar; JSON backup in Settings.
- **Activity log:** every mutation above appears in `/app/activity`.

## What "working" does NOT mean here

- No accounts/login — by design (see `LIMITATIONS.md`).
- No cross-device sync — data is per-browser.
- Demo records are samples; replace them via Settings for real use.
