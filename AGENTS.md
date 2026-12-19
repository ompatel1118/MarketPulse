# AGENTS.md - Coding Assistant Instructions

These instructions apply to coding assistants working in MarketPulse.

## Project

MarketPulse is a JavaScript MERN application for B2B sales and marketing workflows. The frontend is React/Vite; the backend is Express/CommonJS; MongoDB is accessed through Mongoose.

## Working rules

- Inspect the existing code and Git worktree before editing. Preserve unrelated user changes.
- Read `README.md`, `docs/architecture.md`, and the relevant `docs/tasks/` file before implementation.
- Keep changes narrow and follow existing component, route, controller, middleware, and model conventions.
- Do not invent requirements or add dependencies without approval.
- Keep secrets out of source control, logs, and tool output. Never commit `backend/.env`, `frontend/.env.local`, `.vercel`, or credentials.
- Validate inputs at API boundaries and in Mongoose where appropriate. Use centralized error handling and correct HTTP status codes.
- Hash passwords with bcrypt. Never expose password fields. Protected APIs use JWT authentication and role authorization.
- Public registration always creates `sales_rep`; only administrator logic may assign other roles. `npm run seed:admin` enforces a 12-character minimum `ADMIN_PASSWORD`; never run `npm run seed:demo` against production.
- Production intent scores are calculated by the backend. Frontend scores are allowed only for clearly labeled fictional preview data.
- Activity ingestion (`POST /api/activities`) requires `ACTIVITY_INGESTION_KEY`, uses Mongoose transactions, and deduplicates by `eventKey`. Scheduled reminders (`/api/cron/task-due-check`) require `CRON_SECRET` and deduplicate by `dedupeKey`.
- Authentication and activity request limits use MongoDB counters with TTL cleanup; local tests may inject an in-memory mock, but runtime limit state is database-backed.
- Explain implementation and verification in simple terms; do not claim a check passed unless it was run.

## Before and after changes

- For backend changes, run `npm test` in `backend/`. When configuration is available, start the backend (`npm run dev` locally, or `npm start` with `NODE_ENV=production`) and check `/api/health`.
- For frontend changes, run `npm run lint`, `npm test`, and `npm run build` in `frontend/`.
- For documentation-only changes, record that no runtime build was needed.
- Update the README changelog and this file's Current Progress after project changes. Keep both documents concise and current.
- Report changed files and any verification limits.

## Project structure

```text
backend/
  config/       Runtime, proxy, and production configuration
  controllers/  Request/business logic
  middleware/   Authentication, authorization, validation, and errors
  models/       Mongoose schemas
  routes/       REST and scheduled-job routes
  services/     Intent scoring, notifications, and Socket.IO
  tests/        Mock-backed API and domain regressions
  utils/        Authentication, validation, and seed commands
  app.js        Express app and MongoDB connection
  index.js      Vercel Function entry point
  server.js     Persistent local server
  vercel.json   Daily reminder schedule
frontend/
  src/          React application, API client, and notification polling
  vercel.json   Same-origin API rewrite and SPA fallback
docs/           Architecture, database design, tasks, and readiness notes
README.md       Public-facing project documentation
AGENTS.md       Coding assistant instructions
```

## Decisions and conventions

- Use the existing JavaScript structure; backend modules remain CommonJS.
- Keep business logic in controllers/services, not route files.
- `backend/app.js` owns the Mongoose connection. `backend/server.js` waits for MongoDB before opening local HTTP/Socket.IO listeners. Vercel Functions reuse a warm process connection.
- Local development, isolated tests, and production must use separate MongoDB databases. Never use the local `test` URI for production or acceptance writes. Clean only exact IDs created by an authorized check; never drop a database or collection.
- Production frontend calls use relative `/api` requests through the Vercel rewrite. This preserves same-origin cookies across the frontend aliases. Local development may override the API with `VITE_API_URL`.
- Vercel notifications use authenticated polling; the persistent server can use Socket.IO. The Hobby cron schedule runs daily and checks tasks due within 48 hours.
- Store deployment secrets in the provider's secret store, not in `vercel.json`, `render.yaml`, or Git.

## Current Progress (2026-12-13)

- 2026-12-13 work: dashboard performance is scoped for sales reps; collection APIs gained query filters and supporting indexes; intent contributions decay and visitor daily caps are configurable; auth and activity throttles persist in MongoDB; and the design showcase plus unused sample modules were removed. Each change has a separate commit.
- Added a replica-set integration test gated by `MONGODB_REPLICA_TEST_URI` and a GitHub Actions workflow. The integration test was skipped locally because no dedicated replica-set URI was configured; CI initializes a MongoDB replica set.
- Company, contact, lead, and campaign lists use paged collection APIs for search, filtering, sorting, row counts, and summary cards. Task reference lookups are bounded; complete remote-selector migration for all task and campaign form relationships remains outstanding.
- Demo seed now requires environment-supplied demo credentials, creates a `sales_rep`, and keeps production seeding blocked unless explicitly enabled with a matching database name.

- The Vercel frontend and Express API are deployed; the API connects to the Atlas database `marketpulse_production`. Production health returned HTTP 200 with `database: connected`.
- Registration returned HTTP 201 through the frontend rewrite with both frontend alias origins. Each temporary test account was deleted by exact ID and checked absent.
- Latest local regressions (2026-12-13): backend 55 tests passed and the replica-set integration test was skipped locally because `MONGODB_REPLICA_TEST_URI` was not configured; frontend 22 tests passed; lint and build passed with React effect warnings. The GitHub Actions run against a disposable MongoDB replica set passed.
- The production database currently has no seeded demo records. The configured Atlas principal has the broad `atlasAdmin` role; replace it with a database user restricted to `readWrite` on `marketpulse_production` before storing customer data.
- Authentication returns a bearer token in JSON and also sets an HttpOnly cookie. Preserve this compatibility until the intended browser/API token contract is decided.
- README and AGENTS documentation were audited and condensed on 2026-12-12; no runtime build was required for that documentation-only edit.
- README now also explains the end-user workflow, stored collection purposes, stack trade-offs, and Antigravity's role as development tooling; exact Antigravity authorship is not asserted. Documentation-only update; no runtime build was required.
- Audited `README.md` and `AGENTS.md` for missing project details: added `frontend/.env.example`, `npm run seed:demo`, `npm start`, `VITE_API_URL`, and step-by-step Vercel deployment details to `README.md`, and added exact verification commands and backend ingestion/cron/seed invariants to `AGENTS.md`. Documentation-only update; no runtime build was required.
- 2026-12-13: Collection pages were connected to server-paged APIs and no `fetchAllRecords` implementation or call remains. Branch `final-improvements` is pushed and PR #1 is open. A local replica-set run and safe demo screenshots were not completed because a disposable local MongoDB replica set is unavailable; no configured remote URI was used.
- 2026-12-19: Added `https://market-pulse-mhyd.vercel.app` to `allowedOrigins` in `backend/app.js`, the local server fallback in `backend/server.js`, and `CORS_ORIGIN` in `backend/.env.example`; production environment configuration was also updated for the live frontend. Backend tests passed (55 passed, 1 replica-set integration test skipped locally); backend production redeploy is still needed for the live Vercel API to pick up the change.
- 2026-12-19: Updated `frontend/vercel.json` to proxy `/api/*` to the Render backend `https://marketpulse-1-khrp.onrender.com`.
- 2026-12-19: Added the `https://market-pulse-mhyd-d40qp3yrm-nova-581f1.vercel.app` preview origin to backend CORS fallbacks and `backend/.env.example`.
