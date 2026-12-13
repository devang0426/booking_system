# Feature Specs

Build Admit One one feature file at a time, **in order**.

Each file lists:
- **Goal**: what the feature is for
- **Scope**: what's in and what's out
- **Files**: what it creates or changes
- **Test list**: the tests to write first, in order (red, then green)
- **Notes**: decisions and gotchas
- **Acceptance criteria**: what must pass before moving on

Follow `../ai-workflow-rules.md`. When a feature is done:

1. Set its **Status** to `Done`, with the date.
2. Tick its acceptance criteria. Add an "As built" note if anything
   changed.
3. Record it in `../progress-tracker.md`.
4. Update any context file the feature changed.

## Demo accounts

Feature 08's seed script creates these.

| Account | Email | Role | Password |
| ------- | ----- | ---- | -------- |
| Demo Admin | from `SEED_ADMIN_EMAIL` | `admin` | `SEED_ADMIN_PASSWORD` |
| Demo User | `user@admitone.dev` | `user` | `SEED_USER_PASSWORD` |

## Order

The deadline is **13 Dec 2026, 22:00 IST**. Times are targets, not limits.

| # | Feature | Side | Target |
| - | ------- | ---- | ------ |
| 01 | [Repo and tooling](feature-01-repo-tooling.md) | both | 30m |
| 02 | [Database schema and env](feature-02-database-schema.md) | backend | 45m |
| 03 | [Auth API](feature-03-auth-api.md) | backend | 1h30 |
| 04 | [Event admin API](feature-04-event-admin-api.md) | backend | 1h30 |
| 05 | [Event list and search](feature-05-event-list-search.md) | backend | 1h |
| 06 | [Book tickets](feature-06-book-tickets.md) | backend | 1h15 |
| 07 | [My bookings, cancel and add seats](feature-07-bookings-cancel-seats.md) | backend | 1h15 |
| 08 | [Seed data](feature-08-seed-backend-deploy.md) | backend | 30m |
| 09 | [Frontend foundation](feature-09-frontend-foundation.md) | frontend | 1h30 |
| 10 | [Auth screens](feature-10-auth-screens.md) | frontend | 45m |
| 11 | [Events dashboard and booking](feature-11-events-dashboard-booking.md) | frontend | 2h |
| 12 | [My Bookings page](feature-12-my-bookings-page.md) | frontend | 45m |
| 13 | [Admin screens](feature-13-admin-screens.md) | frontend | 1h30 |
| 14 | [Ship: deploy both apps, docs and deliverables](feature-14-ship-docs.md) | both | 2h |

Features 01–08 finish the API and seed Neon. Features 09–13 build the SPA
against the local backend (`VITE_API_URL=http://localhost:4000`). Feature
14 deploys both apps to Vercel together and writes the README.

If time runs short, keep the rules and tests, and drop polish: animations,
the mobile filter sheet, extra empty-state art.
