# Feature 13: Admin screens

**Status:** Code done (2026-12-13); live API check pending
**Depends on:** 11

## Goal

Admins can add, edit and delete events, and add seats, from the browser.

## Scope

**In:**
- `AdminEventsPage`, `EventForm` (create and edit), `AddSeatsDialog` and
  `DeleteEventDialog`.

**Out:**
- Viewing everyone's bookings, and past events.

## Files

- `src/api/admin.ts`: `createEvent`, `updateEvent`, `deleteEvent` and
  `addSeats`, plus their mutation hooks. Each one invalidates `['events']`.
- `src/features/admin/AdminEventsPage.tsx`: a table on `md:` and wider,
  cards on mobile, and a **New event** button.
- `src/features/admin/EventForm.tsx`:
  - Fields: code, name, venue, category, date and time
    (`datetime-local`), price in rupees, and seats (create only).
  - `toEventInput(form)` converts the values: rupees to paise, local time
    to ISO.
- `src/features/admin/eventFormValidation.ts`.
- `src/features/admin/AddSeatsDialog.tsx` and `DeleteEventDialog.tsx`.

## Test list

1. `toEventInput` turns "1499.50" into `149950`, and the `datetime-local`
   value into an ISO string.
2. Empty required fields, a negative price or a past date show field
   errors, and no request is sent.
3. The edit form is prefilled and has no seats field.
4. A server `409 EVENT_CODE_TAKEN` shows its message under the **code**
   field.
5. `AddSeatsDialog` rejects 0 and fractions. A valid number calls
   `addSeats` and shows a toast.
6. `DeleteEventDialog` asks for confirmation. A server `409
   EVENT_HAS_BOOKINGS` shows the reason.

## Notes

- Map server `details` (field errors) onto form fields by name, so server
  and client validation look the same.
- Admins can also book from the events page. That needs nothing extra
  here.

## Acceptance criteria

- [x] Every test in the test list passes.
- [ ] Against the live API, an admin creates, edits, adds seats to, and
      deletes an event. *Blocked: there's no admin until feature 08 seeds
      one, and the frontend needs `VITE_API_URL=http://localhost:4000`.*
- [x] A user can't reach `/admin/events`: they are redirected to `/`, and
      the API returns `403` anyway. *The redirect is covered by the guard
      and App tests (feature 09). The `403` is covered by the backend API
      tests (feature 04).*

## As built

- **File split:** `toEventInput` lives in `eventFormValues.ts` (with the
  form's type, `toFormValues` for the edit prefill, and `emptyEventForm`),
  not in `EventForm.tsx`. Keeping non-components out of `.tsx` files keeps
  the react-refresh lint rule quiet. `eventFormValidation.ts` holds
  `validateEventForm(values, mode, now)`.
- **The form's fields use the API's names** (`code`, `name`, `venue`,
  `category`, `startsAt`, `ticketPrice`, `seatsAvailable`). So a server
  `details[].field` lands under the field of the same name, and
  `EVENT_CODE_TAKEN` goes under **Event code**. Other server errors show
  above the form. Client errors win over server ones until the next submit.
- **Client checks mirror the server:** a code of 3–20 letters, digits or
  dashes; name, venue and category required; a start in the future; a
  price that is an amount and not negative; on create, seats a whole
  number of 0 or more. Edit has no seats field: seats change only through
  Add seats.
- `datetime-local` has no offset, so `new Date(value)` reads it as the
  admin's local time. `toFormValues` writes the event back in local time,
  and `paiseToRupees` (new in `lib/money.ts`) writes the price as "1499" or
  "1499.50".
- **Add seats** takes a whole number from 1 to 10,000 (the server's cap).
  Toast: "Added 50 seats to Jazz Night".
- **Delete** asks "Delete Jazz Night?", and shows the server's reason on
  `409 EVENT_HAS_BOOKINGS`, keeping the dialog open.
- Each admin mutation invalidates `['events']`, through one small
  `useEventsMutation` helper in `api/admin.ts`.
- The page renders the table from `md:` up and the cards below, choosing
  with `useMediaQuery` rather than CSS. That keeps one set of action
  buttons in the accessibility tree. The action buttons are icon-only,
  with labels like "Edit Jazz Night".
- The last placeholder route is gone, so `features/placeholder/` was
  deleted.
- `test/api-mock.ts` (`stubFetch`, `jsonResponse`, `errorResponse`,
  `fetchCalls`) is new. Earlier test files still define their own helpers.
- 28 tests in `features/admin`; 123 in the frontend.
