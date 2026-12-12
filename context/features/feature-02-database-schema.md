# Feature 02: Database schema and env

**Status:** Done (2026-12-13)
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

- [x] `npm run db:migrate` creates the 3 tables on Neon.
- [x] Every test in the test list passes.
- [x] After `npm test`, no test rows are left in Neon.
- [x] `.env.example` lists every key. The real `.env` isn't committed.

## As built

- **Env file.** The real file is `backend/.env.local`, not `.env`.
  `src/config/load-env-file.ts` loads the first file that exists, using
  Node's own `process.loadEnvFile` (no `dotenv`). Tests try `.env.test`,
  `.env.local`, then `.env`. The dev server and `drizzle.config.ts` try
  `.env.local`, then `.env`. Only one file is loaded, so a partial
  `.env.test` can't fall back to the dev database key by key.
- **Extra env rule, tested first:** an empty value counts as not set.
  Copying `.env.example` leaves `PORT=` and `JWT_EXPIRES_IN=`, which would
  otherwise fail or skip their defaults.
- `CORS_ORIGIN` is optional, so local dev runs without it. Feature 08
  makes CORS use it.
- `db/client.ts` validates the whole env with `parseEnv`, so importing `db`
  needs `JWT_SECRET` too. One validation point beats a second schema.
- The Neon README confirms Node 22 needs no `ws` package. It also says
  Pools on *edge* functions must not outlive a request. The backend runs as
  a Node function, but check this in feature 08.
- **Test helpers:** `factory.ts` also has `insertBooking()`, which tests 5
  and 6 need, and `created` registers booking IDs too. Each helper
  registers the row only after the insert succeeds. Helpers lowercase
  emails and uppercase codes, including overrides.
- **DB tests** are in `test/db/schema.db.test.ts`. Each one checks the
  Postgres error code and the constraint name, so it can pass only for the
  rule it targets. `ON DELETE RESTRICT` raises `23001`
  (`restrict_violation`), not `23503`. The test was corrected to expect
  `23001` in the green commit.
- **TDD order:** the DB tests were committed first and failed because the
  schema didn't exist yet. The schema and migration `0000` followed in one
  green commit. Splitting each constraint into its own migration would
  have meant writing a schema without constraints, just to add them back.
- `bookings.user_id` uses the default `ON DELETE NO ACTION`. The
  architecture asks for RESTRICT only on the event link.
- `events.updated_at` has `defaultNow()` and no `$onUpdate`. The
  repository sets it from the injected clock (invariant 7).
- `.prettierignore` now skips `backend/drizzle` (generated). `server.ts`
  reads `PORT` through `parseEnv`.
- `npm audit` reports 4 moderate findings in drizzle-kit's bundled esbuild,
  a dev-only tool. The only fix is a breaking downgrade, so they stay.
