# Feature 06: Book tickets

**Status:** Not started
**Depends on:** 05

## Goal

A logged-in user books tickets for an upcoming event. Seats go down by
exactly that number. A booking that breaks a rule changes nothing.

## Scope

**In:**
- `POST /api/events/:id/book`.
- The booking rules, the booking repository and the transaction.

**Out:**
- Listing and cancelling bookings (07).

## Files

- `src/modules/bookings/booking.rules.ts`: `assertCanBook(event, tickets,
  now)`. It is pure and throws `EventStartedError` or
  `NotEnoughSeatsError`.
- `src/modules/bookings/booking.rules.test.ts`.
- `src/modules/bookings/bookings.schemas.ts`: `bookTicketsSchema =
  z.object({ tickets: z.number().int().min(1) })`. It is strict: no
  coercion, so `"2"` is rejected.
- `src/modules/bookings/bookings.repository.ts`: `bookSeats({ eventId,
  userId, tickets, now })` runs inside `db.transaction`. It locks the event
  with `.for('update')`, calls `assertCanBook`, updates seats and inserts
  the booking.
- `src/modules/bookings/bookings.service.ts`: `book(userId, eventId,
  tickets)`.
- `src/modules/bookings/bookings.routes.ts`. The book route is mounted on
  the events router path, as `/api/events/:id/book`.
- `src/shared/errors.ts`: add `NotEnoughSeatsError` and
  `EventStartedError`.
- `test/api/book.api.test.ts`.

## Test list

**Rules (unit, no DB)**
1. Booking fewer tickets than the seats available is allowed.
2. Booking exactly the seats available is allowed (the last seats).
3. One more than the seats available throws `NotEnoughSeatsError`, and
   its message gives the number left.
4. An event whose `startsAt` is at or before `now` throws
   `EventStartedError`.

**API**
5. `{ tickets: 2 }` returns `201 { booking }`:
   - `tickets: 2`
   - `totalPrice = ticketPrice × 2`
   - `status: 'confirmed'`
   - `bookedAt` equal to the clock
   - the user and event IDs
6. After booking, the event's `seatsAvailable` is exactly 2 lower.
7. `tickets` of `0`, `-1`, `1.5` or `"2"`, or a missing `tickets`, returns
   `400`, and the seats are unchanged.
8. More tickets than the seats available returns `409 NOT_ENOUGH_SEATS`,
   and the seats are unchanged.
9. A started event returns `409 EVENT_STARTED`, and the seats are
   unchanged.
10. An unknown event returns `404`. No token returns `401`.
11. **Race:** two requests at once for the last seat. Exactly one gets
    `201`, the other gets `409`, and the seats end at `0`.
12. Admins can book too, because they are users as well.

## Notes

- Message for test 3: "Only 3 seats left. Choose 3 or fewer."
- Check the rules *inside* the transaction, after the lock. Checking
  before the lock leaves a gap for races (test 11).
- The repository returns the new booking. The service shapes the
  response.
- Test 11 uses `Promise.all` with two Supertest calls. It needs the real
  Neon Pool, which is why we use `neon-serverless`.

## Acceptance criteria

- [ ] Every test in the test list passes, and each was written before its
      code.
- [ ] Seats never go negative, and a failed booking never changes them.
- [ ] `totalPrice` is calculated on the server.
