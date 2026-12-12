# Feature 01: Repo and tooling

**Status:** Done (2026-12-13)
**Depends on:** none

## Goal

Two apps, `backend/` and `frontend/`, that each lint, test and build on
a developer machine. Nothing works for users
yet, but every later feature has a safe place to land.

## Scope

**In:**
- Root files: `.gitignore`, `.editorconfig`, Prettier config, and
  `README.md` rewritten as UTF-8.
- Backend scaffold: Express 5, TypeScript strict, ESLint, Vitest,
  Supertest, and `GET /api/health`.
- Frontend scaffold: Vite React TS, Tailwind 4 (`@tailwindcss/vite`),
  ESLint, Vitest and RTL.

**Out:**
- Database (feature 02), real routes and any UI beyond a placeholder page.

## Files

- `.gitignore`: `node_modules`, `dist`, `.env*` except `.env.example`,
  `coverage`, `.vercel`.
- `README.md`: a short placeholder (title and one line). Feature 14 writes
  the full README.
- `backend/package.json` scripts: `dev` (tsx watch), `build` (tsc),
  `start`, `test`, `test:watch`, `test:coverage`, `lint`.
- `backend/tsconfig.json`: strict, NodeNext modules, target ES2022.
- `backend/eslint.config.js`: typescript-eslint, recommended rules.
- `backend/vitest.config.ts`: `environment: 'node'`,
  `fileParallelism: false`, coverage with v8.
- `backend/src/app.ts`: `createApp()` returns an Express app with
  `express.json()`, CORS, and `GET /api/health → 200 { status: 'ok' }`.
- `backend/src/server.ts`: `createApp().listen(PORT)`.
- `backend/src/index.ts`: `export default createApp()`, the Vercel entry.
- `backend/test/api/health.api.test.ts`.
- `backend/.env.example`: every key, with no values.
- `frontend/`: `npm create vite@latest` (react-ts), then Tailwind 4 and
  `vitest.config.ts` (jsdom, setup file with `@testing-library/jest-dom`).
- `frontend/src/App.test.tsx`: renders the app title.

## Test list

1. `GET /api/health` returns `200 { status: 'ok' }`.
2. `GET /api/nope` returns `404 { error: { code: 'NOT_FOUND' } }`.
3. Frontend: the app renders the text "Admit One".

## Notes

- Use ESM in both apps (`"type": "module"`).
- `createApp()` takes its dependencies later (feature 02 onwards). Keep the
  signature open: `createApp(deps?: Partial<AppDeps>)`.
- Commit plan:
  - `chore: scaffold backend`
  - `test: health endpoint`
  - `feat: health endpoint`
  - `chore: scaffold frontend`

## Acceptance criteria

- [x] `npm run lint`, `npm test` and `npm run build` pass in `backend/`.
- [x] The same three pass in `frontend/`.
- [ ] `README.md` is UTF-8 and shows correctly on GitHub. (UTF-8 checked
  locally; check how GitHub shows it after the push.)
- [x] No `.env` file is tracked by git.

## As built

- The Vite template (create-vite 9) now ships oxlint and TypeScript 7. The
  spec asks for ESLint, and typescript-eslint supports only TypeScript
  `<6.1`. So the frontend uses ESLint (with react-hooks and react-refresh)
  and TypeScript `~6.0`, the same as the backend.
- Added a root `.gitattributes` (`* text=auto eol=lf`). The machine has
  `core.autocrlf=true`, which would otherwise check files out as CRLF,
  against `.editorconfig` and Prettier.
- Root files went into the `chore: scaffold backend` commit, since the
  commit plan has no commit of their own.
- Prettier is config only (`.prettierrc.json`, `.prettierignore`). Neither
  app installs it or has a `format` script. Run `npx prettier --check .`
  from the root.
- `AppDeps` is an empty type for now. ESLint allows unused parameters that
  start with `_`, so `createApp(_deps)` keeps its signature.
- The 404 handler is `src/http/not-found.ts`. It sends `{ error: { code:
  'NOT_FOUND', message } }`.
- CORS uses the default `cors()` for now. Feature 02 adds `CORS_ORIGIN` to
  env, and feature 08 limits CORS to it.
- `server.ts` reads `PORT` from `process.env` (default 4000) until feature
  02 adds `config/env.ts`.
- Frontend: the template boilerplate is gone. `App` is a named export (per
  `code-standards.md`), and Tailwind is imported from
  `src/styles/globals.css`. `strict: true` is set in both frontend
  tsconfigs.
- `backend/.env.example` also lists `PORT` and `SEED_USER_PASSWORD`, from
  feature 02 and the features README.
