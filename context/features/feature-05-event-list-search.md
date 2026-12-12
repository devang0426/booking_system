# Feature 05: Event list and search

**Status:** Not started
**Depends on:** 04

## Goal

Logged-in users see upcoming events, and can search them by name, venue,
category, date range or price range.

## Scope

**In:**
- `GET /api/events` and `GET /api/events/search`.

**Out:**
- Pagination. The data set is small; see the Notes.
- Full-text ranking.

## Files

- `src/modules/events/events.schemas.ts`: add `searchQuerySchema`:
  - `name?`, `venue?`: trimmed strings, 1–100 characters.
  - `category?`: the enum.
  - `from?`, `to?`: ISO datetimes.
  - `minPrice?`, `maxPrice?`: whole paise, coerced from the query string.
  - Refinements: `from ≤ to` and `minPrice ≤ maxPrice`.
- `src/modules/events/events.repository.ts`: add `findUpcoming(now,
  filters)`. It builds `and(...)` from whichever filters are present.
- `src/modules/events/events.service.ts`: add `listUpcoming()` and
  `search(filters)`.
- `test/api/events-list.api.test.ts`.

## Test list

To stay safe on the shared DB, each test gives its own events a unique tag
in the name (`T-<suffix>`) and filters by that tag. Assertions check that
our events are included or excluded, never the total count.

**List**
1. A future event is returned, and a past event isn't.
2. Events come back soonest first.
3. A sold-out future event is still listed, with `seatsAvailable: 0`, so
   the UI can show "Sold out".
4. No token returns `401`.

**Search**
5. `name` matches part of the name, ignoring case (`jazz` finds "Late
   Night JAZZ").
6. `venue` matches part of the venue, ignoring case.
7. `category=sports` returns only sports events.
8. `from` and `to` return events inside the range, including both ends.
9. `minPrice` and `maxPrice` return events inside the range, including
   both ends.
10. Several filters combine with AND.
11. Past events never appear in search results.
12. `%` and `_` in `name` are treated as plain characters, not wildcards.
13. `from > to`, `minPrice > maxPrice`, a bad category, or a non-number
    price returns `400`.
14. No filters returns the same result as the list.

## Notes

- The API returns events in camelCase. The repository maps the columns
  (`startsAt`, `ticketPrice`, `seatsAvailable`).
- Use `ilike` with escaped input for `name` and `venue`.
- "Upcoming" means `starts_at > now`, where `now` is the injected clock.
- No pagination: the kata doesn't ask for it, and a demo has dozens of
  events, not thousands. Logged as a "later" item in the tracker.
- Declare the `/search` route before `/:id` routes so they don't clash.

## Acceptance criteria

- [ ] Every test in the test list passes, and each was written before its
      code.
- [ ] Both routes need a token.
- [ ] Search never returns past events.
