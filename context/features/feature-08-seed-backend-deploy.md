# Feature 08: Seed and backend deploy

**Status:** Not started
**Depends on:** 07

## Goal

The API runs live on Vercel against Neon, with demo accounts and good
sample events.

## Scope

**In:**
- The seed script, the Vercel project for `backend/`, and CORS for the
  frontend URL.

**Out:**
- The frontend deploy (14).

## Files

- `backend/scripts/seed.ts`. Running it twice is safe (it upserts by email
  and code). It creates:
  - The admin from `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`.
  - The demo user `user@admitone.dev` with `SEED_USER_PASSWORD`.
  - About 12 events across all 4 categories and the next 60 days, in
    Indian cities. Include one sold-out event, one with fewer than 10
    seats left, and one starting within 2 hours.
- New script: `db:seed`.
- `backend/vercel.json`, only if the Express preset needs it. Check
  Vercel's current Express docs first.
- `backend/.env.example`: add `DATABASE_URL`, `SEED_ADMIN_EMAIL`,
  `SEED_ADMIN_PASSWORD` and `SEED_USER_PASSWORD`.

## Steps

1. Read Vercel's current docs on deploying Express, to confirm the entry
   (`src/index.ts` default export) and the build settings.
2. Create the Vercel project with root directory `backend/`.
3. Set the env vars in Vercel: `DATABASE_URL_POOLED`, `JWT_SECRET`,
   `JWT_EXPIRES_IN` and `CORS_ORIGIN`.
4. Deploy. Check `GET /api/health` on the live URL.
5. Run `npm run db:seed` locally against Neon.
6. Smoke test on the live URL: register, log in, list events, book, cancel.
   Use curl or the REST client file `backend/requests.http`.

## Test list

1. The seed's event builder (a pure function) makes events in the future,
   with codes that are unique and uppercase.
2. Running the seed twice doesn't create duplicates. This is a manual
   check, noted in the tracker.

## Notes

- Seeded events use dates relative to "now", so the demo never goes stale.
- Put the live API URL in `progress-tracker.md` and, later, in the README.
- If Vercel's Express support needs a different entry, record it under "As
  built" here and in `architecture.md`.

## Acceptance criteria

- [ ] `GET <live>/api/health` returns `200`.
- [ ] Register, login, book and cancel all work on the live URL.
- [ ] The admin account can create an event on the live URL.
- [ ] No secret is in the repo. Vercel holds them.
