# Feature 02: Database schema and env

**Status:** Not started
**Depends on:** 01

## Goal

The backend connects to Neon, the three tables exist with their
constraints, and tests have helpers to create and clean up their own rows.

## Scope

**In:**
- Env validation, the Drizzle client, the schema, the first migration and
  the test helpers.

**Out:**
- Any route that uses the tables (features 03 onwards).
- The seed (feature 08).

## Files

- `backend/src/config/env.ts`:
  - A zod schema for `DATABASE_URL_POOLED`, `JWT_SECRET` (at least 32
    characters), `JWT_EXPIRES_IN` (default `1d`), `CORS_ORIGIN` and `PORT`
    (default 4000).
  - It throws a clear message naming the missing key.
- `backend/src/db/client.ts`: a `Pool` from `@neondatabase/serverless`
  plus `drizzle()` from `drizzle-orm/neon-serverless`. It exports `db` and
  the `Db` type.
- `backend/src/db/schema.ts`: `users`, `events` and `bookings`, the enums
  `role`, `category` and `booking_status`, the checks and indexes from
  `architecture.md`, and the inferred types (`User`, `Event`, `Booking`).
- `backend/drizzle.config.ts`: uses `DATABASE_URL` (direct).
- `backend/drizzle/0000_*.sql`: generated.
- New scripts: `db:generate`, `db:migrate`, `db:studio`.
- `backend/test/setup.ts`: loads `.env` (or `.env.test`, if present) for
  Vitest.
- `backend/test/helpers/factory.ts`:
  - `uniqueSuffix()`.
  - `insertEvent(overrides)` and `insertUser(overrides)`, which write
    straight to the DB.
  - A `created` registry, and `cleanup()`, which deletes only the
    registered IDs (bookings first, then events and users).

## Test list

1. `parseEnv` throws, naming `JWT_SECRET`, when it is missing.
2. `parseEnv` fills `JWT_EXPIRES_IN = '1d'` and `PORT = 4000` when they
   aren't set.
3. Inserting an event with `seats_available = -1` is rejected by the DB.
4. Inserting two events whose codes differ only in case is rejected
   (codes are stored uppercase by the helper and the repository).
5. Inserting a booking with `tickets = 0` is rejected by the DB.
6. Deleting an event that still has a booking is rejected (`ON DELETE
   RESTRICT`).

## Notes

- Node 22 has a global `WebSocket`, so `neonConfig.webSocketConstructor`
  isn't needed. Check this against the Neon serverless docs once.
- Use `uuid` primary keys with `defaultRandom()`. Use `timestamp(...,
  { withTimezone: true })`.
- The unique index on `code` is a plain unique. Uppercasing happens in
  code before insert, which is simpler to read than a functional index.
- Tests 3–6 prove the DB backs up the rules, which is invariant 1 in
  `architecture.md`.

## Acceptance criteria

- [ ] `npm run db:migrate` creates the 3 tables on Neon.
- [ ] Every test in the test list passes.
- [ ] After `npm test`, no test rows are left in Neon.
- [ ] `.env.example` lists every key. The real `.env` isn't committed.
