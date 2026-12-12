# Feature 03: Auth API

**Status:** Not started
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

- [ ] Every test in the test list passes, and each was written before its
      code.
- [ ] No response or log ever contains a password or a hash.
- [ ] The error shape matches `architecture.md` for every failure.
- [ ] The git log shows test → feat (→ refactor) commits for this feature.
