# Feature 10: Auth screens

**Status:** Done (2026-12-13), apart from the browser check below
**Depends on:** 09

## Goal

People can register and log in from the browser, and land on the events
page.

## Scope

**In:**
- `LoginPage`, `RegisterPage`, the auth API hooks, and logout in the nav.

**Out:**
- Password reset and "remember me".

## Files

- `src/api/auth.ts`: `register(input)` and `login(input)`.
- `src/features/auth/LoginPage.tsx`, `RegisterPage.tsx` and
  `AuthLayout.tsx` (the two-column layout from `ui-context.md`).
- `src/features/auth/validation.ts`: `validateLogin` and
  `validateRegister`. They mirror the server rules (email format, password
  at least 8 characters, name required).
- Tests next to each page.

## Test list

1. Submitting empty fields shows the field errors and doesn't call the API.
2. A password under 8 characters shows "Use at least 8 characters".
3. A good login calls `login`, stores the session and goes to `/`.
4. A server `401` shows "Email or password is incorrect." above the form.
5. A server `409 EMAIL_TAKEN` on register shows the message under the
   email field.
6. A logged-in user who visits `/login` is sent to `/`.

## Notes

- After a `401` redirect, show "Your session expired. Log in again." once.
- The submit button shows "Logging in…" and is disabled while the request
  runs.
- Use `autoComplete` attributes (`email`, `current-password`,
  `new-password`).

## Acceptance criteria

- [x] Every test in the test list passes.
- [ ] Register, then log out, then log in works against the live API.
- [ ] It looks right at 375px and 1280px wide.

## As built

- **Built in parallel** with features 11 and 12 in another session. The
  file split was agreed first. This feature owns `api/auth.ts`,
  `features/auth/*`, the `sessionExpired` flag in `auth/`, and the
  `/login` and `/register` routes. The other session owns everything else.
- **Tests:** all 6 from the list, plus:
  - the validators (`validation.test.ts`) and the API calls
    (`api/auth.test.ts`);
  - "Logging in…" and "Creating account…" on a disabled button;
  - the server's field `details` (`VALIDATION_FAILED`) shown under their
    fields;
  - the session-expired notice;
  - an `App.test.tsx` case checking that `/login` and `/register` render
    real forms (the placeholders had the same headings).
- **Validation:** `validateRegister` mirrors the server: name required,
  email format, password at least 8 characters. `validateLogin` checks only
  that the email is present and well formed, and that a password is
  given, because the server's login has no length rule. A wrong password
  is a `401`. The email check is light. When the server rejects an email
  the client let through (`a@b.c`), its `details` message shows under the
  email field.
- **Where errors show:**
  - Field checks appear under their fields.
  - `EMAIL_TAKEN` and the server's field `details` appear under their
    fields.
  - Anything else, such as the login `401`, appears in an alert above the
    form.
- **Redirects:** `AuthLayout` is the one place that sends a logged-in user
  on. That covers test 6, and the redirect after a successful login or
  register. It goes back to the page `RequireAuth` remembered, or to `/`.
- **"Your session expired. Log in again."** `AuthProvider`'s `401`
  handler logs out and sets `sessionExpired`. The login page captures the
  flag when it mounts and then clears it, so it shows once. A wrong-password
  `401` never sets it, because `apiFetch` calls the handler only when a
  token was sent. Logging in clears it too.
- **Logout in the nav** came with feature 09's `NavBar`.
- `features/placeholder/PublicPlaceholderPage.tsx` was deleted. Only these
  two routes used it.
- **The live API check was done with curl, not a browser.** The backend
  ran locally, and each response the pages read had the expected shape:
  - register `201 { user, token }`, and `409 EMAIL_TAKEN`;
  - login `200`, and `401 INVALID_CREDENTIALS` "Email or password is
    incorrect.";
  - `400 VALIDATION_FAILED` with an email detail;
  - a rejected token gives `401 UNAUTHENTICATED`.
  The throwaway account was deleted afterwards.
- **Found on the way:** `npm run dev` in the backend could not start. ES
  imports run before `server.ts`'s own code, so `db/client.ts` read the
  env before `.env.local` was loaded. Fixed with a first import,
  `config/load-local-env.ts` (commit "fix: load the env file before the
  dev server imports the app").
- **Still to do by hand:**
  - click through register → log out → log in in a browser;
  - check the layout at 375px and 1280px.
  The two unticked criteria below wait on these.
