# Feature 08: Seed data

**Status:** Done (2026-12-13)
**Depends on:** 07

## Goal

Neon has demo accounts and good sample events, so the frontend (09–13)
has real data to show while it runs against the local backend.

Deploying moved to feature 14 (user's choice, 2026-12-13). Both apps go
live together once the frontend is ready.

## Scope

**In:**
- The seed script and the `db:seed` npm script.

**Out:**
- Deploying either app (14).

## Files

- `backend/scripts/seed.ts`. Running it twice is safe (it upserts by email
  and code). It creates:
  - The admin from `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`.
  - The demo user `user@admitone.dev` with `SEED_USER_PASSWORD`.
  - About 12 events across all 4 categories and the next 60 days, in
    Indian cities. Include one sold-out event, one with fewer than 10
    seats left, and one starting within 2 hours.
- New script: `db:seed`. It loads env the same way as `server.ts`
  (`.env.local`, then `.env`).
- `backend/.env.example` already lists `SEED_ADMIN_EMAIL`,
  `SEED_ADMIN_PASSWORD` and `SEED_USER_PASSWORD`. The user puts the real
  values in `backend/.env.local`.
- `backend/requests.http`: a REST client file for trying the API by hand
  (health, register, login, list, search, book, cancel, admin actions).
  Its base URL is a variable, so feature 14 can reuse it on the live
  URL.

## Steps

1. Write the event builder test first, then the builder.
2. Write the seed script, and run `npm run db:seed` against Neon.
3. Run it a second time, and check nothing was duplicated.
4. Smoke test locally with `npm run dev` and `requests.http`: log in as
   the seeded admin and user, list events, book, cancel.

## Test list

1. The seed's event builder (a pure function) makes events in the future,
   with codes that are unique and uppercase.
2. Running the seed twice doesn't create duplicates. This is a manual
   check, noted in the tracker.

## Notes

- Seeded events use dates relative to "now", so the demo never goes stale.
  Re-run the seed before the demo, so the "starting soon" event is still
  in the future.
- Seeded codes are readable, e.g. `JAZZ-MUM-01`. Test codes are random,
  so the two never clash.

## Acceptance criteria

- [x] The event builder test passes.
- [x] `npm run db:seed` creates the admin, the demo user and about 12
      events. Running it twice creates no duplicates.
- [x] Locally, the seeded admin can create an event, and the seeded user
      can book and cancel.
- [x] No secret is in the repo. Seed passwords live only in
      `.env.local`.

## As built

- The seed logic lives in `src/seed/`, so `tsc` and the tests cover it.
  `scripts/seed.ts` only loads env, runs it, prints counts and closes the
  pool (`closeDb()`, new in `db/client.ts`).
  - `seed-events.ts`: `buildSeedEvents(now)`, 13 events. Times are set in
    India time (`at: '20:30'`), or in minutes from now for the
    starting-soon play.
  - `seed.ts`: `parseSeedEnv` (zod; errors name keys, never values) and
    `seed(db, env, now)`.
- Users upsert on email: name, password hash and role are refreshed.
  Events upsert on code: details and start time are refreshed, but never
  seats, so a re-run keeps the seats bookings already took.
- The seed refuses a `SEED_ADMIN_EMAIL` equal to `user@admitone.dev`. The
  first live run had that value, and the demo user's upsert overwrote the
  admin, leaving no admin.
- Checked 2026-12-13: two runs gave 2 accounts and 13 events each time.
  The smoke test (a script, against `npm run dev`) passed: the admin
  created an event, a user was refused it with 403, and the user booked 3
  (10 → 7 seats) and cancelled (back to 10). The script deleted its own
  event afterwards.
- `requests.http` takes the event ID from a search for the seeded jazz
  night, and the passwords are placeholders to fill in locally.
