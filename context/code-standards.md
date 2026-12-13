# Code Standards

## General

- Write short, plain code. A new reader should understand a function
  without scrolling.
- One job per module and per function. If a name needs "and", split it.
- Names say what something is or does: `seatsAvailable`, `assertCanBook`,
  `findUpcomingEvents`. No `data`, `info`, `handle2` or `tmp`.
- Fix root causes. Don't stack workarounds.
- Comments explain **why**, not what. Public service methods get a
  one-line JSDoc that states the rule they enforce.
- No dead code, no commented-out code, and no `console.log` in committed
  code.
- Prefer a clear `if` over clever one-liners.

## TypeScript

- `strict: true` in both apps. Don't use `any`. Use `unknown` plus zod
  when the shape isn't known.
- Validate external input with zod at the boundary: request body, query,
  params and env. Inside the app, trust the types.
- Take types from their source; don't copy them by hand:
  - DB row types come from Drizzle (`typeof events.$inferSelect`).
  - Request types come from zod (`z.infer<typeof bookTicketsSchema>`).
- Use string unions for fixed sets (`'user' | 'admin'`). Use a `never`
  check when switching over them.
- Use named exports. The only default export is the Vercel entry
  (`src/index.ts`).

## Backend (Express)

- Every route handler follows the same 3 steps:
  1. Validate input with the `validate(schema)` middleware.
  2. Call **one** service method.
  3. Send the result with the right status.
- Auth comes from middleware (`requireAuth`, `requireAdmin`), never from
  checks inside handlers.
- Services throw `AppError` subclasses: `NotEnoughSeatsError`,
  `EventStartedError` and so on. Each one has a `status`, a `code` and a
  `message`. One `errorHandler` turns them into the error response from
  `architecture.md`. Unknown errors become a 500 with a generic message,
  and are logged on the server, without the request body, query params or
  Postgres row details.
- Middleware that rejects a request either throws an `AppError` or passes
  one to `next()`. It never writes the error response itself.
- Services never import Express. Repositories never throw HTTP errors.
- Repositories return plain typed objects, not Drizzle query builders.
- Seat changes always go through the repository's transaction methods
  (`bookSeats` and `cancel` in the bookings repository, `addSeats` in the
  events repository). Never update
  `seats_available` anywhere else.
- Normalise at the boundary: trim strings, lowercase emails, uppercase
  event codes.

## Frontend (React)

- Use function components and hooks.
- **Pages** are in `features/*/…Page.tsx`. They fetch data with hooks and
  lay out components.
- **Components** take props and render. They don't call `fetch` or know
  about URLs.
- All API calls go through `src/api/`, wrapped in TanStack Query hooks
  (`useEvents`, `useBookTickets`). After a mutation, invalidate the queries
  it changes.
- Forms:
  - Use controlled inputs, and check them on the client before submitting.
  - Still show the server's error `message` when it comes back.
- Every button and form field has a label or `aria-label`. Dialogs use
  radix, which handles focus and Escape.
- Show success and server errors with `sonner` toasts. Field errors appear
  under the field.
- Every list has a loading state (skeleton), an empty state and an error
  state.

## Styling

- Use only Tailwind utilities that are built on the tokens in
  `ui-context.md`. Don't hardcode hex values in components.
- Follow the radius, spacing and type scale in `ui-context.md`.
- Merge classes with `cn()` (clsx + tailwind-merge).
- Design for mobile first, then add `sm:`, `md:` and `lg:` for wider
  screens.

## Testing and TDD

- **Red, green, refactor, for every rule:**
  1. Write one failing test.
  2. Make it pass with the simplest code.
  3. Clean up.
  4. Commit each step if it's meaningful.
- **Test names** describe behavior in plain English:
  `it('rejects booking when tickets exceed seats available')`.
- **Shape of a test:**
  - Arrange, act, assert, with a blank line between each.
  - One behavior per test.
- **Backend, three levels:**
  - `*.rules.test.ts`: pure functions, no DB, very fast.
  - `*.service.test.ts`: only where a service has logic beyond the rules.
  - `*.api.test.ts`: Supertest against `createApp()` on Neon, covering
    status codes, response shapes and seat counts.
- **Test helpers** live in `backend/test/helpers/`:
  - `createTestApp(overrides)` builds the app with bcrypt cost 4 and
    `testTokens`.
  - `createTestUser()` and `createTestAdmin()` return `{ user, token }`.
    The token works against `createTestApp()`.
  - `createTestTokens(clock)` makes a token service with the test secret.
    Pass a fixed clock to sign tokens in the past.
  - `createTestEvent(overrides)` makes an event.
  - `fixedClock(iso)` returns a clock frozen at that time.
  - `insertUser`, `insertEvent` and `insertBooking` write rows straight to
    the DB.
  - Helpers record the IDs they create, and `cleanup()` deletes only those
    rows.
- **Time:** tests pass a fixed clock. Tests never `sleep` or depend on the
  real time.
- **Frontend tests** cover behavior, not markup:
  - The Book button is disabled when sold out or started.
  - Cancel only shows on bookings that can be cancelled.
  - Form validation messages show up.
  - The admin link is hidden for users.
- **Coverage:** aim for 90% or more on backend `services/`, `rules/` and
  `http/`. The README shows the coverage report.

## Git

- Use conventional commits, with the type matching the TDD step:
  - `test: reject booking when tickets exceed seats` (red)
  - `feat: check ticket count against seats available` (green)
  - `refactor: move seat check into booking rules` (refactor)
  - Plus `chore:`, `docs:`, `style:` and `fix:` for other work.
- Keep the subject in the imperative, at most 72 characters. The body says
  why, when that isn't obvious.
- Make small commits, about one rule or one component each.
- The AI co-author trailer goes **only** on commits the user names. See
  `ai-workflow-rules.md`.
- Never commit `.env` files. Commit `.env.example` with every key and no
  values.

## File Organization

- Files use kebab-case, with a role suffix: `bookings.service.ts`,
  `booking.rules.ts`, `bookings.api.test.ts`.
- React component files use PascalCase: `EventCard.tsx`.
- Co-located `src/**/*.test.ts` files are excluded from the build
  (`tsconfig.json`), so they never reach `dist/`.
- A test sits next to the file it tests, except API tests, which go in
  `backend/test/api/`, middleware tests in `backend/test/http/`, and DB
  constraint tests in `backend/test/db/`.
- `backend/src/modules/<name>/`: everything for one resource (routes,
  schemas, service, repository, rules).
- `backend/src/http/`: middleware shared by all modules.
- `backend/src/shared/`: errors, clock and other small shared pieces.
- `frontend/src/features/<name>/`: pages and the components only that
  feature uses.
- `frontend/src/components/ui/`: generic building blocks used everywhere.
