# Feature 05: Event list and search

**Status:** Done (2026-12-13)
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

- [x] Every test in the test list passes, and each was written before its
      code.
- [x] Both routes need a token.
- [x] Search never returns past events.

## As built

- **Passed on first run** (the commit has only a `test:` step): 3 (nothing
  filters on seats), 10 and 11 (`and(...)` and `starts_at > now` were
  already in place), 14 (both routes call `findUpcoming`), and the search
  `401` (the route had `signedIn` from the start, after test 4 set the
  pattern). The rest went red first.
- **Extra tests:**
  - `maxPrice=0` returns only free events. Prices are compared with
    `!== undefined`, because a truthy check would drop a `0` filter. A
    quick mutation check confirmed the test catches that.
  - Test 12 also covers `\`. LIKE uses `\` as its escape character, so it
    is escaped along with `%` and `_`. Otherwise a trailing `\` makes
    Postgres throw, which would be a `500`.
  - Test 13 also covers the other limits in the schema: blank or
    over-100-character `name` and `venue`, fractional and negative prices,
    and a non-ISO date. Equal ends (`from = to`, `minPrice = maxPrice`)
    return `200`.
  - A bad range end gives exactly one error. zod 4 runs object refinements
    even after a field fails, so `from=bad&to=<valid>` also reported a
    range error on `to`. Each refinement now has a `when` guard
    (`bothParsed`) and runs only once both of its ends parse.
- **Shapes:**
  - Both routes return `{ events }`, with the same event fields as the
    admin API. Drizzle's schema maps the snake_case columns to camelCase.
  - Search errors use `to` and `maxPrice` as the detail field for the two
    range rules.
- **Code:**
  - `findUpcoming(now, filters = {})` serves both routes. A small
    `filterConditions` function builds one SQL condition per filter.
  - `dateTimeSchema` is shared by `startsAt` and the search dates.
  - `QueryRequest<Query>` in `src/http/types.ts` types a validated query.
  - Unknown query keys are dropped (zod's default), not rejected.
  - `z.coerce.number()` turns an empty `minPrice=` into `0`. That is
    harmless, since every price is at least `0`.
