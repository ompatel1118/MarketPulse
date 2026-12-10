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
│   ├── utils/ (admin/demo seeds, auth, pagination, validation)
│   ├── app.js
│   └── server.js
├── frontend/
│   └── vercel.json (SPA route fallback for Vercel)
├── render.yaml (Render backend service blueprint; secrets are supplied outside Git)
├── docs/ (architecture, tasks, production-readiness register, email and security assessments)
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
- [x] 2026-12-09 fresh online npm audits reported zero vulnerabilities (backend 147 dependency entries; frontend 220); the earlier restricted-network EACCES attempts were superseded by this successful audit.
- [x] Simulated unreachable local MongoDB startup exited 1 with `ECONNREFUSED`; port 55127 remained closed.
- [x] 2026-12-08 Chrome DevTools browser acceptance used only the process-local `MONGODB_TEST_URI` override for `marketpulse_crud_test`. Admin, Sales Manager, Sales Representative, and Marketing Manager signed in. Browser CRUD passed for contacts/leads (create, list, update, delete), campaign (create, read, update, archive), and task (create, read, update, delete); task company/contact/lead/campaign links appeared in the list. Sales Representative campaign management controls were absent and the create API returned 403.
- [x] Companies error recovery passed: Chrome DevTools fulfilled `GET /api/companies` with a temporary local 503; the page showed its error state. After interception removal and Retry, the real endpoint returned 200 and `/api/health` reported connected. This was a synthetic browser response, not a backend-generated 503.
- [x] Browser-run test accounts and records were removed by exact IDs from `marketpulse_crud_test`. Final users/companies/contacts/leads/campaigns/tasks/campaignAccounts counts were zero; the three pre-existing notifications remained.
- [ ] The earlier real HTTP 503 remains unexplained: none occurred in the latest run. `databaseAvailability` returns 503 when Mongoose is disconnected, but no historical request or connection logs exist to prove that was the cause.
- [ ] Live Resend delivery and staging smoke test remain blocked. `EMAIL_API_KEY` and `FRONTEND_URL` are absent; `EMAIL_FROM` is present but provider verification is unknown. A designated test inbox and explicit permission to send are required. No staging URL, workflow, or access is configured.
- [x] 2026-12-09 auth component tests cover session loading, `/api/auth/me` restoration, session expiration, login validation, request failure, and successful login navigation. No dependencies were added.
- [x] 2026-12-09 regressions: backend 41 passed; frontend 21 passed; frontend lint and production build passed.
- [x] 2026-12-09 isolated live Atlas acceptance used only `MONGODB_TEST_URI` and confirmed `marketpulse_crud_test`; scoped company/contact/lead/campaign/account/task/notification workflows, role denial, database rollback, DB-authenticated Socket.IO notification delivery/revocation, compound notification and dedupe indexes, and exact-ID cleanup passed. One initial archive check correctly returned a dependency conflict while the campaign target existed; removing that target first allowed archival.
- [x] 2026-12-09 read-only execution plans selected `userId_1_createdAt_-1`, `dueDate_1`, and `dedupeKey_1`. Ten real query samples had client-observed median latencies of 18.822 ms (notification list), 15.759 ms (due-task range), and 14.502 ms (dedupe lookup); due-task and dedupe datasets were empty.
- [ ] Full browser acceptance requested in the recovery plan was not rerun in this session. The 2026-12-08 browser run covered scoped CRUD and role checks; registration, login, dashboard, notification UI, logout/expiry, and responsive/error-state coverage is not complete as a single browser pass.
- [x] Fresh registry-backed security audit completed on 2026-12-09 with zero vulnerabilities for backend (147 entries) and frontend (220 entries).
- [ ] Security review is partial. Login/registration return a bearer token in JSON and also set an HttpOnly cookie; decide the intended browser/API token contract before changing compatibility behavior.
- [ ] No connected Vercel/Render project or staging deployment exists yet; hosted state and smoke checks remain unverified.
- [x] 2026-12-10 deployment configuration prepared for Vercel frontend and Render backend. The Vercel and Render account connections are not active; production MongoDB URI and email credentials are still required. Render's free plan sleeps when idle, which pauses Socket.IO and the in-process reminder scheduler.
- [x] 2026-12-10 deployment config verification: frontend lint and production build passed with a temporary reserved HTTPS API origin; Vercel JSON parsed successfully. No live host, API, or database deployment was verified. Render YAML was manually reviewed because no YAML parser is installed.
- [ ] Current production configuration fails validation because `CORS_ORIGIN`, `FRONTEND_URL`, and `EMAIL_API_KEY` are missing. `EMAIL_FROM` is present but provider verification is unknown; the local `MONGODB_URI` targets the development `test` database and must not be deployed.
- [x] 2026-12-09 configuration investigation confirmed `MONGODB_URI` is the unconditional backend startup setting; production additionally enforces Mongo URI syntax, JWT/activity keys of at least 32 characters, HTTPS frontend/CORS origins, and email key/sender. The production validator reports the five current gaps by name; no secret values were printed or changed.
- [x] 2026-12-09 npm registry investigation: initial sandbox calls failed with OS `EACCES`; authorized online audits later completed successfully with zero vulnerabilities (backend 147, frontend 220). No dependency changes were needed.
- [x] 2026-12-09 infrastructure cleanup: removed obsolete provider-specific project references. No application code, package manifests/locks, deployment files, or database settings depend on that provider; global tools and external state were left untouched.
- [x] 2026-12-09 inspection-only security and email assessments added at `docs/security-reliability-assessment.md` and `docs/email-integration-assessment.md`; no application logic or dependencies changed.
- [x] 2026-12-09 repeat local verification: backend 41 passed; frontend 21 passed; frontend lint and production build passed; local API health and Vite returned HTTP 200. API health reported `database: connected`.
- [ ] Complete end-to-end browser workflow coverage remains unverified in one fresh pass; earlier scoped role/CRUD acceptance is historical evidence only.
- [x] Git at start: `main`, HEAD `52a3594a27f64003469129ec63a7bad5f45e0a4e`, clean, local `origin/main` tracking ref showed 0 ahead/0 behind. No commit, push, deployment, or production database writes were made.
- [x] 2026-12-09 final hardening: backend mode validation, admin bootstrap password checks, no-store auth responses, bounded browser/email requests, graceful shutdown, production Vite API URL guard; focused regression suites added.
- [x] 2026-12-09 final verification: backend 51 tests and frontend 22 tests passed; frontend lint/build passed; fresh online audits found 0 vulnerabilities (backend 147, frontend 220). Production-mode startup correctly rejects incomplete local configuration before DB access.
- [x] 2026-12-09 isolated startup check: backend health returned HTTP 200 against the explicitly isolated startup-check database derived from `MONGODB_TEST_URI`; SIGINT shutdown completed. Scheduler reads were denied for the derived database name, so this verifies startup/health/shutdown only, not scheduled reminders.
- [ ] Production remains not ready: required production configuration is incomplete, no staging/hosting target exists, no full browser pass was run in this hardening task, and email delivery/provider verification remains untested.
- [x] Final hardening decisions: `npm start` is production-only; `npm run dev` resolves local development; frontend production builds require a non-local HTTPS `VITE_API_URL`; keep bearer token compatibility while auth responses use `Cache-Control: no-store`.
- [x] 2026-12-09 project cleanup: removed the temporary presentation guide and deleted only verified fictional presentation record IDs from `marketpulse_crud_test` (4 companies, 4 contacts, 4 leads, 2 campaigns, 2 campaign-account links, 3 tasks, 4 notifications). Preserved two users, five older notifications, all nine collections, and indexes; exact-ID absence was verified after reconnecting.
- [x] 2026-12-09 final isolated API health check: started the backend on an ephemeral local port with automatic index creation disabled and `MONGODB_TEST_URI` selected; `/api/health` returned HTTP 200/database connected and the server was shut down cleanly.
- [x] 2026-12-09 added and ran `backend/utils/seedDemoData.js` against the configured `MONGODB_URI` database `test`: exact-ID read-only verification confirmed 10 companies, 12 contacts, 12 leads, 4 campaigns, 8 campaign targets, 12 tasks, 12 activities, and 6 notifications. The seed is insert-only, refuses production and any database other than `test`, uses existing active users, and creates no demo credentials.
- The detailed task register and verification criteria are in `docs/production-readiness-register.md`.

## Decisions & Conventions
- Deploy the Vite frontend from `frontend/` on Vercel and the persistent Express/Socket.IO backend from `backend/` on Render. Keep provider secrets in their secret stores, never in `vercel.json`, `render.yaml`, or Git.
- Use only a dedicated production MongoDB URI in Render. Never deploy the local `.env` URI for database `test` or the isolated `MONGODB_TEST_URI`.
- Backend uses CommonJS. `backend/app.js` owns the sole server-process `mongoose.connect()` call and reads `MONGODB_URI`; do not add a connection manager or test-only database framework.
- `backend/server.js` must await MongoDB success before opening listeners; failed connection ends startup with an error.
- Mongoose models remain in `backend/models/`; controllers own CRUD logic and routes retain existing auth/role middleware.
- Retain database availability middleware for a connection lost after startup. The admin seed CLI uses the same connection method in its own process.
- `trustedProxyConfig.js` and `validateProductionEnvironment.js` serve proxy security and general production checks; they are not MongoDB connection managers.
- The application URI's database target is not a test target and must never be used for acceptance writes. The separately configured `MONGODB_TEST_URI` targets `marketpulse_crud_test`; live test writes require verifying that exact database before each test run.
- Live acceptance uses existing routes/controllers/models and temporary inline scripts; do not add a MongoDB test framework, connection abstraction, or configuration file. Clean only IDs created by the run; never drop a database or collection.
- `backend/utils/seedDemoData.js` is an explicit local demo-data operation. It uses only `MONGODB_URI`, requires development mode and the resolved database name `test`, inserts deterministic IDs with `$setOnInsert`, and assigns records to existing active users; it never creates fixed-credential demo accounts or deletes/overwrites records.
- Never print, overwrite, or commit `backend/.env`, passwords, tokens, or connection URIs. When a user authorizes local environment use, parse only the required URI in memory and display sanitized connection metadata.

## Known Issues
- The previous real HTTP 503 remains unexplained; no historical request or connection logs exist. Browser acceptance in this session was not rerun.
- Atlas acceptance now has fresh scoped CRUD and authorization evidence. Query-plan data was small: the due-task and dedupe queries returned no rows. Reported timings are client-observed and do not establish production-scale performance. B07 mock call counts remain non-latency evidence.
- Live Resend verification needs `EMAIL_API_KEY`, a provider-verified `EMAIL_FROM`, HTTPS `FRONTEND_URL`, a designated test inbox, and explicit permission to send. Staging verification needs an authorized staging URL and access.







F01-F09 phase notes below this point record their historical state at the end of each phase. For current behavior and integration rules, the F10/F11 notes above take precedence.

## F09 Recovery Notes
- Campaign list/detail routes replace the campaign placeholder. Demo campaign and account data use existing campaign schema fields and stable company IDs; all changes reset on reload.
- F08 demo scores now derive from the fictional activity records using `frontend/src/utils/leadUtils.js`; backend scoring remains the production source of truth.
- F09 browser checks covered CRUD, filtering, pagination, date validation, account relations/status, route details, and sample score values. Lint/build and responsive checks are recorded in README.
- F09 itself made no database connection. A later 2026-12-05 Atlas ping and API health check confirmed connectivity; this does not verify all backend features.



## B04 Progress Addendum (historical state before 2026-12-09)
- [x] API bearer-token and session-cookie authentication tests pass; notification-write failure is simulated to confirm the transaction abort path does not publish events.
- [ ] Real replica-set rollback, Mongo persistence, DB-backed Socket.IO, and browser-to-API acceptance were not reverified; the database-writing acceptance suite has been removed.



## B06 Progress Addendum (historical state before 2026-12-09)
- [x] Backend performance review removed the task reminder scheduler's per-task notification existence read and added a compound `{ userId: 1, createdAt: -1 }` notification index. Regression coverage passes; backend suite: 40 passed, 0 failed, 1 guarded Atlas test skipped.
- [ ] Query-plan/latency measurements and Atlas index-build verification were not run; no measured performance gain is claimed. Existing task summary queries were retained.
- Decisions: notification list reads filter on `userId` and sort by `createdAt` descending, so keep the compound index. Task due reminders use the unique `dedupeKey` index for idempotency instead of a preliminary read per task.
