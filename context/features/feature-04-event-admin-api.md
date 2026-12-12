# Feature 04: Event admin API

**Status:** Not started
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

- [ ] Every test in the test list passes, and each was written before its
      code.
- [ ] Every route is behind `requireAuth` and `requireAdmin`.
- [ ] Codes are unique on both create and update, with a clear error.
