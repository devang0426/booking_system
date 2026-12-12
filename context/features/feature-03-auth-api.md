# Feature 03: Auth API

**Status:** Done (2026-12-13)
**Depends on:** 02

## Goal

People can register and log in and get a JWT. Protected routes reject
anyone without a valid token, and admin routes reject anyone who isn't an
admin.

## Scope

**In:**
- `POST /api/auth/register` and `POST /api/auth/login`.
- The `requireAuth` and `requireAdmin` middleware.
- The error plumbing (`AppError`, `errorHandler`, `validate`) that every
  later feature uses.

**Out:**
- Creating admins (the seed, feature 08), refresh tokens, logout on the
  server, password reset.

## Files

- `src/shared/errors.ts`:
  - `AppError` (`status`, `code`, `message`, `details?`).
  - Subclasses for this feature: `ValidationError`, `UnauthenticatedError`,
    `InvalidCredentialsError`, `ForbiddenError`, `NotFoundError`,
    `EmailTakenError`.
- `src/http/validate.ts`: `validate({ body?, query?, params? })` parses
  with zod, replaces `req.body` and the others with the parsed values, and
  throws `ValidationError` with field `details`.
- `src/http/error-handler.ts`: turns an `AppError` into `{ error: { code,
  message, details } }`. Anything else becomes a 500 `INTERNAL_ERROR`, and
  is logged.
- `src/http/require-auth.ts` and `src/http/require-admin.ts`.
- `src/modules/auth/token.service.ts`: `sign({ id, role })` and
  `verify(token)`, using `jose`. It is the only file that knows about JWT.
- `src/modules/auth/password.ts`: `hashPassword` and `verifyPassword`,
  using bcryptjs.
- `src/modules/auth/users.repository.ts`: `create` and `findByEmail`.
  `findByEmail` is the only method that returns the hash.
- `src/modules/auth/auth.service.ts`: `register(input)` and
  `login(input)`.
- `src/modules/auth/auth.schemas.ts` and `auth.routes.ts`.
- `test/api/auth.api.test.ts` and `test/http/require-admin.test.ts`.
- `test/helpers/auth.ts`: `createTestUser()` and `createTestAdmin()`
  return `{ user, token }`.

## Test list

**Register**
1. A valid `{ name, email, password }` returns `201 { user, token }`.
   `user` has `id, name, email, role: 'user'` and no `passwordHash`.
2. The email is trimmed and lowercased (`" A@B.com "` becomes `a@b.com`).
3. A body with `role: 'admin'` still creates a `user`.
4. An email that is already registered (in any case) returns `409
   EMAIL_TAKEN`.
5. A missing name, a bad email, or a password under 8 characters returns
   `400 VALIDATION_FAILED`, with a `details` entry per field.

**Login**
6. The right email and password return `200 { user, token }`.
7. A wrong password returns `401 INVALID_CREDENTIALS`.
8. An unknown email returns the same `401`, with the same message as 7.

**Middleware**
9. No `Authorization` header returns `401 UNAUTHENTICATED`.
10. A malformed or tampered token returns `401`.
11. An expired token returns `401`. Sign it with `exp` in the past.
12. `requireAdmin` returns `403 FORBIDDEN` for a `user`, and calls
    `next()` for an `admin`. This is a unit test with a fake req and res.

## Notes

- Error message for 7 and 8: "Email or password is incorrect."
- The token payload is `{ sub: id, role }`. `requireAuth` sets `req.user =
  { id, role }`. Type it with a small `declare module 'express'`
  augmentation in `src/http/types.ts`.
- Use bcrypt cost 10 in production. Tests can pass cost 4 through
  `createApp` deps, to keep them fast.
- `createApp(deps)` now wires `{ db, clock, tokens }`, and tests pass their
  own.
- Mount the routes at `/api/auth`.

## Acceptance criteria

- [x] Every test in the test list passes, and each was written before its
      code.
- [x] No response or log ever contains a password or a hash.
- [x] The error shape matches `architecture.md` for every failure.
- [x] The git log shows test → feat (→ refactor) commits for this feature.

## As built

- **Test order.** Tests ran in the order 1, 3, 5, 2, 4, 6, 7, 8, 9, 10,
  11, 12, so that each one failed against the code before it. Tests 3
  (role ignored) and 11 (expired token) passed on the first run, because
  earlier code already handled them. Their commit messages say so.
- **Tests for 9–11** are in `test/http/require-auth.test.ts`, not the auth
  API test. No route is protected until feature 04, so they mount
  `requireAuth` on a small Express app with the real `errorHandler`. One
  more test checks that a valid token sets `req.user = { id, role }`.
- **Extra tests**, beyond the list:
  - `validate` parses `params` and `query` (`test/http/validate.test.ts`).
    Express 5 makes `req.query` a getter, so parsed values are set with
    `Object.defineProperty`. `validate` collects errors from all parts
    into one `400`.
  - A body that isn't valid JSON returns `400 VALIDATION_FAILED`, not a
    500.
  - `errorHandler` never logs a password hash from a failed query
    (`test/http/error-handler.test.ts`). This was a real leak: Drizzle's
    query error puts the params in its message, and Postgres's `detail`
    holds the whole failing row.
- **Token lifetime.** `TokenService` converts `JWT_EXPIRES_IN` (number plus
  `s`/`m`/`h`/`d`, spaces allowed) to seconds, and sets `iat`/`exp` from
  the injected clock. jose would measure `'1d'` from the real clock.
  `verify` also checks the payload with zod and accepts only HS256.
- **Email taken** uses `INSERT … ON CONFLICT DO NOTHING`. The repository
  returns `undefined`, and the service throws `EmailTakenError`. No race
  between check and insert.
- **`req.user` typing** augments `express-serve-static-core`, not
  `express`. Route handlers' `req` is the core `Request`, so augmenting
  `express` alone wouldn't type it.
- **New files:** `auth.types.ts` (`Role`, `PublicUser`, `AuthUser`),
  `shared/clock.ts` (`Clock`, `systemClock`), and test helpers `app.ts`
  (`createTestApp`), `tokens.ts` (`testTokens`, `createTestTokens`) and
  `clock.ts` (`fixedClock`).
- `createApp` deps are `{ db, clock, tokens, passwordCost }`. The default
  password cost is 10, and tests use 4.
- `requireAdmin` passes `ForbiddenError` to `next()`, so the error handler
  writes the 403 like any other error.
- 404s now go through `NotFoundError` and the error handler.
- Login validates the email only as a non-empty, trimmed, lowercased
  string. A badly formed email gets the same `401` as an unknown one.
- Not done (optional hardening): login with an unknown email skips bcrypt,
  so it answers faster than a wrong password. Comparing against a dummy
  hash would hide even that.
