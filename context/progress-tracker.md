# Progress Tracker

Update this file after every meaningful implementation change.

## Current Phase

- Backend and seed done (02 to 08). Frontend code done (09 to 13); live
  checks pending.

## Current Goal

- Live browser click-through (375px, 768px, 1280px), then feature 14
  (Vercel deploy, README, screenshots, test report, `prompts/`).

## Completed

- 2026-12-12: all context files written:
  - `project-overview.md`, `architecture.md`, `code-standards.md`,
    `ui-context.md` (ticket-stub theme, "Admit One") and
    `ai-workflow-rules.md`
  - `features/README.md` and `feature-01` to `feature-14`
- 2026-12-13: feature 01, repo and tooling:
  - Root `.gitignore`, `.gitattributes`, `.editorconfig` and Prettier
    config. `README.md` rewritten as UTF-8.
  - Backend: Express 5, TypeScript 6.0 strict (NodeNext), ESLint, Vitest
    and Supertest. `GET /api/health` and a JSON 404 handler, tested first
    (`test:` then `feat:` commits).
  - Frontend: Vite 8, React 19, Tailwind 4, ESLint, Vitest and RTL. A
    placeholder page shows "Admit One".
  - Lint, test and build pass in both apps.
- 2026-12-13: feature 02, database schema and env:
  - `parseEnv` (zod) with defaults, and empty values treated as not set.
  - Drizzle schema for users, events and bookings, with checks, indexes
    and `ON DELETE RESTRICT` on the event link. Migration `0000` is
    applied to Neon.
  - Neon Pool client (`neon-serverless`) and a test factory that cleans up
    only its own rows.
  - 9 tests pass. No test rows are left in Neon after a run.
- 2026-12-13: feature 03, auth API:
  - `POST /api/auth/register` and `POST /api/auth/login` (bcrypt, jose
    HS256), with `requireAuth`, `requireAdmin` and the shared error
    plumbing (`AppError`, `validate`, `errorHandler`, `NotFoundError`).
  - Found and fixed a log leak: failed DB queries would have logged
    password hashes.
  - 29 tests pass, with 97% line coverage. 33 commits, test before feat
    for each rule.
- 2026-12-13: feature 04, event admin API:
  - `POST`, `PUT` and `DELETE /api/events`, admin only. Codes are trimmed,
    uppercased, 3–20 characters and unique on create and update,
    including when two requests race.
  - Past start times are rejected on create and update, using the injected
    clock. `PUT` can't change seats.
  - 55 tests pass, with 98% line coverage on the events module.
- 2026-12-13: feature 05, event list and search:
  - `GET /api/events` and `GET /api/events/search`, for signed-in users.
    Both return only events after the injected clock's "now", soonest
    first. Sold-out events stay listed.
  - Search filters (name, venue, category, date range, price range)
    combine with AND. `name` and `venue` escape `%`, `_` and `\`.
  - Found and fixed a double error: zod 4 refinements ran after a field
    had already failed. A `when` guard fixes it.
  - 87 tests pass, with 99% line coverage on the events module.
- 2026-12-13: feature 06, book tickets:
  - `POST /api/events/:id/book` for any signed-in user, admins included.
    One transaction locks the event row (`FOR UPDATE`), checks
    `assertCanBook`, lowers the seats and inserts the booking.
  - `totalPrice` comes from `bookingTotal(event, tickets)` on the server.
    `bookedAt` comes from the injected clock.
  - A failed booking (bad input, not enough seats, started, unknown event,
    no token) leaves the seats unchanged. Two racing requests for the last
    seat give exactly one `201` and one `409`.
  - 110 tests pass. The bookings module has 100% coverage.
- 2026-12-13: feature 07, my bookings, cancel and add seats:
  - `GET /api/bookings/me` gives the caller's bookings, newest first, each
    with an event summary and a server-computed `canCancel`.
  - `POST /api/bookings/:id/cancel` is owner only. One transaction locks
    the booking, then the event. It returns the seats exactly once, and two
    racing cancels give one `200` and one `409`.
  - `POST /api/events/:id/add-seats` is admin only, adding 1–10000 seats
    in one atomic `UPDATE`.
  - `DELETE /api/events/:id` refuses events with confirmed bookings
    (`409`, even when a booking races the delete), and removes cancelled
    bookings with the event.
  - 141 tests pass. The backend API is complete.
- 2026-12-13: feature 09, frontend foundation:
  - Design tokens (category colors included), self-hosted fonts, and the
    `.ticket-notch` mask utility in `globals.css`.
  - `formatPrice`, `rupeesToPaise`, `formatEventDate`, `getEventStatus`,
    and the shared Motion values.
  - `apiFetch` with the Bearer token, `ApiError` parsing and a `401`
    handler. `AuthProvider` keeps the session in `admitone.session`.
    `RequireAuth` and `RequireAdmin` guard the routes.
  - Base UI components, `NavBar` (Admin only for admins, mobile menu) and
    `AppShell`. Placeholder pages fill the routes until features 10–13.
  - 35 frontend tests pass. Lint and build pass. Not yet checked in a real
    browser.
- 2026-12-13: feature 10, auth screens (in parallel with 11 and 12):
  - `LoginPage` and `RegisterPage` on a shared two-column `AuthLayout`,
    with client checks that mirror the server, server errors under their
    fields or above the form, "Logging in…" states, and `autoComplete`.
  - "Your session expired. Log in again." shows once after a rejected
    token (`sessionExpired` in `AuthProvider`).
  - `/login` and `/register` route to the real pages.
  - Fixed the backend's `npm run dev`, which couldn't start: the env file
    was loaded after `db/client.ts` read it.
  - The API flow was checked with curl against the local backend. Still to
    do: a browser click-through, and a look at 375px and 1280px.
- 2026-12-13: feature 08, seed data:
  - `npm run db:seed` upserts the admin (`SEED_ADMIN_EMAIL`), the demo user
    `user@admitone.dev` and 13 events in Indian cities, dated from now.
    Users upsert on email, events on code; a re-run never changes seats.
  - Logic in `src/seed/` (10 tests); `scripts/seed.ts` is the thin entry.
    It refuses an admin email equal to the demo user's.
  - `backend/requests.http` covers every endpoint, passwords left as
    placeholders.
  - Checked: two runs gave 2 accounts and 13 events each time. Smoke test
    against the local API passed: the admin created an event, the user was
    refused it (403), booked 3 (10 → 7 seats) and cancelled (back to 10).
  - The checks ran with `SEED_ADMIN_EMAIL=admin@admitone.dev` set in the
    shell, because `.env.local` had `user@admitone.dev`. **To do (user):**
    set `SEED_ADMIN_EMAIL` in `backend/.env.local` to the admin address
    you want, e.g. `admin@admitone.dev`.

- 2026-12-13: Demo one-click reviewer login & polish:
  - Backend: added `POST /api/auth/demo` (`{ role: 'admin' | 'user' }`,
    controlled by `DEMO_LOGIN_ENABLED` defaulting to `true`), wired
    `CORS_ORIGIN` (+ `localhost:5173` outside production), renamed
    `src/app.ts` to `src/create-app.ts` for Vercel Express detection, and
    pinned `engines.node` to `22.x`.
  - Frontend: added one-click **Demo Admin** (lands on `/admin/events`)
    and **Demo User** (lands on `/`) buttons to `LoginPage`, added
    `/admin` → `/admin/events` redirect, added an `Admin` role badge in
    `NavBar`, added summary stats, search/category filter and stock badges
    to `AdminEventsPage`, reset stale errors when closing/editing dialogs
    and forms, and split Vite vendor chunks.
  - Verified: backend 18 files / 160 tests, lint and build pass; frontend
    23 files / 129 tests, lint and build pass; live API smoke test against
    local server + Neon passed (health, demo admin & user login, create,
    add-seats, book, cancel, delete). Browser visual check pending (Chrome
    remote debugging unavailable in this session).

## In Progress

- Feature 11, events dashboard and booking: code done, live checks pending
  (2026-12-13).
  - `EventsPage` reads its filters from the URL (dates as `YYYY-MM-DD`,
    prices in rupees). It searches when any filter is set and lists
    otherwise. The ticket grid animates with `layout` and `AnimatePresence`.
  - `EventFilters` debounces text by 300ms and checks prices and ranges.
    On mobile it opens as a sheet. `EventCard` has the SOLD OUT and STARTED
    stamps and "Only N left". `BookDialog` has a 1–seats stepper, a live
    total and server errors.
  - 27 tests in `features/events`, 80 in the frontend. `/` now shows
    `EventsPage`.
  - Waiting on: `frontend/.env.local` with `VITE_API_URL=http://localhost:4000`,
    and a look in a browser at 375, 768 and 1280px.
- Feature 12, My Bookings: code done, live check pending (2026-12-13).
  - `MyBookingsPage` lists the bookings as horizontal stubs, with CONFIRMED
    or CANCELLED stamps. **Cancel booking** shows only when the server's
    `canCancel` is true, and asks before it cancels. A server refusal shows
    in the dialog.
  - Cancelling refetches bookings and events. The CANCELLED stamp lands
    (scale and rotate) only when a row flips; rows loaded already cancelled
    don't animate.
  - Query keys moved to `api/query-keys.ts`. 9 tests in
    `features/bookings`, 92 in the frontend. `/bookings` now shows the
    page.
  - Waiting on the same seed and env file as feature 11.
- Feature 13, admin screens: code done, live check pending (2026-12-13).
  - `/admin/events` lists upcoming events in a table from `md:` up and as
    cards below, with Edit, Add seats and Delete on each, and a **New
    event** button. Every action opens a dialog.
  - `EventForm` creates and edits (no seats field on edit). It checks the
    fields in the browser, then maps the server's `details` and
    `EVENT_CODE_TAKEN` onto the same fields. Rupees become paise and the
    `datetime-local` value becomes ISO.
  - `AddSeatsDialog` takes a whole number from 1 to 10,000.
    `DeleteEventDialog` asks first and shows the server's reason on `409`.
  - 28 tests in `features/admin`, 123 in the frontend. The placeholder
    page component is gone; every route now shows a real page.
  - Waiting on the same seed and env file as features 11 and 12.

## Next Up

- Live checks of features 10 to 13: run both apps, log in as the seeded
  admin and user. Then feature 14 (deploy and docs).

## Open Questions

Each question has the default being used until the user decides
otherwise.

1. **Deleting an event with confirmed bookings.** Default: reject with
   `409 EVENT_HAS_BOOKINGS`, so no live booking is lost. If the event has
   only cancelled bookings, delete them along with the event, in one
   transaction.
2. **Changing seats in `PUT /api/events/:id`.** Default: not allowed. Seats
   change only through `add-seats`, booking and cancelling, which keeps the
   seat count consistent.
3. **More than one booking per event.** Default: allowed. Each booking is
   its own record.
4. **Admins and past events.** Default: everyone sees only upcoming events.
   There's no admin view of past events.
5. **Currency.** Default: INR, stored as whole paise.
6. **Event code format.** Default: 3–20 characters, letters, digits and
   `-`, stored uppercase, so `abc-1` and `ABC-1` clash.
7. **Removing seats.** Default: there's no endpoint to remove seats. The
   kata only asks for adding them.
8. **Tests and the live database.** Tests run on the same Neon database the
   app uses, and clean up only their own rows. A free Neon *branch* could
   isolate them later, if the user wants.
9. **Creating or updating an event with a past date.** Default: reject
   with `400` (a `startsAt` detail).
10. **`PUT` meaning.** Default: it replaces every editable field except
    seats. It is not a partial patch.
11. **Cancelling someone else's booking.** Default: `403`, not `404`. The
    kata says "only the user who made it".
12. **Pagination.** Default: none. The kata doesn't ask for it, and the
    data set is small. Add it later if needed.
13. **Seats-left message for 1 and 0 seats.** The spec gives only "Only 3
    seats left. Choose 3 or fewer." Default: "Only 1 seat left. Choose 1 or
    fewer." and, at 0, "This event is sold out."
14. **Very large booking totals.** `total_price` is a Postgres `integer`,
    so a total above 2,147,483,647 paise (about ₹2.15 crore) fails with a
    `500`. For example, a ₹50,000 ticket × 430. Default: no cap, since a
    demo won't reach it. A cap on tickets per booking, or a `bigint`
    column, would fix it.

## Architecture Decisions

- **Express + TypeScript, not Next.js.** The kata allows only
  Express/Nest/Django/FastAPI/Rails for the backend, and asks for a React
  SPA. lms is still the reference for the libraries (Neon, Drizzle, zod,
  Vitest, Tailwind 4, radix, lucide, sonner).
- **Own JWT auth, not Clerk.** The kata asks us to build register and
  login ourselves.
- **Neon only, no PGlite.** The user chose this on 2026-12-12. Tests stay
  safe by never touching rows they didn't make.
- **`neon-serverless` Pool, not `neon-http`.** Booking and cancelling need
  real transactions with `SELECT … FOR UPDATE`, and `neon-http` has none.
- **Deploy both apps together, at the end** (user's choice, 2026-12-13).
  Feature 08 is now seed data only. Features 09–13 run the frontend
  against the local backend. Feature 14 deploys the backend, then the
  frontend, then sets `CORS_ORIGIN`. This saves a second round of CORS
  and env changes.
- **React Router 7, not 8** (2026-12-13). npm's latest is 8, but this
  file and `architecture.md` name 7, and 7 is enough for a small SPA.
- **The API client reads the token from `localStorage` on each call.**
  This makes requests independent of React render order. A `401` logs out
  only when a token was sent, so a wrong password never looks like an
  expired session.
- **Money in integer paise.** This avoids float rounding in totals.
- **Motion for animation, not GSAP, and no smooth-scroll library**
  (2026-12-12, user asked for smooth UX). The app's motion is about UI
  state: grid layout changes, enter and exit, dialogs. Motion does these
  in React with little code (`layout`, `AnimatePresence`) and has
  reduced-motion support built in. GSAP is better at scroll-driven
  storytelling, which this app doesn't have. Smooth-scroll libraries
  replace normal scrolling, which hurts keyboard and trackpad users on a
  dashboard.
- **TypeScript 6.0 in both apps, not 7** (2026-12-13). typescript-eslint
  supports only TypeScript `<6.1`, and the spec asks for ESLint. The
  frontend drops the template's oxlint.
- **Both apps on Vercel**, as two projects from one repo with separate
  root folders.

## Session Notes

- Deadline: **2026-12-13, 22:00 IST**. Submit by 21:00.
- The repo already has `first commit` (2026-12-12 15:44). Its `README.md`
  is saved as UTF‑16; rewrite it as UTF‑8 in feature 01.
- Co-author trailer: only on commits the user names.
- The Neon project and GitHub repo exist. Backend secrets live in
  `backend/.env.local` (git-ignored).
- **Vitest "flake": solved (2026-12-13, feature 13).** Every file failed
  with "Vitest failed to find the current suite" (frontend) or "Cannot
  read properties of undefined (reading 'config')" (backend). **Cause:**
  the working directory's drive letter was lowercase (`c:\…` instead of
  `C:\…`). Windows paths ignore case but ES module URLs don't, so Vitest
  loaded itself twice. Reproduced every time: the same test spawned with
  `cwd` `C:\…` passed and with `c:\…` failed (frontend 4/4, backend 2/2).
  The IDE starts processes in `c:\…`, so shells that inherit it fail,
  which is why it looked random and "cleared on rerun". Changing the
  directory inside the config is too late. **Fix:** both
  `vitest.config.ts` files now stop at once with "Run the tests from
  C:\… (an uppercase drive letter)" (commits "fix: stop vitest early…"
  and "fix: stop backend vitest early…"). PowerShell `Set-Location` and
  `cmd /c cd /d` upper-case the drive; a process that inherits the IDE's
  `c:\…` does not. The Bash tool still sometimes hands Vitest `c:\…`
  even after `cd /c/…` (cause unknown); the guard makes that obvious, and
  a rerun works. The notes below are the earlier, wrong guesses, kept as
  history.
  - 2026-12-13 (feature 06): it failed about 6 full runs in a row, with
    and without coverage, then cleared with no change to the repo. It also
    says "Vitest failed to find the current suite". Ruled out: `dist/`
    (passes with and without it), a second vitest copy (`npm ls` shows
    one), and the code (a single file passed during the streak). Next
    suspect: the IDE's own Vitest runner running at the same time.
  - 2026-12-13 (feature 09): the frontend hit it too, right after 5 new
    files were written. The error points at `afterEach` in
    `src/test/setup.ts`. No other process had vitest or vite on its
    command line, so the IDE runner is ruled out. Moving the new files out
    and back one at a time made it pass, so no single file causes it. It
    looks timing-related (perhaps antivirus scanning fresh files).
  - 2026-12-13 (feature 11): a Vite dev server left running on 5173 (an
    orphan: stopping the background shell didn't stop its `node` child)
    shared `node_modules/.vite` with Vitest, and every test failed while
    it ran. `vitest.config.ts` now caches in `node_modules/.vitest`
    (commit "fix: give vitest its own cache…"). **That did not cure it:**
    the flake came back with the new config and no dev server running, so
    the cause is still unknown. Next suspect (unconfirmed): Vitest 5's
    `fsModuleCache` in `node_modules/.vitest-cache`. Rule for now: rerun
    once, and if it fails twice in a row, capture the full output.
  - 2026-12-13 (feature 10): it hit twice more with the new cache config
    and no dev server running. A single rerun cleared it both times. Two
    Vitest runs at once, sharing a fresh `fsModuleCache` folder, did not
    reproduce it (2 trials), so concurrent runs aren't proven as the cause
    either.
  - 2026-12-13 (feature 12): it hit 3 more times, each right after
    Prettier or the editor had written files: once alone, then twice in a
    row. The run captured to a file came back clean, so there is still no
    saved full output beyond the feature 09 one (it points at `afterEach`
    in `src/test/setup.ts`). No vite or vitest process was
    running. The next run passed each time. One thing seen at the time:
    `node_modules/.vite/lock` was dated 17:31 with no dev server running.
    Explained later by the drive-letter cause above.
- The first API request in a file can take over 5 s when Neon wakes from
  idle, which hits Vitest's default 5 s test timeout once. A rerun passes.
  Raise `testTimeout` if it keeps happening.
  - 2026-12-13 (feature 07): 5 tests timed out (5–12 s each) in one full
    run, while another session was installing frontend packages. They
    passed on rerun. The full suite now takes over 2 minutes.
  - 2026-12-13 (feature 08): 3 tests in `book.api.test.ts` timed out in a
    full run and passed alone (14/14).
- Feature 14: check that a module-level Neon Pool is fine on Vercel's Node
  runtime. The Neon README warns against it only on edge functions.
