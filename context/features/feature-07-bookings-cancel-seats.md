# Feature 07: My bookings, cancel and add seats

**Status:** Not started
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

- [ ] Every test in the test list passes, and each was written before its
      code.
- [ ] Cancelling returns the seats exactly once.
- [ ] Every booking rule in the kata is covered by a test, and the backend
      API is complete.
