# Architecture Context

## Stack

| Layer | Technology | Role |
| ----- | ---------- | ---- |
| Backend | Node 22 + TypeScript 6.0 + Express 5 | REST API under `/api` |
| Database | Neon Postgres + Drizzle ORM | Users, events, bookings |
| DB driver | `@neondatabase/serverless` Pool (`drizzle-orm/neon-serverless`) | Supports transactions, which booking and cancelling need |
| Validation | zod | Checks every request body, query and param |
| Auth | `bcryptjs` + `jose` (JWT, HS256) | Register, login, Bearer tokens |
| Backend tests | Vitest + Supertest | Unit tests for rules, API tests on Neon |
| Frontend | Vite 8 + React 19 + TypeScript 6.0 | Single-page app |
| Routing | React Router 7 | Client-side pages |
| Server state | TanStack Query | Fetching, caching, refetch after mutations |
| Styling | Tailwind CSS 4 + CSS variables | Design tokens from `ui-context.md` |
| UI pieces | radix-ui, lucide-react, sonner, clsx + tailwind-merge | Dialogs, icons, toasts, class merging |
| Animation | Motion (`motion/react`) | Layout, enter and exit animations, and dialog transitions. It respects reduced motion |
| Frontend tests | Vitest + React Testing Library + jsdom | Component behavior |
| Hosting | Vercel, as two projects | `backend/` as the API, `frontend/` as a static SPA |

The two apps are separate npm packages, with no workspaces. Each has its own
`package.json`, so each Vercel project builds alone.

## Repo Layout

```
p4/
  backend/
  frontend/
  context/            # these specs
  prompts/            # raw AI chat history (deliverable)
  docs/screenshots/   # README images
  README.md
```

## System Boundaries

### Backend (`backend/src/`)

```
create-app.ts          # createApp(): middleware, routes, error handler
index.ts               # default-exports the app (Vercel entry)
server.ts              # app.listen() for local dev only. Its first import,
                       # config/load-local-env.ts, loads .env.local before db/client.ts reads it
config/env.ts          # reads and validates env with zod
config/load-env-file.ts # loads the first env file found (local dev and tests)
db/client.ts           # Neon Pool + Drizzle instance; closeDb() for scripts
db/schema.ts           # tables, enums, inferred types
db/errors.ts           # isUniqueViolation / isForeignKeyViolation(error, constraint) for Drizzle query errors
shared/errors.ts       # AppError and one subclass per business rule
shared/clock.ts        # Clock type: () => Date, so tests can set "now"
http/                  # requireAuth (+ signedInUser), requireAdmin, validate, notFound,
                       # errorHandler, idParamSchema (id-param.ts: a uuid :id, shared by modules)
                       # types.ts types req.user (augments express-serve-static-core)
                       # and the validated request types (BodyRequest, QueryRequest, IdRequest,
                       # IdBodyRequest)
modules/
  auth/      auth.routes.ts  auth.service.ts  auth.schemas.ts  users.repository.ts
             auth.types.ts  token.service.ts  password.ts
  events/    events.routes.ts  events.service.ts  events.schemas.ts  events.repository.ts
  bookings/  bookings.routes.ts  bookings.service.ts  bookings.schemas.ts
             bookings.repository.ts  booking.rules.ts
seed/
  seed-events.ts         # buildSeedEvents(now): the demo events, pure
  seed.ts                # parseSeedEnv, seed(db, env, now): upserts by email and code
```

Outside `src/`: `scripts/seed.ts` (`npm run db:seed`) loads env, runs the
seed and closes the pool. `requests.http` holds manual API calls.

The bookings router is mounted at `/api`, because its routes live under both
`/api/events/:id/book` and `/api/bookings/...`. It is mounted after the
events router, whose routes don't match `POST /:id/book`.

Each layer has one job:

- **routes**: HTTP only. They validate input, call one service method, and
  send the result. They contain no business rules.
- **schemas**: zod shapes for the request body, query and params.
- **service**: business rules. It throws `AppError` subclasses. It knows
  nothing about Express.
- **repository**: the only place that talks to Drizzle. It returns plain
  objects, never password hashes, except to the auth service.
- **rules**: pure functions with no I/O, such as `assertCanBook(event,
  tickets, now)`. They are the easiest place to test first.

Services get their repositories and clock passed in through the
constructor, which `createApp()` wires up. Tests build the app the same
way and pass a fixed clock.

### Frontend (`frontend/src/`)

```
main.tsx, App.tsx      # providers + router (AppRoutes is exported for tests)
api/                   # client.ts (fetch + token + error parsing), types.ts, query-client.ts,
                       # query-keys.ts, auth.ts, events.ts, bookings.ts, admin.ts
auth/                  # AuthProvider (also `sessionExpired`, set by the 401 handler), useAuth,
                       # RequireAuth, RequireAdmin,
                       # session-storage.ts (the `admitone.session` localStorage key)
features/
  auth/                # LoginPage, RegisterPage, AuthLayout (two columns; sends a logged-in
                       # user on), FormAlert, validation.ts (mirrors the server's rules)
  events/              # EventsPage, EventCard, EventFilters, BookDialog
  bookings/            # MyBookingsPage, BookingRow
  admin/               # AdminEventsPage, EventForm, AddSeatsDialog, DeleteEventDialog,
                       # eventFormValues.ts (form <-> API), eventFormValidation.ts
components/ui/         # Button, Input, Select, Field, Dialog, Badge, CategoryChip, Stamp,
                       # Skeleton, EmptyState, ErrorPanel, Toaster
components/layout/     # AppShell, NavBar
lib/                   # cn(), money (formatPrice, rupeesToPaise, paiseToRupees), dates (formatEventDate),
                       # event-status, motion values, categories, useMediaQuery, useNow
styles/globals.css     # Tailwind + design tokens + fonts + .ticket-notch
test/                  # setup.ts, render.tsx (renderWithProviders, makeSession),
                       # factories.ts (makeEvent, makeMyBooking), api-mock.ts (stubFetch,
                       # jsonResponse, errorResponse, fetchCalls)
```

- `apiFetch` reads the token from the saved session on every call, so it never
  depends on React render order. It calls the unauthorized handler (set by
  `AuthProvider` to log out) only on a `401` to a request that carried a token.
  A `401` from login without a token is a wrong password, not an expired
  session.

- Only `api/` calls `fetch`. Pages use TanStack Query hooks built on `api/`.
- The frontend decides only what to show, such as greying out the Book
  button. The backend still enforces every rule.

## API

Every route except auth and `GET /api/health` needs a valid
`Authorization: Bearer <token>` header.

| Method | Path | Who | Notes |
| ------ | ---- | --- | ----- |
| POST | `/api/auth/register` | anyone | `{ name, email, password }` → `201 { user, token }` |
| POST | `/api/auth/login` | anyone | `{ email, password }` → `200 { user, token }` |
| POST | `/api/auth/demo` | anyone | `{ role: 'user' \| 'admin' }` → `200 { user, token }` (one-click reviewer demo sign-in; disabled when `DEMO_LOGIN_ENABLED=false`) |
| GET | `/api/events` | user | Upcoming events, soonest first |
| GET | `/api/events/search` | user | Query: `name, venue, category, from, to, minPrice, maxPrice`. All optional, combined with AND. `name` and `venue` match part of the text, ignoring case, with `%`, `_` and `\` taken literally. Ranges include both ends. Upcoming events only |
| POST | `/api/events` | admin | Create an event → `201 { event }` |
| PUT | `/api/events/:id` | admin | Update details. Seats can't be changed here; use add-seats |
| DELETE | `/api/events/:id` | admin | `204`, removing any cancelled bookings with it. Returns `409` if the event has confirmed bookings |
| POST | `/api/events/:id/book` | user | `{ tickets }` → `201 { booking }` |
| POST | `/api/events/:id/add-seats` | admin | `{ seats }` (whole, 1–10000) → `200 { event }` |
| GET | `/api/bookings/me` | user | The caller's bookings, newest first. Each has `event: { id, code, name, venue, startsAt }` and `canCancel` |
| POST | `/api/bookings/:id/cancel` | owner | `200 { booking }` |

### Response shapes

- Success: a named object, e.g. `{ event }`, `{ events }`, `{ booking }`,
  `{ bookings }`.
- Error: `{ error: { code, message, details? } }`. `code` is a stable
  constant such as `EVENT_CODE_TAKEN`. `message` is a sentence the user can
  read. `details` lists field errors when validation fails.

### Status codes

| Status | When |
| ------ | ---- |
| 400 `VALIDATION_FAILED` | Body, query or params fail the zod schema, e.g. `tickets: 0`, `1.5` or `"two"` |
| 401 `UNAUTHENTICATED` | No token, a bad token or an expired token. Also wrong email or password (`INVALID_CREDENTIALS`) |
| 403 `FORBIDDEN` | A user calls an admin route, or someone cancels another person's booking |
| 404 `NOT_FOUND` | No event or booking with that ID |
| 409 | `EMAIL_TAKEN`, `EVENT_CODE_TAKEN`, `NOT_ENOUGH_SEATS`, `EVENT_STARTED`, `BOOKING_ALREADY_CANCELLED`, `EVENT_HAS_BOOKINGS` |

## Storage Model

Neon Postgres is the only store. The schema lives in `db/schema.ts`, and
migrations are generated by drizzle-kit into `backend/drizzle/`.

**users**
- `id` uuid pk, `name`, `email` (unique, stored lowercase), `password_hash`
- `role` enum `user | admin`, default `user`
- `created_at`

**events**
- `id` uuid pk, `code` (unique, stored uppercase), `name`, `venue`
- `category` enum `concert | conference | sports | theatre`
- `starts_at` timestamptz
- `ticket_price` integer in **paise**, at least 0
- `seats_available` integer, `CHECK (seats_available >= 0)`
- `created_at`, `updated_at`
- Index on `starts_at`.

**bookings**
- `id` uuid pk
- `user_id` → users, `event_id` → events. The event link uses `ON DELETE
  RESTRICT`.
- `tickets` integer, `CHECK (tickets >= 1)`
- `total_price` integer in paise. It is copied at booking time and never
  recalculated.
- `status` enum `confirmed | cancelled`
- `booked_at`, `cancelled_at` (nullable)
- Indexes on `user_id` and `event_id`.

**Money.** All prices are whole paise (₹1 = 100). The API sends and
receives paise as integers, and the frontend formats and parses rupees.
Floats are never used for money.

**Env (backend):**
- `DATABASE_URL` (direct, for migrations)
- `DATABASE_URL_POOLED` (runtime)
- `JWT_SECRET` (at least 32 characters), `JWT_EXPIRES_IN` (default `1d`)
- `CORS_ORIGIN` (optional; local dev doesn't need it)
- `PORT` (default 4000, local dev server only)
- `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_USER_PASSWORD`
- `DEMO_LOGIN_ENABLED` (default `true`; set `false` to disable `/api/auth/demo`)
- An empty value counts as not set, so defaults still apply.
- Locally, values come from the first file found. Tests try `.env.test`,
  `.env.local`, then `.env`. The dev server and drizzle-kit try
  `.env.local`, then `.env`. Shell variables always win. On Vercel they
  come from the project settings.

**Env (frontend):** `VITE_API_URL` only.

**Tests and Neon.** Tests use the same Neon database. To keep it safe:

- Every test makes its own rows with unique values (random email suffix,
  random event code).
- Each test deletes only the rows it made.
- Tests never truncate tables, and never assert on totals across the whole
  table.
- Test files run one after another (`fileParallelism: false`).

## Booking and Cancelling (the critical paths)

**Book** runs in one transaction:
1. `SELECT … FROM events WHERE id = $1 FOR UPDATE` locks the event row.
2. `assertCanBook(event, tickets, now)` checks three things: the event
   exists, it hasn't started, and `tickets <= seats_available`.
3. `UPDATE events SET seats_available = seats_available - tickets`.
4. `INSERT` the booking with `total_price = ticket_price * tickets` and
   status `confirmed`.

**Cancel** runs in one transaction:
1. Lock the booking row, then its event row. An unknown booking is a
   `404`.
2. `assertCanCancel(booking, event, userId, now)` checks that the caller
   owns the booking, the booking is still `confirmed`, and the event hasn't
   started.
3. Set the status to `cancelled` and `cancelled_at` to now.
4. `UPDATE events SET seats_available = seats_available + tickets`.

The row lock means two people booking the last seat can't both succeed,
and two cancels of one booking give the seats back only once. The `CHECK`
constraint is a last safety net.

**Delete** checks for confirmed bookings (`409 EVENT_HAS_BOOKINGS`), then,
in one transaction, deletes the event's cancelled bookings and the event.
If a booking arrives between the check and the delete, `ON DELETE RESTRICT`
stops the delete, the transaction rolls back, and the service still
returns `409`.

**Lock order.** Every path takes booking rows before the event row (book
takes only the event), so the paths can't deadlock each other.

## Auth and Access Model

- Register hashes the password with bcrypt (cost 10) and always gives the
  role `user`.
- Login checks the hash and signs a JWT with `{ sub: userId, role }`. It
  expires after `JWT_EXPIRES_IN`: a number plus `s`, `m`, `h` or `d`, such
  as `1d` or `30 d`.
- `token.service.ts` is the only file that knows about JWTs. It sets `iat`
  and `exp`, and checks expiry, against the injected clock. jose would read
  a string lifetime against the real clock.
- Register inserts with `ON CONFLICT (email) DO NOTHING`. If nothing comes
  back, the email is taken (`409`). The unique index decides, so two
  registrations racing can't both succeed.
- A wrong email and a wrong password give the same error, so the response
  never shows which emails are registered.
- `requireAuth` verifies the token and puts `{ id, role }` on
  `req.user`. `requireAdmin` runs after it and checks
  `role === 'admin'`.
- **Logging.** `errorHandler` logs unknown errors and never the request.
  For a failed Drizzle query it logs only the SQL text and the driver's
  message, code, table, column and constraint. It never logs `params` or
  Postgres's `detail`, because either can hold a password hash.
- Ownership of a booking is checked in the service, using the
  `user_id` stored on the booking.
- Admins are created only by `npm run db:seed`, from `SEED_ADMIN_*`.
- The frontend keeps the token in `localStorage` and sends it on every API
  call. On a `401` it logs out and goes to `/login`.

## Deployment

- **Backend on Vercel:**
  - Root directory: `backend/`.
  - `src/index.ts` default-exports the Express app, which uses Vercel's
    Express support. Check the current Vercel docs in feature 08.
  - Migrations run from a developer machine with `npm run db:migrate`,
    never during the build.
- **Frontend on Vercel:**
  - Root directory: `frontend/`. The build is `vite build`.
  - `vercel.json` rewrites every path to `/index.html`.
- **CORS:** the backend allows only `CORS_ORIGIN`, plus `localhost:5173` in
  dev.

## Invariants

1. `seats_available` is never negative, and it changes only inside the
   same transaction as the booking row that caused the change.
2. `total_price` is calculated on the server from the event's price at
   booking time. It is never taken from the client.
3. No request can set or change a user's role.
4. Password hashes never leave the auth module and never appear in a
   response or a log.
5. Every route except register, login and health needs a valid token.
   Admin routes also need `requireAdmin`.
6. Business rules live in services and `*.rules.ts`. They are never only in
   route handlers or the frontend.
7. "Now" always comes from the injected clock. Rules never call
   `new Date()` directly.
8. The schema changes only through a new migration. Applied migrations are
   never edited.
9. Secrets live only in env vars. The frontend bundle contains only
   `VITE_API_URL`.
10. Tests never delete rows they did not create.
