# Feature 14: Ship: deploy, docs and deliverables

**Status:** Not started
**Depends on:** 08, 13

## Goal

Everything the kata asks for is delivered:
- a live app
- the README
- screenshots
- a test report
- "My AI Usage"
- the raw `prompts/`
- a clean public repo or bundle

## Scope

**In:**
- The frontend Vercel deploy, the README, `docs/`, `prompts/` and the
  final checks.

**Out:**
- New features. Only fix bugs found during the final checks.

## Steps

1. **Deploy the frontend.**
   - Create a Vercel project with root directory `frontend/`, and set
     `VITE_API_URL` to the live API.
   - Set the backend's `CORS_ORIGIN` to the frontend URL, and redeploy the
     backend.
2. **Run the full flow on the live site:**
   - register and log in
   - filter events
   - book 2 tickets
   - see seats drop
   - cancel
   - as admin: create an event, edit it, add seats, try to delete it with
     a booking, then delete it
3. **Screenshots** go in `docs/screenshots/`:
   - login
   - events, on desktop and mobile
   - the book dialog
   - my bookings
   - the admin list
   - the event form
4. **Test report.**
   - Run `npm run test:coverage` in both apps.
   - Save the summary to `docs/test-report.md`: the totals per app, the
     coverage table, and the date.
5. **README.md:**
   - What it is, and the live links.
   - Features and the business rules.
   - The tech stack, and why.
   - The architecture: the folder map and the request flow.
   - The API table.
   - Local setup for the backend (env, migrate, seed, dev) and the
     frontend.
   - Running the tests, plus the test report.
   - Screenshots.
   - **My AI Usage:** which tools, how they were used, and a reflection.
     The user writes or approves the final words.
   - The TDD approach, and how to read the git history.
6. **`prompts/`:**
   - Copy every `.jsonl` session from
     `C:\Users\HP\.claude\projects\c--Users-HP-Desktop-p4\`, without
     editing it.
   - Redact only secrets, emails and local paths (search for `@`,
     `postgres://`, `JWT_SECRET` and `C:\Users\HP`).
   - Add `prompts/README.md`, which says which tool made the files and
     what was redacted.
7. **Final checks:**
   - `git log` shows test → feat → refactor runs.
   - No `.env` is tracked.
   - `git bundle verify` passes, if you submit a bundle.

## Acceptance criteria

- [ ] The live frontend and backend URLs work end to end.
- [ ] The README has every section the kata lists, and the screenshots
      show.
- [ ] `docs/test-report.md` matches the latest run.
- [ ] `prompts/` holds every session, raw, with only redactions.
- [ ] Submitted before **13 Dec 2026, 21:00 IST** (deadline 22:00).

## Optional (only if there's time)

- One Playwright smoke test: log in, book, cancel.
- Lighthouse accessibility check, aiming for 95 or more.
