# Feature 06: Book tickets

**Status:** Done (2026-12-13)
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

- [x] Every test in the test list passes, and each was written before its
      code.
- [x] Seats never go negative, and a failed booking never changes them.
- [x] `totalPrice` is calculated on the server.

## As built

- **Passed on first run** (the commit has only a `test:` step):
  - 2 (exact seats): the rule was still empty then.
  - 7 (bad `tickets`): the schema from test 5 was already the spec's
    shape.
  - 9 (started event): the rule was already called in the transaction.
  - 10's `401`: the route had `requireAuth` from the start, after feature
    05 set the pattern.
  - 12 (admins book): nothing restricts booking by role.
  - The rest went red first.
- **The race (test 11) went red only some of the time** without the lock:
  1 run in 3, with `[201, 500]`, where the second decrement hit the
  `seats_available >= 0` CHECK. Two Supertest calls often run one after
  the other instead of overlapping. With `.for('update')` the result is
  the same for any interleaving, and it passed 6 runs out of 6.
- **Order of work in the repository.** Each step came with the test that
  asked for it: insert (5), seat decrement (6), `assertCanBook` (8), the
  row lock (11). Before test 8 was green, booking too many seats gave a
  `500` from the CHECK constraint, with nothing changed, so the safety net
  works.
- **Rules:**
  - `assertCanBook(event | undefined, tickets, now)` is an `asserts event
    is Event` function. It checks, in order: the event exists
    (`NotFoundError`), it hasn't started (`EventStartedError`), and there
    are enough seats (`NotEnoughSeatsError`). This matches the three checks
    in `architecture.md`. A started event gets `EVENT_STARTED`, whatever
    the seats.
  - `bookingTotal(event, tickets)` holds the price rule (a refactor out of
    the repository, with a unit test).
  - The seats message reads "Only 1 seat left…" for one seat, and "This
    event is sold out." at 0 (open question 13).
- **Extra tests:** the seats message for 1 and 0 seats; `startsAt` exactly
  at `now` counts as started; a non-uuid event ID returns `400`; and
  `signedInUser` fails closed (`401`) if a route forgot `requireAuth`.
- **HTTP:**
  - The bookings router is mounted at `/api`, so feature 07 can add
    `/bookings/...` to it.
  - `idParamSchema` moved from the events module to `src/http/id-param.ts`,
    since bookings uses it too.
  - `signedInUser(req)` in `require-auth.ts` reads the caller without a
    non-null assertion.
- **Response:** `{ booking }` is the row as stored: `id, userId, eventId,
  tickets, totalPrice, status, bookedAt, cancelledAt`. The service passes
  it through, since there is nothing to hide or reshape.
- `bookTicketsSchema` has no coercion. It does not reject unknown keys.
- **Not handled:** a total over the `integer` limit gives a `500` (open
  question 14).
