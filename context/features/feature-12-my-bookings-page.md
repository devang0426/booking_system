# Feature 12: My Bookings page

**Status:** Not started
**Depends on:** 11

## Goal

Users see every booking they've made, and can cancel the ones the server
says can still be cancelled.

## Scope

**In:**
- `MyBookingsPage`, `BookingRow`, and the cancel confirmation.

**Out:**
- Filtering or sorting bookings. Newest first, from the server, is enough.

## Files

- `src/api/bookings.ts`: `listMyBookings()`, `cancelBooking(id)`, and the
  hooks `useMyBookings()` and `useCancelBooking()`.
- `src/features/bookings/MyBookingsPage.tsx`.
- `src/features/bookings/BookingRow.tsx`: the horizontal stub. It shows
  the event name, date, venue, tickets and total, when it was booked, and a
  stamp (CONFIRMED or CANCELLED).
- `src/features/bookings/CancelBookingDialog.tsx`.

## Test list

1. A booking with `canCancel: true` shows a **Cancel** button.
2. A booking with `canCancel: false` shows no **Cancel** button.
3. A cancelled booking shows the CANCELLED stamp.
4. **Cancel** opens a confirmation. Confirming calls `cancelBooking(id)`,
   shows a toast, and refetches the bookings and events.
5. A server error, such as an event that has started, shows the server's
   message.
6. No bookings shows "No bookings yet", with a link to the events page.

## Notes

- The button is visible only because of `canCancel`. Never work out the
  rule in the browser.
- **Motion:** when a booking flips to cancelled, the CANCELLED `Stamp`
  plays its landing animation once (`initial={{ scale: 1.4, rotate: 0,
  opacity: 0 }}`, ending at `rotate: -6`). Bookings loaded already
  cancelled show the stamp with no animation.

## Acceptance criteria

- [ ] Every test in the test list passes.
- [ ] Cancelling against the live API flips the stamp and returns the
      seats on the events page.
