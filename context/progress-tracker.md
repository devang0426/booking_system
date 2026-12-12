# Progress Tracker

Update this file after every meaningful implementation change.

## Current Phase

- Planning done. Implementation not started.

## Current Goal

- Feature 01: repo and tooling.

## Completed

- 2026-12-12: all context files written:
  - `project-overview.md`, `architecture.md`, `code-standards.md`,
    `ui-context.md` (ticket-stub theme, "Admit One") and
    `ai-workflow-rules.md`
  - `features/README.md` and `feature-01` to `feature-14`

## In Progress

- None yet.

## Next Up

- Feature 01: repo and tooling.

## Open Questions

Each question has the default being used until the user decides
otherwise.

1. **Deleting an event with confirmed bookings.** Default: reject with
   `409 EVENT_HAS_BOOKINGS`, so no live booking is lost. If the event has
   only cancelled bookings, delete them along with the event, in one
   transaction.
2. **Changing seats in `PUT /api/events/:id`.** Default: not allowed. Seats
   change only through `add-seats`, booking and cancelling, which keeps the
   seat count consistent.
3. **More than one booking per event.** Default: allowed. Each booking is
   its own record.
4. **Admins and past events.** Default: everyone sees only upcoming events.
   There's no admin view of past events.
5. **Currency.** Default: INR, stored as whole paise.
6. **Event code format.** Default: 3–20 characters, letters, digits and
   `-`, stored uppercase, so `abc-1` and `ABC-1` clash.
7. **Removing seats.** Default: there's no endpoint to remove seats. The
   kata only asks for adding them.
8. **Tests and the live database.** Tests run on the same Neon database the
   app uses, and clean up only their own rows. A free Neon *branch* could
   isolate them later, if the user wants.
9. **Creating or updating an event with a past date.** Default: reject
   with `400` (a `startsAt` detail).
10. **`PUT` meaning.** Default: it replaces every editable field except
    seats. It is not a partial patch.
11. **Cancelling someone else's booking.** Default: `403`, not `404`. The
    kata says "only the user who made it".
12. **Pagination.** Default: none. The kata doesn't ask for it, and the
    data set is small. Add it later if needed.

## Architecture Decisions

- **Express + TypeScript, not Next.js.** The kata allows only
  Express/Nest/Django/FastAPI/Rails for the backend, and asks for a React
  SPA. lms is still the reference for the libraries (Neon, Drizzle, zod,
  Vitest, Tailwind 4, radix, lucide, sonner).
- **Own JWT auth, not Clerk.** The kata asks us to build register and
  login ourselves.
- **Neon only, no PGlite.** The user chose this on 2026-12-12. Tests stay
  safe by never touching rows they didn't make.
- **`neon-serverless` Pool, not `neon-http`.** Booking and cancelling need
  real transactions with `SELECT … FOR UPDATE`, and `neon-http` has none.
- **Money in integer paise.** This avoids float rounding in totals.
- **Motion for animation, not GSAP, and no smooth-scroll library**
  (2026-12-12, user asked for smooth UX). The app's motion is about UI
  state: grid layout changes, enter and exit, dialogs. Motion does these
  in React with little code (`layout`, `AnimatePresence`) and has
  reduced-motion support built in. GSAP is better at scroll-driven
  storytelling, which this app doesn't have. Smooth-scroll libraries
  replace normal scrolling, which hurts keyboard and trackpad users on a
  dashboard.
- **Both apps on Vercel**, as two projects from one repo with separate
  root folders.

## Session Notes

- Deadline: **2026-12-13, 22:00 IST**. Submit by 21:00.
- The repo already has `first commit` (2026-12-12 15:44). Its `README.md`
  is saved as UTF‑16; rewrite it as UTF‑8 in feature 01.
- Co-author trailer: only on commits the user names.
- The user still needs to create the Neon project, put both URLs into
  `backend/.env`, and create the GitHub repo.
