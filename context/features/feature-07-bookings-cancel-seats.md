# Feature 07: My bookings, cancel and add seats

**Status:** Done (2026-12-13)
**Depends on:** 06

## Goal

Users see their bookings and can cancel them under the kata's rules.
Admins can add seats. Events with live bookings can't be deleted.

## Scope

**In:**
- `GET /api/bookings/me`, `POST /api/bookings/:id/cancel` and `POST
  /api/events/:id/add-seats`.
- The delete guard on `DELETE /api/events/:id`.

**Out:**
- An admin view of everyone's bookings.

## Files

- `src/modules/bookings/booking.rules.ts`: add `assertCanCancel(booking,
  event, userId, now)` and `canCancel(booking, event, now)`, which returns
  a boolean for the list.
- `src/modules/bookings/bookings.repository.ts`: add `findByUser(userId)`
  (joined with its event, newest first) and `cancel(bookingId, userId,
  now)`, which runs in a transaction with locks.
- `src/modules/events/events.repository.ts`: add `addSeats(id, seats)`
  (`seats_available = seats_available + n`) and `hasConfirmedBookings(id)`.
- `src/modules/events/events.service.ts`: `deleteEvent` checks for
  confirmed bookings first, then deletes the event and any cancelled
  bookings in one transaction.
- `src/shared/errors.ts`: add `BookingAlreadyCancelledError` and
  `EventHasBookingsError`.
- Tests: `test/api/my-bookings.api.test.ts`,
  `test/api/cancel.api.test.ts` and `test/api/add-seats.api.test.ts`. Add
  the delete-guard tests to `events-admin.api.test.ts`.

## Test list

**Rules (unit)**
1. The owner can cancel a confirmed booking before the event.
2. Another user gets `ForbiddenError`.
3. An already cancelled booking gives `BookingAlreadyCancelledError`.
4. A started event gives `EventStartedError`.
5. `canCancel` is true only when the booking is confirmed and the event
   hasn't started.

**My bookings**
6. It returns only the caller's bookings, newest first.
7. Each booking includes `event: { id, code, name, venue, startsAt }` and
   `canCancel`.
8. A user with no bookings gets `{ bookings: [] }`.

**Cancel**
9. The owner gets `200 { booking }` with `status: 'cancelled'` and
   `cancelledAt` set, and the event's seats go back up by `tickets`.
10. Cancelling again returns `409 BOOKING_ALREADY_CANCELLED`, and the
    seats don't change a second time.
11. Another user gets `403`, and nothing changes.
12. After the event has started, the result is `409 EVENT_STARTED`, and
    nothing changes.
13. An unknown booking returns `404`. No token returns `401`.

**Add seats**
14. An admin sends `{ seats: 50 }` and gets `200 { event }`, with the
    seats 50 higher.
15. `seats` of `0`, `-5`, `2.5` or over `10000` returns `400`.
16. A `user` gets `403`. An unknown event returns `404`.

**Delete guard**
17. Deleting an event with a confirmed booking returns `409
    EVENT_HAS_BOOKINGS`, and the event is still there.
18. Deleting an event that has only cancelled bookings returns `204`, and
    the event and those bookings are gone.

## Notes

- Use `403` rather than `404` for someone else's booking. The kata says
  "only the user who made it". `403` states that clearly, and booking IDs
  are random UUIDs, so this reveals nothing useful.
- `canCancel` comes from the server, so the frontend never re-implements
  the rule (invariant 6).
- `addSeats` is a single `UPDATE … RETURNING`, which is atomic on its own.

## Acceptance criteria

- [x] Every test in the test list passes, and each was written before its
      code.
- [x] Cancelling returns the seats exactly once.
- [x] Every booking rule in the kata is covered by a test, and the backend
      API is complete.

## As built

- **Passed on first run** (the commit has only a `test:` step):
  - 8 (empty list) and the extra `401` on `/bookings/me`.
  - 11 and 12 (`403`, `EVENT_STARTED`): `assertCanCancel` was already
    called from test 10.
  - 13's `401` and non-uuid `400`: the cancel route had `requireAuth` and
    `idParamSchema` from the start, after feature 06 set the pattern.
  - 16 (`403`, `404`): the route was `adminOnly` from the start, and the
    `Event | undefined` return forced handling a missing row.
  - The rest went red first.
- **Order of work in the cancel repository.** Each step came with the test
  that asked for it: status and seats (9), the rule check (10), unknown
  booking (13), row locks (race test).
- **Extra tests:**
  - **Two cancels of one booking at once.** Without locks this failed 4
    runs out of 4: both got `200`, and the seats came back twice. With the
    booking and event rows locked (`FOR UPDATE`), it passed 6 runs out of
    6. This is the test behind "returns the seats exactly once".
  - **A booking racing an event delete** (`events.service.test.ts`). If a
    booking lands between `hasConfirmedBookings` and the delete, `ON DELETE
    RESTRICT` stops the delete and the transaction rolls back. The service
    maps the foreign-key error (`isForeignKeyViolation`, in
    `db/errors.ts`) to `409 EVENT_HAS_BOOKINGS`, the way feature 04 maps
    a racing code to `EVENT_CODE_TAKEN`.
  - `startsAt` exactly at `now` counts as started for cancelling; the
    unknown, non-uuid and no-token cases for cancel; the `401` for
    `/bookings/me`. Status and seats are checked as unchanged after every
    failed cancel.
- **Rules:** `assertCanCancel` checks, in order: owner (`403`), still
  confirmed (`409`), event not started (`409`). The owner check comes
  first, so another user learns nothing about the booking's state. A
  shared `hasStarted(event, now)` serves booking, cancelling and
  `canCancel`.
- **Unknown booking:** `cancel` in the repository returns `undefined` (as
  `EventsRepository.update` does), and the service throws `NotFoundError`.
  The repository never throws HTTP errors.
- **Shapes:**
  - `GET /bookings/me` returns each booking row plus `event: { id, code,
    name, venue, startsAt }` and `canCancel`. The types are
    `BookingWithEvent` (repository) and `MyBooking` (service).
  - Cancel returns the updated booking row.
  - Add seats returns the full event.
- **Add seats:** `seats` is a whole number from 1 to 10000. It is one
  `UPDATE … RETURNING`, admin only. It doesn't touch `updatedAt`, as
  booking and cancelling don't either.
- **Delete:** the cancelled bookings and the event go in one transaction.
  Confirmed bookings are never deleted.
- **Lock order:** every path takes booking rows before the event row (book
  takes only the event), so they can't deadlock each other.
- `code-standards.md` named the cancel method `cancelBooking`. It is
  `cancel`, as this spec says, and the standard now matches.
