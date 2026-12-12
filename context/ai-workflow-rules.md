# AI Workflow Rules

## Approach

Build the booking system step by step, following the specs. The files in
`context/` define:

- **what** to build: `project-overview.md`
- **how** it is structured: `architecture.md`, `code-standards.md`
- **how** it looks: `ui-context.md`
- **the order of work**: `features/` (one spec per unit)
- **where we are**: `progress-tracker.md`

Always implement against these specs. Don't invent behavior.

## Scoping Rules

- Work on one feature spec at a time, in numbered order. Its acceptance
  criteria are the definition of done.
- Within a feature, work on one acceptance criterion at a time.
- Prefer small increments you can check over large speculative changes.
- Don't touch the backend and the frontend in the same step.

## The TDD Loop (backend features)

For each rule in the feature:

1. **Red:** write one test for the rule. Run it and watch it fail for the
   right reason. Commit it with `test: …`.
2. **Green:** write the least code that passes. Run the whole suite.
   Commit it with `feat: …`.
3. **Refactor:** tidy names, remove duplication and move logic to the
   right layer, keeping the tests green. Commit it with `refactor: …`, but
   only if something changed.

Don't write code that has no test asking for it. Scaffolding (config,
wiring, migrations) is the exception: commit it as `chore:`.

For frontend features, write tests first for behavior that has a rule in it
(disabled states, conditional buttons, validation). Pure layout and styling
don't need a failing test first.

## When to Split Work

Split a step if it combines any of these:

- A schema migration and the feature that uses it. Land the migration
  first.
- More than one endpoint.
- Backend and frontend changes.
- Behavior the context files don't clearly define.

If a change can't be checked quickly, the scope is too big. Split it.

## Handling Missing Requirements

- Don't invent product behavior the context files don't define.
- If a requirement is unclear, settle it in the right context file before
  you implement it.
- If a requirement is missing, add it as an open question in
  `progress-tracker.md`, with the default being used, before you continue.

## AI Transparency (kata rules)

- **Co-author trailer:** add it only on commits the user names. Never add
  it on your own. When it is used, the format is:

  ```


  Co-authored-by: Claude <AI@users.noreply.github.com>
  ```

- **`prompts/` folder:**
  - Holds the raw Claude Code session files (`.jsonl`) from
    `C:\Users\HP\.claude\projects\c--Users-HP-Desktop-p4\`, copied as they
    are.
  - Only redact secrets, emails and local paths.
  - Never summarise, edit or convert the content.
- **README "My AI Usage":** written by the user in feature 14, from a
  draft. Say honestly what AI did and what the user did.
- **Ownership:** the user must be able to explain every line in the
  interview. After each feature, give a short summary of what was built and
  why, so they can read the diff.

## Protected Files

Don't modify these unless told to:

- Applied migrations in `backend/drizzle/`. Add a new migration instead.
- Anything in `prompts/` after it is copied in.
- `.env`, `.env.local` and any secret file. Never read secrets into chat or
  commit them.
- `node_modules/` and lockfiles, except through `npm install`.

## Security Checklist

Check every unit against this list:

- Does every new route have `requireAuth`, and `requireAdmin` where the
  kata says "Admin only"?
- Is every input validated with zod before the service runs?
- Could a response include `password_hash`, or another user's booking?
- Is anything computed from client input that must come from the server
  (price, role, owner)?
- Do seat changes happen inside a transaction with a row lock?
- Is any secret in the frontend, or in git?

## Keeping Docs in Sync

When an implementation changes something, update the matching file:

- Architecture, folders, the API or the schema: `architecture.md`.
- Code conventions: `code-standards.md`.
- Feature scope: `project-overview.md`.
- Tokens or components: `ui-context.md`.
- The feature spec: set its **Status**, tick its criteria, and add an
  "As built" note when it differs from the plan.

## Before Moving to the Next Unit

1. Every acceptance criterion of the feature is met and ticked.
2. No invariant in `architecture.md` was broken.
3. `npm test`, `npm run lint` and `npm run build` pass in each app that was
   touched.
4. `progress-tracker.md` shows the completed work.
5. Commits are pushed.
