# Feature 04: Event admin API

**Status:** Done (2026-12-13)
**Depends on:** 03

## Goal

Admins can create, update and delete events. Event codes stay unique.

## Scope

**In:**
- `POST /api/events`, `PUT /api/events/:id` and `DELETE /api/events/:id`,
  all admin only.

**Out:**
- Listing and search (05).
- Seats changes (07).
- The delete guard for events that have bookings. It needs bookings, so it
  comes in 07.

## Files

- `src/modules/events/events.schemas.ts`:
  - `eventInputSchema` with `code, name, venue, category, startsAt (ISO
    datetime), ticketPrice (int ≥ 0, paise)`.
  - The create schema adds `seatsAvailable (int ≥ 0)`.
  - The update schema is `.strict()` and has no `seatsAvailable`.
  - `idParamSchema` (uuid).
- `src/modules/events/events.repository.ts`: `create`, `update`,
  `delete`, `findById` and `findByCode`.
- `src/modules/events/events.service.ts`: `createEvent`, `updateEvent`
  and `deleteEvent`.
- `src/modules/events/events.routes.ts`.
- `src/shared/errors.ts`: add `EventCodeTakenError`.
- `test/api/events-admin.api.test.ts`.

## Test list

**Create**
1. An admin with a valid body gets `201 { event }`, which has an `id` and
   every field.
2. The code is trimmed and uppercased (`" jazz-01 "` becomes `JAZZ-01`).
3. A code that already exists, in any case, returns `409
   EVENT_CODE_TAKEN`.
4. Each of these returns `400`, with a detail for the field:
   - a bad category
   - a negative or fractional price
   - negative seats
   - an invalid `startsAt`
   - a missing name
5. A `startsAt` in the past (by the injected clock) returns `400`, with a
   `startsAt` detail.
6. A `user` gets `403`, and no token gets `401`.

**Update**
7. An admin gets `200 { event }` with the new details.
8. Keeping the event's own code is fine.
9. Changing to another event's code returns `409 EVENT_CODE_TAKEN`.
10. A body that includes `seatsAvailable` returns `400`, with the message
    "Use add-seats to change seats."
11. Changing the price doesn't change the `totalPrice` of existing
    bookings. Insert a booking with the factory, update the price, then
    re-read the booking.
12. An unknown ID returns `404`, and a non-uuid ID returns `400`.
13. A `user` gets `403`.

**Delete**
14. An admin gets `204`, and `findById` then returns nothing.
15. An unknown ID returns `404`. A `user` gets `403`.

## Notes

- `PUT` replaces every editable field except seats. It doesn't patch.
- Check for a duplicate code in the service (`findByCode`) for a clear
  error. Also catch the unique-violation error (`23505`) from the DB, for
  the race where two requests arrive at once.
- The past-date check uses the clock, so it lives in the service, not in
  zod.

## Acceptance criteria

- [x] Every test in the test list passes, and each was written before its
      code.
- [x] Every route is behind `requireAuth` and `requireAdmin`.
- [x] Codes are unique on both create and update, with a clear error.

## As built

- **Passed on first run** (said so in their commit messages): 8 (keep own
  code), 11 (booking totals unchanged), 13 and 15's 403 (`PUT` and `DELETE`
  had `adminOnly` from the start, after test 6 set the pattern), and 12's
  404 (the `Event | undefined` type forced handling a missing row). The
  rest went red first.
- **Extra tests:**
  - Test 4 also rejects a code shorter than 3 characters. Codes must match
    `^[A-Z0-9-]{3,20}$` after trim and uppercase (open question 6).
  - Moving an event into the past on update returns `400` with a
    `startsAt` detail (open question 9).
  - `events.service.test.ts`: when `findByCode` sees no event but the
    insert hits the unique index (two requests racing), the service throws
    `EventCodeTakenError`.
- **Race handling.** `src/db/errors.ts` has `isUniqueViolation(error,
  constraint)`. The service wraps create and update in
  `withCodeTakenError`, so the repository never throws HTTP errors.
- **`seatsAvailable` on update** is a `z.never()` field with the message
  "Use add-seats to change seats.", on a `.strict()` schema. The detail
  names `seatsAvailable`, and any other unknown key is also rejected.
- **`startsAt`** must be an ISO datetime with `Z` or an offset. It is
  parsed to a `Date` in the schema. The future check is in the service and
  uses the injected clock.
- `updateEvent` sets `updatedAt` from the clock. Seats never change there.
- The routes spread `...adminOnly` (`requireAuth`, `requireAdmin`). Passing
  the array as a single argument breaks Express's handler type inference.
- Validated request types (`BodyRequest`, `IdRequest`, `IdBodyRequest`)
  now live in `src/http/types.ts`.
- `tsconfig.json` excludes `src/**/*.test.ts` from the build. A failed
  build before that fix emitted `test/helpers/clock.js`, which was
  committed by mistake and then removed.
- Deleting an event that has bookings fails with a `500` from `ON DELETE
  RESTRICT` until feature 07 adds the `409 EVENT_HAS_BOOKINGS` guard.
