# Problem Statement — EventFlow

## Problem background

Event organizers, educational institutions, student communities and small organizations typically manage events with disconnected tools: spreadsheets for registrations, paper or chat-based attendance records, and scattered messages or documents for event information.

This fragmentation produces recurring operational problems:

- **Fragmented event records** — event details live in different places, so nobody can answer "what events do we have and what is their status?" quickly.
- **Inefficient participant registration** — manual sign-up sheets and messages make it slow to know who is coming.
- **Difficulty monitoring registration capacity** — without a live count against a capacity limit, events are over- or under-booked.
- **Manual attendance recording** — attendance is taken on paper and re-typed later, if at all.
- **Inconsistent event information** — different channels publish different dates, venues or details.
- **Limited visibility into event performance** — there is no easy way to see registration trends, capacity utilization or attendance rates.
- **Time-consuming reporting** — organizers rebuild spreadsheets by hand to produce attendee lists and summaries.
- **Difficult access to centralized event information** — participants cannot find a single place listing upcoming events.

These are the problem conditions this project set out to address. They are stated as the identified problem context for the target audience — the project does not claim to have conducted a formal industry study.

## Target users

- College event coordinators and student organizations
- Educational institutions running workshops, seminars and camps
- Small organizations and community groups running meetups and events
- Individual event administrators managing their own events

> **Scope note:** these are the *intended* users. The application has not been deployed to or adopted by any real organization; all in-app data is either user-entered or the clearly-marked built-in demo dataset.

## Proposed solution

**EventFlow — Smart Event Management Platform** is a centralized, local-first event management application that brings event creation, scheduling, participant registration, attendance tracking, reporting and calendar export into one consistent interface.

Instead of separate spreadsheets and messages, an organizer uses one workspace where:

- Events are created once and carry their own status, capacity, deadline and details.
- Participants register against an event, with duplicate, capacity and deadline rules enforced automatically.
- Attendance is recorded per participant or in bulk against the registration roster.
- Dashboards and analytics turn the recorded data into trends, utilization and attendance-rate reports.
- CSV and ICS exports produce shareable attendee lists and calendar files without manual re-typing.

## How the solution maps to the problem

| Problem condition | EventFlow capability |
|---|---|
| Fragmented event records | Single workspace: Events CRUD with draft/published/completed/cancelled lifecycle, persisted in IndexedDB |
| Inefficient registration | Event detail + Registrations pages: register existing/new participants, cancel with capacity slot release |
| Capacity monitoring | Live capacity bars and utilization percentages on event cards, detail page and analytics |
| Manual attendance | Attendance page with per-participant and bulk present/absent/unmark marking |
| Inconsistent information | One canonical record per event; .ics export for calendar apps; print-friendly reports |
| Limited performance visibility | Dashboard + Analytics: registration trends, category distribution, capacity utilization, event performance |
| Time-consuming reporting | One-click CSV exports (events, participants, registrations, attendance) and JSON backup |
| Poor information discovery | Landing page, calendar view, global ⌘K search and in-app Help |

## Success criteria used for this project

- Every stated problem maps to at least one implemented, tested feature (see `FEATURE-TRACEABILITY.md`).
- Core workflows (create event → register → attend → report/export) work end-to-end in the browser.
- Data survives refresh and browser restarts (IndexedDB), with export/backup for portability.
- The app is usable by a first-time visitor without external documentation.
