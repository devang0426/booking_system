# Admit One

An event ticket booking system built test-first (TDD) for the Incubyte TDD kata. Users can sign up, browse and filter upcoming events, book tickets with transaction-safe seat updates, and cancel bookings before an event starts. Admins can create, edit, and delete events, and add seats.

## Screenshots

<table>
  <tr>
    <td align="center"><b>Login</b><br><img src="assets/01-login.png" alt="Login page with reviewer quick sign-in" width="420"></td>
    <td align="center"><b>Upcoming Events</b><br><img src="assets/02-events.png" alt="Upcoming events list with filters" width="420"></td>
  </tr>
  <tr>
    <td align="center"><b>Book Tickets</b><br><img src="assets/03-book-dialog.png" alt="Booking dialog" width="420"></td>
    <td align="center"><b>My Bookings</b><br><img src="assets/04-my-bookings.png" alt="My bookings page" width="420"></td>
  </tr>
  <tr>
    <td align="center"><b>Admin: Events</b><br><img src="assets/05-admin-events.png" alt="Admin events table" width="420"></td>
    <td align="center"><b>Admin: Event Form</b><br><img src="assets/06-admin-event-form.png" alt="Admin create/edit event form" width="420"></td>
  </tr>
  <tr>
    <td align="center" colspan="2"><b>Mobile View</b><br><img src="assets/07-events-mobile.png" alt="Events page on mobile" width="260"></td>
  </tr>
</table>

## Live Links

- **Frontend (Web App):** https://booking-system-glzw.vercel.app
  - On `/login`, use the **Reviewer quick sign-in** buttons (**Demo Admin** or **Demo User**) for one-click access without entering a password.
  - **Demo Admin** signs in and opens `/admin/events` directly.
  - **Demo User** signs in and opens `/` (Upcoming Events).
- **Backend API:** https://booking-system-six-sage.vercel.app
- **Health Check:** https://booking-system-six-sage.vercel.app/api/health
- **Repository:** https://github.com/devang0426/booking_system

---

## Features & Business Rules

### Authentication & Roles

- **Register (`POST /api/auth/register`):** Accepts `name`, `email` (trimmed and lowercased), and `password` (minimum 8 characters, hashed with `bcryptjs` cost 10). Always assigns role `user`. Duplicate emails are rejected with `409 EMAIL_TAKEN` via `ON CONFLICT (email) DO NOTHING`.
- **Login (`POST /api/auth/login`):** Returns a signed HS256 JWT (`jose`) and public user object (password hashes never leave the auth module or appear in logs/responses). Wrong email and wrong password return identical `401 INVALID_CREDENTIALS` responses.
- **One-Click Demo Sign-In (`POST /api/auth/demo`):** Reviewer convenience endpoint accepting `{ role: 'admin' | 'user' }` for the seeded demo accounts (enabled by default; disable anytime with `DEMO_LOGIN_ENABLED=false`).
- **Role Enforcement:** Admins are created only by the seed script (`npm run db:seed`). Non-admins receive `403 FORBIDDEN` on every admin endpoint.

### Events & Search

- Each event stores a unique uppercase `code` (3–20 alphanumeric/dash characters), `name`, `venue`, `category` (`concert | conference | sports | theatre`), `startsAt` timestamp, `ticketPrice` (integer **paise**, `₹1 = 100`), and `seatsAvailable`.
- Duplicate event codes are rejected on both create and update (`409 EVENT_CODE_TAKEN`).
- Past start times are rejected on create and update (`400 VALIDATION_FAILED`).
- `GET /api/events` and `GET /api/events/search` return only upcoming events (`startsAt > now`), soonest first.
- Search filters (`name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice`) combine with `AND`. `name` and `venue` escape `%`, `_`, and `\` so wildcards match literally.

### Bookings, Cancellations & Seat Consistency

- **Atomic Booking (`POST /api/events/:id/book`):** Runs inside a single Postgres transaction that locks the event row (`SELECT ... FOR UPDATE`), validates the event has not started and `1 <= tickets <= seatsAvailable`, decrements `seats_available`, and inserts the booking with server-calculated `total_price = ticket_price * tickets`. Concurrent requests for the last seat result in one `201` and one `409 NOT_ENOUGH_SEATS`.
- **Atomic Cancellation (`POST /api/bookings/:id/cancel`):** Runs in a transaction locking the booking row then the event row (consistent lock order prevents deadlocks). Enforces ownership (`403 FORBIDDEN` for other users), prevents double-cancellation (`409 BOOKING_ALREADY_CANCELLED`), rejects started events (`409 EVENT_STARTED`), marks the booking `cancelled`, and restores seats.
- **Seat Adjustments (`POST /api/events/:id/add-seats`):** Admin-only atomic `UPDATE` adding `1–10,000` seats. `PUT /api/events/:id` cannot modify seats directly.
- **Safe Event Deletion (`DELETE /api/events/:id`):** Refuses events with confirmed bookings (`409 EVENT_HAS_BOOKINGS`, backed by `ON DELETE RESTRICT`); deletes cancelled bookings along with the event inside one transaction.

### Frontend ("Ticket Stub, On Paper")

- Responsive single-page app built with warm paper surfaces, ink typography, coral primary actions, ticket-stub cards with CSS-masked perforation notches, and rotated status stamps (`SOLD OUT`, `STARTED`, `CONFIRMED`, `CANCELLED`).
- URL-synced event search and filters (debounced text inputs, category chips, date and rupee price ranges, mobile filter sheet).
- Live booking stepper (`1` to `seatsAvailable`) with dynamic rupee total and **My Bookings** cancellation flow.
- **Admin Console (`/admin/events`):** Summary strip (upcoming count, total seats, low-stock count, sold-out count), instant search and category filters, desktop table / mobile card views, and dialogs for creating, editing, adding seats, and deleting events.

---

## Tech Stack & Why

| Layer                 | Technology                                                       | Why                                                                                                           |
| --------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **Backend**           | Node 22, TypeScript 6.0 (`strict`), Express 5                    | Explicit REST routing, strong boundary typing, zero-config Vercel Express support                             |
| **Database**          | Neon Postgres + Drizzle ORM (`@neondatabase/serverless` Pool)    | `neon-serverless` Pool supports real `SELECT ... FOR UPDATE` transactions required for race-safe seat updates |
| **Validation & Auth** | `zod`, `bcryptjs`, `jose` (HS256 JWT)                            | Boundary validation with structured field errors; explicit clock-injected JWT expiry                          |
| **Frontend**          | React 19, Vite 8, TypeScript 6.0, React Router 7                 | Fast SPA with typed routes and protected user/admin guards                                                    |
| **State & UI**        | TanStack Query, Tailwind CSS 4, Radix UI, Motion, Lucide, Sonner | Automatic cache invalidation after mutations, accessible dialogs/selects, reduced-motion-aware transitions    |
| **Testing**           | Vitest, Supertest, React Testing Library, jsdom                  | Pure rule tests, HTTP middleware checks, real Neon API concurrency tests, and behavioral UI tests             |
| **Hosting**           | Vercel (2 projects: `backend/` + `frontend/`)                    | Separate builds and independent env config from one repo                                                      |

---

## Architecture

```text
p4/
├── backend/
│   ├── drizzle/                  # Generated SQL migrations
│   ├── scripts/seed.ts           # CLI entry for npm run db:seed
│   ├── src/
│   │   ├── config/               # Zod-validated env parsing & env file loader
│   │   ├── db/                   # Neon Pool client, Drizzle schema & PG error helpers
│   │   ├── http/                 # Auth/admin middleware, zod validator, JSON error handler
│   │   ├── modules/
│   │   │   ├── auth/             # Register, login, demo sign-in, JWT tokens, users repo
│   │   │   ├── events/           # Upcoming list, filtered search, admin CRUD, add-seats
│   │   │   └── bookings/         # Pure booking/cancel rules, transactional repo & service
│   │   ├── seed/                 # Pure demo event builder + idempotent seed logic
│   │   ├── shared/               # AppError hierarchy & injectable Clock
│   │   ├── create-app.ts         # Express app factory (CORS, routes, error handling)
│   │   ├── index.ts              # Vercel Express entrypoint (default-exports app)
│   │   └── server.ts             # Local dev HTTP listener
│   ├── test/                     # API (Supertest against Neon), HTTP, and DB constraint tests
│   └── requests.http             # Manual REST Client smoke-test collection
├── frontend/
│   ├── src/
│   │   ├── api/                  # Fetch wrapper, error parser, TanStack Query keys & hooks
│   │   ├── auth/                 # AuthProvider, localStorage session, RequireAuth, RequireAdmin
│   │   ├── components/           # Layout (AppShell, NavBar) & paper UI primitives
│   │   ├── features/             # Auth, Events, My Bookings, Admin, and Not Found pages
│   │   ├── lib/                  # Price (paise <-> INR), dates, status, motion presets
│   │   └── styles/globals.css    # Tailwind @theme design tokens & .ticket-notch utility
│   └── vercel.json               # SPA history rewrite
└── context/                      # Product, architecture, UI, code standards & feature specs
```

**Request flow:** `Route` (validate input with Zod) → `Service` (enforce business rules with injected `Clock`, throw `AppError` subclasses) → `Repository` (Drizzle queries/transactions) → `errorHandler` (maps `AppError` to `{ error: { code, message, details? } }`).

---

## API Endpoints

Every endpoint except `/api/health` and `/api/auth/*` requires `Authorization: Bearer <token>`.

| Method   | Path                        | Access    | Description                                                                 |
| -------- | --------------------------- | --------- | --------------------------------------------------------------------------- |
| `GET`    | `/api/health`               | Public    | Health check (`{ status: 'ok' }`)                                           |
| `POST`   | `/api/auth/register`        | Public    | Create a `user` account (`201 { user, token }`)                             |
| `POST`   | `/api/auth/login`           | Public    | Sign in with email & password (`200 { user, token }`)                       |
| `POST`   | `/api/auth/demo`            | Public    | One-click demo sign-in (`{ role: 'admin' \| 'user' }`)                      |
| `GET`    | `/api/events`               | Signed-in | Upcoming events, soonest first                                              |
| `GET`    | `/api/events/search`        | Signed-in | Filter by `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| `POST`   | `/api/events`               | Admin     | Create an upcoming event (`201 { event }`)                                  |
| `PUT`    | `/api/events/:id`           | Admin     | Update event details (seats cannot be changed here)                         |
| `POST`   | `/api/events/:id/add-seats` | Admin     | Atomically add `1–10,000` seats (`200 { event }`)                           |
| `DELETE` | `/api/events/:id`           | Admin     | Delete event + cancelled bookings (`409` if confirmed bookings exist)       |
| `POST`   | `/api/events/:id/book`      | Signed-in | Book `tickets` (`201 { booking }`)                                          |
| `GET`    | `/api/bookings/me`          | Signed-in | Caller's bookings, newest first, with `canCancel` flag                      |
| `POST`   | `/api/bookings/:id/cancel`  | Owner     | Cancel booking and return seats (`200 { booking }`)                         |

---

## Local Setup

### Prerequisites

- Node.js `22.x`
- A Neon Postgres database (pooled and direct connection strings)

### 1. Backend

```powershell
cd backend
npm install
Copy-Item .env.example .env.local
```

Fill in `backend/.env.local`:

- `DATABASE_URL` — Neon direct URL (used by `drizzle-kit migrate`)
- `DATABASE_URL_POOLED` — Neon pooled URL (used at runtime)
- `JWT_SECRET` — random string, at least 32 characters
- `JWT_EXPIRES_IN` — e.g. `1d`
- `SEED_ADMIN_EMAIL` — e.g. `admin@admitone.dev` _(must differ from `user@admitone.dev`)_
- `SEED_ADMIN_PASSWORD` — 8+ characters
- `SEED_USER_PASSWORD` — 8+ characters
- `CORS_ORIGIN` — optional locally (`http://localhost:5173` is allowed outside production)

Run migrations, seed the database, and start the API (`http://localhost:4000`):

```powershell
npm run db:migrate
npm run db:seed
npm run dev
```

### 2. Frontend

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
```

Set `VITE_API_URL=http://localhost:4000` in `frontend/.env.local`, then start Vite (`http://localhost:5173`):

```powershell
npm run dev
```

---

## Running Tests & TDD Workflow

Both apps use Vitest and TypeScript strict checking. On Windows, run tests from an uppercase drive letter (`C:\...`, not `c:\...`).

```powershell
# Backend (unit, middleware, DB constraint & Neon API integration tests)
cd C:\Users\HP\Desktop\p4\backend
npm run lint
npm run build
npm test
npm run test:coverage

# Frontend (validation, API hooks, guards, events, bookings & admin UI tests)
cd C:\Users\HP\Desktop\p4\frontend
npm run lint
npm run build
npm test
```

Latest verified test counts:

- **Backend:** 18 test files, **160 tests passing**
- **Frontend:** 23 test files, **129 tests passing**

To inspect the TDD progression, check `git log --oneline`: commits follow `test:` (red) → `feat:` (green) → `refactor:` / `docs:` / `fix:`.

---

## My AI Usage

I used **Claude Code** and **Antigravity** together across the lifecycle of this project:

- **Claude Code:** Used to establish the spec-driven workspace in `context/` (product scope, system architecture, "ticket-stub on paper" design tokens, coding standards, and feature specs `01`–`14`) and to build the core backend (Drizzle schema, migrations, auth, events, bookings, concurrency tests, and seed script) and frontend pages following small red-green-refactor commits.
- **Antigravity:** Used to audit the codebase for missing deliverables and edge cases, implement the one-click **Demo Admin** and **Demo User** reviewer sign-in (`POST /api/auth/demo` and the login quick-access panel), polish the Admin dashboard (summary strip, search/category filters, stock badges, dialog/form state resets, and Vite chunk splitting), diagnose and fix the Vercel Express entrypoint and CORS deployment configuration, and verify the live deployed endpoints.
- **My Role:** I defined the product goals, set up and managed the Neon database and Vercel deployments/secrets, reviewed diffs and architectural decisions, updated environment configurations, verified local and live flows, and guided each iteration to keep the implementation clean and explainable.
