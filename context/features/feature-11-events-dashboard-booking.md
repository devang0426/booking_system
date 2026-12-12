# Feature 11: Events dashboard and booking

**Status:** Not started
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

- [ ] Every test in the test list passes.
- [ ] Booking against the live API lowers "N left" on the card straight
      away.
- [ ] A filtered URL can be shared, and loads with the same filters.
- [ ] It looks right at 375px, 768px and 1280px wide.
