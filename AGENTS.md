# AGENTS.md - Coding Assistant Instructions

These instructions apply to coding assistants working in MarketPulse.

## Project

MarketPulse is a JavaScript MERN application for B2B sales and marketing workflows. The frontend is React/Vite; the backend is Express/CommonJS; MongoDB is accessed through Mongoose.

## Working rules

- Inspect the existing code and Git worktree before editing. Preserve unrelated user changes.
- Read `README.md`, `docs/architecture.md`, and the relevant `docs/tasks/` file before implementation.
- Keep changes narrow and follow existing component, route, controller, middleware, and model conventions.
- Do not invent requirements or add dependencies without approval.
- Keep secrets out of source control, logs, and tool output. Never commit `backend/.env` or credentials.
- Validate inputs at API boundaries and in Mongoose where appropriate. Use centralized error handling and correct HTTP status codes.
- Hash passwords with bcrypt. Never expose password fields. Protected APIs use JWT authentication and role authorization.
- Public registration always creates `sales_rep`; only administrator logic may assign other roles.
- Production intent scores are calculated by the backend. Frontend scores are allowed only for clearly labeled fictional preview data.
- Explain implementation and verification in simple terms; do not claim a check passed unless it was run.

## Before and after changes

- For backend changes, run the relevant tests. When configuration is available, start the backend and check `/api/health`.
- For frontend changes, run `npm run lint` and `npm run build`; run relevant frontend tests.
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

## Current Progress (2026-12-12)

- The Vercel frontend and Express API are deployed; the API connects to the Atlas database `marketpulse_production`. Production health returned HTTP 200 with `database: connected`.
- Registration returned HTTP 201 through the frontend rewrite with both frontend alias origins. Each temporary test account was deleted by exact ID and checked absent.
- Current regressions: backend 46 tests passed; frontend 22 tests passed; frontend lint and production build passed. A full browser workflow pass remains incomplete.
- The production database currently has no seeded demo records. The configured Atlas principal has the broad `atlasAdmin` role; replace it with a database user restricted to `readWrite` on `marketpulse_production` before storing customer data.
- Authentication returns a bearer token in JSON and also sets an HttpOnly cookie. Preserve this compatibility until the intended browser/API token contract is decided.
- README and AGENTS documentation were audited and condensed on 2026-12-12; no runtime build was required for that documentation-only edit.
- README now also explains the end-user workflow, stored collection purposes, stack trade-offs, and Antigravity's role as development tooling; exact Antigravity authorship is not asserted. Documentation-only update; no runtime build was required.
