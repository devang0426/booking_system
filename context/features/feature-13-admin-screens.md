# Feature 13: Admin screens

**Status:** Not started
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

- [ ] Every test in the test list passes.
- [ ] Against the live API, an admin creates, edits, adds seats to, and
      deletes an event.
- [ ] A user can't reach `/admin/events`: they are redirected to `/`, and
      the API returns `403` anyway.
