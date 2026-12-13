# Feature 09: Frontend foundation

**Status:** Done (2026-12-13)
**Depends on:** 01 (it can start once the API contract is fixed, but it
talks to the live API from 08)

## Goal

The SPA has the design tokens, fonts, base components, an API client, auth
state and protected routes. Every page after this only composes these
pieces.

## Scope

**In:**
- Tokens and fonts, `components/ui/*`, `AppShell` and `NavBar`, `api/`,
  `auth/`, the router, formatting helpers and `vercel.json`.

**Out:**
- Real pages: features 10–13. Use placeholders for now.

## Files

- `src/styles/globals.css`: `@import "tailwindcss"`, an `@theme` block
  with every token from `ui-context.md`, the font faces, and the base
  `body` styles.
- Fonts: install `@fontsource-variable/instrument-sans`,
  `@fontsource/big-shoulders-display` and
  `@fontsource-variable/jetbrains-mono`. Check the package names on npm.
- `src/lib/cn.ts`, `src/lib/money.ts` (`formatPrice(paise)`,
  `rupeesToPaise(text)`) and `src/lib/dates.ts` (`formatEventDate(iso)`).
- `src/lib/motion.ts`: the shared `spring`, `fade` and `stagger`
  values, plus the `fadeUp` variants, from `ui-context.md` → Motion.
- `src/lib/event-status.ts`: `getEventStatus(event, now)` returns
  `'available' | 'few-left' | 'sold-out' | 'started'`.
- `src/api/client.ts`: `apiFetch(path, options)`:
  - It adds the base URL (`VITE_API_URL`), JSON headers and the Bearer
    token.
  - It parses `{ error }` into an `ApiError` (`status`, `code`, `message`,
    `details`).
  - On `401` it calls `onUnauthorized`.
- `src/api/types.ts`: `User`, `Event`, `Booking` and `Category`, matching
  the API.
- `src/auth/AuthProvider.tsx`: `{ user, token, login(session),
  logout() }`, kept in `localStorage` under `admitone.session`.
- `src/auth/RequireAuth.tsx` and `RequireAdmin.tsx`: route guards.
- `src/App.tsx`: `MotionConfig reducedMotion="user"`,
  `QueryClientProvider`, `AuthProvider`, `Toaster` and the routes:
  - `/login`, `/register` (public)
  - `/` and `/bookings` (auth)
  - `/admin/events` (admin)
  - `*` (not found)
- `src/components/ui/`: `Button`, `Input`, `Select`, `Dialog`, `Badge`,
  `CategoryChip`, `Stamp`, `Skeleton`, `EmptyState`, `ErrorPanel`.
- `src/components/layout/AppShell.tsx` and `NavBar.tsx`.
- `frontend/vercel.json`: rewrite `/(.*)` to `/index.html`.
- `frontend/.env.example`: `VITE_API_URL=`.

## Test list

1. `formatPrice(149900)` returns `₹1,499`, and `formatPrice(149950)`
   returns `₹1,499.50`.
2. `rupeesToPaise('1499.5')` returns `149950`. `rupeesToPaise('abc')`
   returns `null`.
3. `getEventStatus` returns:
   - `sold-out` at 0 seats
   - `few-left` at 1–10 seats
   - `started` when `startsAt ≤ now`, which wins over the others
   - `available` otherwise
4. `apiFetch` sends `Authorization: Bearer <token>` when logged in.
5. `apiFetch` throws an `ApiError` with the server's `code` and `message`
   on a 4xx response.
6. A `401` response calls `onUnauthorized`.
7. `RequireAdmin` sends a `user` to `/`, and renders its children for an
   `admin`.
8. `NavBar` shows **Admin** only for admins.

## Notes

- Mock `fetch` with `vi.stubGlobal('fetch', …)` in the client tests. Don't
  add MSW, because one mock style is enough.
- Keep `Dialog` as a thin wrapper over `radix-ui` Dialog, with our styles.
  For exit animations:
  - Put radix `Portal`, `Overlay` and `Content` in `forceMount`.
  - Wrap them in `AnimatePresence`, keyed on `open`.
  - Use `asChild` with `motion.div`.
  - Check the current Motion docs for the exact radix pattern.
- In jsdom tests, Motion runs without real animation. Assert on what is
  rendered, never on animation state.
- The ticket-card notch mask goes in `globals.css` as a utility class
  (`.ticket-notch`), so `EventCard` stays readable.

## Acceptance criteria

- [x] Every test in the test list passes.
- [x] The app runs at `localhost:5173`, shows the nav with the wordmark,
      and the routes guard correctly.
- [x] No hex values in components: every color comes from a token.
- [x] `npm run build` passes.

## As built

- **React Router 7**, pinned (`^7.18`). npm's latest is 8, but
  `architecture.md` names 7.
- **Token source.** `apiFetch` reads the token from `localStorage`
  (`auth/session-storage.ts`) on every call, instead of being handed it by
  React. That way no request can run before `AuthProvider` has wired the
  client. `setUnauthorizedHandler` sets what a `401` does.
- **`onUnauthorized` only fires when a token was sent.** Without a token, a
  `401` is a wrong password on the login form (`INVALID_CREDENTIALS`), and
  logging out would be wrong.
- `logout()` also clears the TanStack Query cache, so the next person to
  log in sees none of the last person's data.
- **Dialog** follows the Motion radix pattern: `AnimatePresence` wraps
  `{open && <Portal forceMount key="dialog">}`, with `forceMount` + `asChild`
  + `motion.div` on Overlay and Content. It is a bottom sheet below `md:`
  (slides up) and a centered panel from `md:` up (scales from 0.96).
- **Extra small files:** `api/query-client.ts` (no retry on 4xx),
  `components/ui/Field.tsx` + `field-styles.ts` (label and error shared by
  Input and Select), `components/ui/Toaster.tsx` (sonner, bottom-center on
  mobile, top-right on desktop), `lib/categories.ts` (labels),
  `lib/use-media-query.ts`, `test/render.tsx` (`renderWithProviders`,
  `makeSession`). Constants live in `.ts` files, so the react-refresh lint
  rule stays quiet.
- Category colors are tokens too: `text-concert`, `bg-concert-soft` and so
  on (see `ui-context.md`).
- `.ticket-notch` reads `--ticket-stub` (default `10rem`): how far the
  perforation sits from the bottom (mobile) or the right (`md:` and up).
  A mask also clips `box-shadow`, so `EventCard` should put the shadow on a
  wrapper (or use `drop-shadow`).
- Fontsource packages map `./*` to `./*.css`, so the import is
  `@fontsource/big-shoulders-display/700`, without `.css`.
- Placeholder pages fill `/login`, `/register`, `/`, `/bookings` and
  `/admin/events` until features 10–13 replace them.
- **Not checked in a real browser** (no browser was available in the
  session): the dev server serves every route, and the guards are covered by
  tests. Look at it at 375px and 1280px wide before moving on.
- 35 frontend tests pass.
