# Feature 11: Events dashboard and booking

**Status:** Code done (2026-12-13); live API and visual checks pending
**Depends on:** 10

## Goal

The home page shows upcoming events as ticket cards, with filters and a
Book flow that respects every rule.

## Scope

**In:**
- `EventsPage`, `EventFilters`, `EventCard`, `BookDialog`, and the events
  and booking API hooks.

**Out:**
- Admin actions on cards (13).
- An event detail page. The dialog is enough.

## Files

- `src/api/events.ts`: `listEvents()`, `searchEvents(filters)`, and the
  hooks `useEvents(filters)` and `useBookTickets()`.
- `src/features/events/filters.ts`:
  - `filtersFromSearchParams` and `toSearchParams`.
  - `hasFilters(filters)`.
  - Date inputs become ISO: `from` is the start of that day and `to` is
    the end of that day, in local time.
  - Rupee inputs become paise.
- `src/features/events/EventsPage.tsx`:
  - It reads the filters from the URL.
  - It calls the search when any filter is set, and the list otherwise.
- `src/features/events/EventFilters.tsx`: name, venue, category chips,
  dates, price min and max, and **Clear**. On mobile they fold into a
  sheet.
- `src/features/events/EventCard.tsx`: the ticket card from
  `ui-context.md`. It uses `getEventStatus`.
- `src/features/events/BookDialog.tsx`: the ticket stepper, the live
  total, and **Confirm booking**.

## Test list

1. `EventCard` with 0 seats shows SOLD OUT and the **Book** button is
   disabled.
2. `EventCard` for a started event shows STARTED and **Book** is disabled.
3. `EventCard` with 8 seats shows "Only 8 left".
4. The `BookDialog` stepper starts at 1. Minus is disabled at 1, and plus
   is disabled at the seats available.
5. The `BookDialog` total updates: 3 × ₹500 shows ₹1,500.
6. Confirming calls `book(eventId, { tickets })`. On success it shows a
   toast, closes, and refetches the events and bookings.
7. A server `409 NOT_ENOUGH_SEATS` shows the server's message in the
   dialog and keeps it open.
8. `toSearchParams` and `filtersFromSearchParams` round-trip.
   `hasFilters({})` is false.
9. `EventsPage` with `?category=sports` calls the search with
   `category: 'sports'`.
10. An empty result shows "No events match these filters" with **Clear
    filters**.

## Notes

- **Motion:**
  - The grid is a `motion.ul`. Each card is a `motion.li` with `layout`
    and `key={event.id}`, inside `AnimatePresence mode="popLayout"`.
  - On a filter change, the remaining cards slide into place and removed
    ones fade out.
  - On first load, cards fade up with the stagger from `lib/motion.ts`.
- Debounce the name and venue inputs (300ms) before they update the URL.
- `useBookTickets` invalidates `['events']` and `['bookings']` on success.
- Use one clock for the whole page: `const now = useNow()`, which ticks
  each minute. The "started" state then flips while the page is open.

## Acceptance criteria

- [x] Every test in the test list passes.
- [ ] Booking against the live API lowers "N left" on the card straight
      away. *Blocked: Neon has no events and no admin until feature 08
      seeds them. Needs `frontend/.env.local` with
      `VITE_API_URL=http://localhost:4000`.*
- [ ] A filtered URL can be shared, and loads with the same filters.
      *Covered by tests (round-trip, `?category=sports`); not yet tried in
      a browser.*
- [ ] It looks right at 375px, 768px and 1280px wide. *Not yet checked; no
      browser was available in the session.*

## As built

- **The URL holds readable values:** `?from=2026-12-20&minPrice=499.5`,
  with dates as `YYYY-MM-DD` and prices in rupees. `toSearchQuery` turns
  them into the API's ISO times (start and end of the local day) and paise.
  `filtersFromSearchParams` drops anything invalid (an unknown category, a
  date like `2026-13-01`, a price like `cheap`).
- **`validateFilters`** checks the price format, max ≥ min and to ≥ from.
  An invalid value shows an error under its field and is never sent.
- **Debounce:** name, venue and both prices reach the URL 300ms after
  typing stops; category chips and dates apply at once. The URL is updated
  with `replace`, so typing doesn't fill the back button's history.
- `EventFilters` keeps a draft. It resets the draft only when the URL
  changes from outside (Clear filters, back button), comparing normalised
  queries, so a half-typed value is never overwritten.
- `useEvents` uses `keepPreviousData`, so old cards stay while new filters
  load and the grid can animate (`aria-busy` meanwhile).
- `useBookTickets` invalidates `['events']` and `['bookings']` on success,
  and `['events']` on a `409` too, since our copy of the event is stale.
- `BookDialog` follows the latest copy of the event, clamps the count if a
  refetch lowers the seats, and clears the server error when the count
  changes. The button reads **Confirm booking**, then "Booking…".
- **Card:** a sold-out card's button reads "Sold out"; a started card's
  stays "Book", disabled, with the title "Event has started". The mask
  clips `box-shadow`, so the shadow is a `drop-shadow` on the `li`.
  `--ticket-stub` is `5.5rem` (stub height, mobile) and `9rem` (stub
  width, `md:` and up).
- On mobile the filters open in the shared `Dialog`, which is already a
  bottom sheet below `md:`.
- New shared pieces: `lib/use-now.ts`, `test/factories.ts` (`makeEvent`),
  `Input`'s `containerClassName`, and `Stamp`'s `data-testid="stamp"`.
  `renderWithProviders` now also returns its `queryClient`.
- 27 tests in `features/events`; 80 in the frontend.
