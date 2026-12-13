# Feature 12: My Bookings page

**Status:** Code done (2026-12-13); live API check pending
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

- [x] Every test in the test list passes.
- [ ] Cancelling against the live API flips the stamp and returns the
      seats on the events page. *Blocked, like feature 11's live check,
      until feature 08 seeds events and the frontend has
      `VITE_API_URL=http://localhost:4000`.*

## As built

- **Cancel shows only when the server's `canCancel` is true.** The browser
  never works out the rule. The button reads **Cancel booking** (the
  ui-context voice). The confirmation asks "Cancel this booking?", says
  which tickets and event, and offers **Keep booking** or **Yes, cancel**
  ("Cancelling…" while it runs).
- `useCancelBooking` invalidates `['bookings']` and `['events']` on
  success, since the seats go back on sale. On a `409` it refetches the
  bookings too, because our `canCancel` is stale.
- A server refusal (e.g. `EVENT_STARTED`) shows in the dialog, which stays
  open. Closing the dialog clears the error.
- **Stamp landing:** `BookingRow` remembers the status it last showed. When
  that flips to `cancelled`, it renders `<Stamp land>`, which springs from
  `scale: 1.4, rotate: 0, opacity: 0` to `rotate: -6`. A booking loaded
  already cancelled gets the plain stamp. With `land`, Motion owns rotation
  and opacity: Tailwind 4's `-rotate-6` sets the CSS `rotate` property,
  which would add to Motion's transform.
- A confirmed booking whose event has started keeps its CONFIRMED stamp,
  with no Cancel button.
- Query keys now live in `api/query-keys.ts` (`eventKeys`, `bookingKeys`),
  so either module can refresh the other's queries without an import
  cycle. My bookings is `['bookings', 'me']`.
- `test/factories.ts` gained `makeMyBooking`.
- 9 tests in `features/bookings`; 92 in the frontend.
