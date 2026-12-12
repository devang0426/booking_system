# Feature 10: Auth screens

**Status:** Not started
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

- [ ] Every test in the test list passes.
- [ ] Register, then log out, then log in works against the live API.
- [ ] It looks right at 375px and 1280px wide.
