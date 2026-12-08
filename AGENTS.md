# AGENTS.md — Rules for AI Assistants

This file tells any AI coding assistant (Copilot, Cursor, Claude Code, etc.) how to work on this project.
READ THIS FILE FIRST before making any change.

## Role
Act as a senior full-stack engineer.

## Rules
- Do not invent APIs, libraries, or requirements.
- Inspect existing code before changing it.
- Follow existing conventions.
- No new dependencies without asking.
- Do not touch unrelated files.
- Ask when requirements are unclear.
- Never claim code works without actually running or verifying it.
- Mention unverified assumptions.
- Keep changes specific to the requested task.
- Preserve the existing CommonJS backend, React function component, and role conventions.

## Token Efficiency
- Use short replies with no filler.
- Do not perform full-file rewrites for small edits.
- Change only what is asked.

## Before Work
- Read `README.md`.
- Read `docs/architecture.md`.
- Read the relevant file in `docs/tasks/`.
- Inspect matching routes, controllers, middleware, models, and frontend services before implementation.
- Check the git worktree and do not revert unrelated user changes.

## After Work
- Run the smallest relevant verification command.
- For frontend changes, run `npm run lint` and `npm run build` in `frontend/`.
- For backend changes, run `npm start` when dependencies and configuration are available, then try `/api/health`.
- Do not claim live MongoDB or deployed API success unless observed.
- Report changed files.
- Update `README.md` changelog.
- Update `AGENTS.md` progress.
- For documentation-only work, record that no runtime build was required.

## Security Requirements
- Never commit `backend/.env`, passwords, tokens, or credentials.
- Do not expose password fields in API responses.
- Hash passwords with bcrypt before storage.
- Use JWT bearer authentication for protected APIs.
- Use `authorize(...roles)` for role-restricted routes.
- Public registration must always create `sales_rep`; only admin logic may change roles.
- Validate request input at the API boundary and in Mongoose where practical.
- Avoid logging secrets or sensitive user data.

## Project
MarketPulse — AI-Powered B2B Sales & Marketing Intelligence Platform.
Stack: MERN (MongoDB, Express.js, React.js, Node.js).

## Developer Level
The owner is a beginner. Always:
- Explain what you did in simple words.
- Mention the exact file name and path for every code block.
- Never skip steps. Never assume knowledge.

## MANDATORY RULE: Auto-Update Documentation
After EVERY change (new file, new package, new feature, bug fix, refactor), you MUST:
1. Update `README.md`:
   - Add/modify the relevant section.
   - Add a line to the "Changelog" table (date, change, reason).
   - If a new library/tool was added, add it to "Technology Used" with WHY and WHERE it is used.
2. Update `AGENTS.md`:
   - Update the "Current Progress" checklist.
   - Update "Project Structure" if files/folders changed.
   - Add new rules to "Decisions & Conventions" if a new pattern was introduced.
3. Do this WITHOUT being asked.

## Project Structure
(Keep this updated)

```
MarketPulse/
├── backend/
│   ├── config/ (trustedProxyConfig.js, validateProductionEnvironment.js)
│   ├── controllers/ (auth, companies, contacts, leads, activities, campaigns, tasks, notifications, users, analytics)
│   ├── middleware/ (auth, rate limits, activity validation, database availability, errors)
│   ├── models/ (User, Company, Contact, Lead, Activity, Campaign, CampaignAccount, Task, Notification)
│   ├── routes/ (auth, companies, contacts, leads, activities, campaigns, tasks, notifications, users, analytics)
│   ├── services/ (email, intent score, notifications, Socket.IO)
│   ├── tests/ (mock-backed API/security/domain regression suites)
│   ├── utils/ (admin seed, auth, pagination, validation)
│   ├── app.js
│   └── server.js
├── frontend/
├── docs/
├── README.md
└── AGENTS.md
```


## Coding Conventions
- Language: JavaScript (no TypeScript).
- Backend folders: config, models, controllers, routes, middleware, services, utils.
- Business logic goes in controllers/services, NOT in routes.
- All secrets go in `.env`. NEVER commit `.env`.
- Passwords must be hashed with bcrypt.
- All protected APIs use JWT + role-based middleware.
- Use async/await with try/catch. Use centralized error handler.
- Use proper HTTP status codes.
- Production intent score calculation must be on the BACKEND only. Frontend-generated scores may be used only for clearly labeled fictional preview records.

## Roles
admin, sales_manager, sales_rep, marketing_manager

## Current Progress
- [x] Backend models, role-aware REST routes/controllers, auth, and CRUD modules are retained.
- [x] MongoDB cleanup: one direct `mongoose.connect()` call in `backend/app.js`; `backend/server.js` waits for it before starting HTTP/Socket.IO listeners and exits after a 15-second startup timeout.
- [x] Removed the separate DB connection module and Atlas-specific acceptance configuration/suite; retained mock-backed API tests and all application models/controllers/routes.
- [x] Removed optional demo-data seeding, its fixed-credential manual API script, and related configuration/test references; retained the admin bootstrap command.
- [x] Outside the restricted sandbox, Node SRV/TXT and TCP/27017 succeeded; read-only Mongoose admin ping returned `ok` for default DB `test`; app connection plus `/api/health` returned HTTP 200/database connected. No credentials were printed.
- [x] In the restricted sandbox, Node SRV/TXT timed out (`ETIMEOUT`), Node lookup returned `ENOTFOUND`, and TCP to Atlas 27017 and public HTTPS 443 returned `AccessDenied`. `npm start` exited 1 at the 15-second watchdog and port 5000 stayed closed. The prior failure was sandbox network policy, not Atlas allowlisting.
- [x] Reviewed model relationships, CRUD routes, controller operations, and role guards for users, companies, contacts, leads, campaigns/accounts, tasks, notifications, activities, and analytics.
- [x] Final acceptance used only `MONGODB_TEST_URI`; parsed and connected database were exactly `marketpulse_crud_test`. Read-only ping passed. The application database was not used for writes.
- [x] Live API acceptance passed 37 checks for company/contact/lead/campaign/account/task/notification/activity CRUD, relationships, role behavior, injected activity transaction rollback, and reconnect persistence. Follow-up checks passed user create/update, delete/archive endpoints, and additional authorization. Cleanup verified only tracked test IDs were removed.
- [x] Live API validation returned HTTP 400 for a client-set intent score, malformed contact email, invalid lead status, and reversed campaign dates.
- [x] Live Socket.IO test passed DB-backed authentication, per-user room isolation, token-version revocation disconnect, and revoked-token rejection; temporary users were deleted by exact ID.
- [x] Notification compound index exists. Read-only explains ran for notification list, reminder task range, and reminder dedupe reads. The cleaned isolated database had no matching records; each explain returned/examined zero documents. Ten list reads measured 12.435–15.717 ms client wall time (median 13.853 ms). B07's 501-task benchmark is mock call counts only (3 task queries, 6 key lookups, 502 recipient lookups/creates, no normal-path `findOne`); there is no latency comparison.
- [x] Backend regression: 41 passed; 61 backend JavaScript files passed syntax checks. Frontend: 19 tests passed; lint and production build passed. Backend and frontend npm audits both reported zero vulnerabilities.
- [x] Simulated unreachable local MongoDB startup exited 1 with `ECONNREFUSED`; port 55127 remained closed.
- [x] 2026-12-08 Chrome DevTools browser acceptance used only the process-local `MONGODB_TEST_URI` override for `marketpulse_crud_test`. Admin, Sales Manager, Sales Representative, and Marketing Manager signed in. Browser CRUD passed for contacts/leads (create, list, update, delete), campaign (create, read, update, archive), and task (create, read, update, delete); task company/contact/lead/campaign links appeared in the list. Sales Representative campaign management controls were absent and the create API returned 403.
- [x] Companies error recovery passed: Chrome DevTools fulfilled `GET /api/companies` with a temporary local 503; the page showed its error state. After interception removal and Retry, the real endpoint returned 200 and `/api/health` reported connected. This was a synthetic browser response, not a backend-generated 503.
- [x] Browser-run test accounts and records were removed by exact IDs from `marketpulse_crud_test`. Final users/companies/contacts/leads/campaigns/tasks/campaignAccounts counts were zero; the three pre-existing notifications remained.
- [ ] The earlier real HTTP 503 remains unexplained: none occurred in the latest run. `databaseAvailability` returns 503 when Mongoose is disconnected, but no historical request or connection logs exist to prove that was the cause.
- [ ] Live Resend delivery and staging smoke test remain blocked. Current environment lacks `EMAIL_API_KEY`, `EMAIL_FROM`, and `FRONTEND_URL`; a verified sender and explicitly designated test recipient are also required. No staging URL, workflow, or access is configured.
- [x] Latest regression checks: backend 41 passed; frontend 19 passed; frontend lint and production build passed. npm audit could not be rerun because outbound access to the npm registry is unavailable; the previous 2026-12-07 audits reported zero vulnerabilities.

## Decisions & Conventions
- Backend uses CommonJS. `backend/app.js` owns the sole server-process `mongoose.connect()` call and reads `MONGODB_URI`; do not add a connection manager or test-only database framework.
- `backend/server.js` must await MongoDB success before opening listeners; failed connection ends startup with an error.
- Mongoose models remain in `backend/models/`; controllers own CRUD logic and routes retain existing auth/role middleware.
- Retain database availability middleware for a connection lost after startup. The admin seed CLI uses the same connection method in its own process.
- `trustedProxyConfig.js` and `validateProductionEnvironment.js` serve proxy security and general production checks; they are not MongoDB connection managers.
- The application URI's database target is not a test target and must never be used for acceptance writes. The separately configured `MONGODB_TEST_URI` targets `marketpulse_crud_test`; live test writes require verifying that exact database before each test run.
- Live acceptance uses existing routes/controllers/models and temporary inline scripts; do not add a MongoDB test framework, connection abstraction, or configuration file. Clean only IDs created by the run; never drop a database or collection.
- Never print, overwrite, or commit `backend/.env`, passwords, tokens, or connection URIs. When a user authorizes local environment use, parse only the required URI in memory and display sanitized connection metadata.

## Known Issues
- Live authenticated Chrome CRUD and role checks passed on the isolated test database as recorded above. The earlier real 503 still lacks historical evidence; live test-recipient email and staging smoke checks remain unverified. Backend mock tests do not replace the live API/database acceptance evidence above.
- The isolated acceptance database contained no records matching the query-plan check after exact-ID cleanup, so query plans show zero examined data and do not establish production-scale performance. B07 mock call counts are not latency benchmarks.
- Live Resend verification needs `EMAIL_API_KEY`, verified `EMAIL_FROM`, HTTPS `FRONTEND_URL`, and an explicitly designated test recipient. Staging verification needs an authorized staging URL and access.







F01-F09 phase notes below this point record their historical state at the end of each phase. For current behavior and integration rules, the F10/F11 notes above take precedence.

## F09 Recovery Notes
- Campaign list/detail routes replace the campaign placeholder. Demo campaign and account data use existing campaign schema fields and stable company IDs; all changes reset on reload.
- F08 demo scores now derive from the fictional activity records using `frontend/src/utils/leadUtils.js`; backend scoring remains the production source of truth.
- F09 browser checks covered CRUD, filtering, pagination, date validation, account relations/status, route details, and sample score values. Lint/build and responsive checks are recorded in README.
- F09 itself made no database connection. A later 2026-12-05 Atlas ping and API health check confirmed connectivity; this does not verify all backend features.



## B04 Progress Addendum
- [x] API bearer-token and session-cookie authentication tests pass; notification-write failure is simulated to confirm the transaction abort path does not publish events.
- [ ] Real replica-set rollback, Mongo persistence, DB-backed Socket.IO, and browser-to-API acceptance were not reverified; the database-writing acceptance suite has been removed.



## B06 Progress Addendum
- [x] Backend performance review removed the task reminder scheduler's per-task notification existence read and added a compound `{ userId: 1, createdAt: -1 }` notification index. Regression coverage passes; backend suite: 40 passed, 0 failed, 1 guarded Atlas test skipped.
- [ ] Query-plan/latency measurements and Atlas index-build verification were not run; no measured performance gain is claimed. Existing task summary queries were retained.
- Decisions: notification list reads filter on `userId` and sort by `createdAt` descending, so keep the compound index. Task due reminders use the unique `dedupeKey` index for idempotency instead of a preliminary read per task.
