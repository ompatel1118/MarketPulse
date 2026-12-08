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
│   ├── config/         (db.js)
│   ├── models/         (User.js, Company.js, Contact.js, Lead.js, Activity.js, Campaign.js, CampaignAccount.js, Task.js, Notification.js)
│   ├── controllers/    (authController.js, companyController.js, contactController.js, leadController.js, activityController.js, campaignController.js, taskController.js, notificationController.js, userController.js, analyticsController.js)
│   ├── routes/         (authRoutes.js, companyRoutes.js, contactRoutes.js, leadRoutes.js, activityRoutes.js, campaignRoutes.js, taskRoutes.js, notificationRoutes.js, userRoutes.js, analyticsRoutes.js)
│   ├── middleware/     (errorHandler.js, authMiddleware.js, activityIngestionGuard.js, databaseAvailability.js)
│   ├── services/      (emailService.js, intentScoreService.js, notificationService.js, socketServer.js)
│   ├── utils/          (generateToken.js, seedAdmin.js, seedDemo.js)
│   ├── tests/          (API/auth, activity-ingestion, Socket.IO, modules/tasks, intent-score, pagination, rate-limit, email, environment, demo-seed, and Mongo test-guard suites)
│   ├── app.js
│   ├── server.js
│   ├── package.json
│   ├── .env            (never commit)
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/ (shared UI, auth/PasswordField.jsx, companies/CompanyForm.jsx, contacts/ContactForm.jsx, leads/LeadForm.jsx, campaigns/CampaignForm.jsx, dashboard/ (MetricCard, DashboardCharts, HighIntentCompanies, RecentActivity), Icon.jsx, Modal.jsx, Table.jsx, Dropdown.jsx, Toast.jsx)
│   │   ├── context/ (AuthContext.jsx, authContext.js, useAuth.js)
│   │   ├── hooks/
│   │   ├── layouts/ (AppLayout.jsx, AuthLayout.jsx, SalesDataLayout.jsx, CompanyManagementLayout.jsx, ContactManagementLayout.jsx, LeadManagementLayout.jsx, CampaignManagementLayout.jsx, Sidebar.jsx, Topbar.jsx)
│   │   ├── pages/ (DashboardPage.jsx, CompaniesPage.jsx, CompanyDetailPage.jsx, ContactsPage.jsx, ContactDetailPage.jsx, LeadsPage.jsx, LeadDetailPage.jsx, CampaignsPage.jsx, CampaignDetailPage.jsx, auth/LoginPage.jsx, auth/RegisterPage.jsx, auth/ForgotPasswordPage.jsx, FoundationPage.jsx, ModulePlaceholder.jsx, NotFoundPage.jsx)
│   │   ├── routes/ (AppRoutes.jsx, navigation.js)
│   │   ├── services/ (api.js, collectionApi.js, socket.js)
│   │   ├── data/ (dashboardData.js, companiesData.js, contactsData.js, leadsData.js, leadOptions.js, campaignsData.js, campaignOptions.js; clearly illustrative values only)
│   │   ├── styles/ (tokens.css)
│   │   └── utils/ (classNames.js, authValidation.js, companyUtils.js, contactUtils.js, leadUtils.js, campaignUtils.js)
│   ├── package.json
│   └── vite.config.js
├── docs/
│   ├── architecture.md
│   ├── database-design.md
│   ├── development-plan.md
│   ├── decisions.md
│   └── tasks/
├── .github/
│   └── copilot-instructions.md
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
- [x] Milestone 0: Setup (folders, git, README, AGENTS.md)
- [x] Milestone 1: Planning, DB design, ER diagram, and development-plan documentation
- [x] Milestone 2: Frontend setup, F01 foundation, F02 design system, F03 shell, F05 dashboard, F06 Companies UI, F07 Contacts UI, F08 Leads UI, and F09 Campaigns UI (Edge desktop/tablet/mobile checks; lint and build pass)
- [x] Frontend F04: Auth preview routes and local validation (Edge checks at desktop/tablet/mobile; current lint is clean)
- [x] Frontend F05: Dashboard UI and regression checks (illustrative metrics/charts/table/activity; no API calls; chart bundle lazy-loaded)
- [x] Frontend F06: Companies UI and local CRUD preview (Edge regression, lint, and build pass)
- [x] Frontend F07: Contacts UI and previous-issue review (shared company/contact demo state, Edge regression, lint, and build pass)
- [x] Frontend F08: Leads UI and previous-issue recovery (company/contact references, local validation and CRUD, responsive Edge regression, lint, and build pass)
- [x] Frontend F09: Campaign management UI and previous-issue recovery (local campaign/account workflows, campaign details, calculated illustrative lead scores, responsive Edge review, lint, and build pass)
- [x] Milestone 3: Backend setup (database connection and Express entry files created)
- [x] Milestone 4: Auth & roles (JWT and auth routes implemented)
- [x] Registration issue: API field mapping is covered by tests; Atlas URI and live API connection now work.
- [x] Registration verified against Atlas: `/api/health` reported connected; a test `sales_rep` account registered and login succeeded.
- [x] F10 core implementation: API-backed sales modules, auth, dashboard, Tasks, Analytics, Notifications, and Settings; automated tests added and passing.
- [x] F10/F11 isolated MongoDB acceptance suite: CRUD persistence, relationships, scoring, task flow, analytics, settings, notifications, and representative role checks.
- [ ] F11 final acceptance: responsive browser review, production email provider configuration, deployment target smoke test, and release verification.
- [x] Milestone 5: Contacts, Leads, Activities, Scoring, Campaigns (implemented; API flows and official scoring weights covered by tests)
- [x] Milestone 6: Dashboard, Tasks, Notifications, Socket.IO (implemented; core controllers and task/notification flows tested)
- [ ] Milestone 7: Testing & Deployment
- [x] B02 activity ingestion: object-body validation, 16 KiB request cap, 300/IP/minute process-local throttle, and MongoDB transaction for activity/score/optional lead/notification writes. Backend suite 35 passed/1 integration skipped; frontend tests 8 passed. Atlas transaction acceptance remains unverified.
- [x] B04 focused checks: backend 38 passed/1 guarded Atlas test skipped; API bearer and session-cookie auth, simulated transaction abort/no-publish, activity boundaries, role-permission unit checks, and trusted-proxy tests pass.
- [ ] B04 live acceptance: dedicated test URI/user, disposable database, and drop opt-in are absent. The attached Atlas account matches the project username/host; full CRUD/persistence, four-role, database-backed Socket.IO, and browser workflows remain unrun.
- [x] B05 prerequisite audit: rechecked shell/backend test settings and attached Atlas metadata without printing secrets; guarded integration test safely skipped.
- [ ] B05 real Atlas/browser acceptance remains blocked: no dedicated URI, distinct test user, matching disposable DB name, or drop opt-in.
- Recommended next milestone: B06 - run isolated CRUD/role, transaction, database-backed Socket.IO, and browser acceptance after dedicated disposable credentials are configured.
- Documentation restructuring completed.

## Decisions & Conventions
- Backend uses CommonJS (`require`), not ES modules.
- `MONGODB_URI` is the preferred database variable; `MONGO_URI` is retained only as a compatibility fallback.
- Local frontend CORS allows Vite origins and may be extended through `CORS_ORIGIN`.
- Passwords use `select: false` so they are not returned in API responses.
- The backend entry point is `backend/server.js`; use `npm start` for Node.js or `npm run dev` for Nodemon.
- Environment secrets are stored in `backend/.env`; use `backend/.env.example` as the safe template.
- Mongoose models use CommonJS exports and belong in `backend/models/`.
- All Mongoose models use timestamps and ObjectId references are used for model relationships.
- API errors use centralized JSON handling in `backend/middleware/errorHandler.js`.
- Public registration always assigns the `sales_rep` role; role changes require admin logic.
- Protected routes use `Authorization: Bearer <token>` and role checks use `authorize(...roles)`.
- API health is registered before database availability middleware; database-dependent API routes return HTTP 503 while Mongoose is disconnected or connecting. Mongoose buffering/network failures are mapped to a safe 503 message.
- VS Code Copilot project-wide guidance lives in `.github/copilot-instructions.md`.
- Frontend styling uses Tailwind CSS 4 plus shared CSS tokens in `frontend/src/styles/tokens.css`.
- The MarketPulse icon set uses the shared inline SVG component in `frontend/src/components/Icon.jsx`; no icon package is installed.
- Component preview data must be labeled as illustrative and must not imply live records or metrics.
- F01 keeps API, auth, and Socket.IO modules dormant; the active workspace shell does not make backend requests.
- `frontend/src/routes/navigation.js` is the source for sidebar groups and route labels. Add planned pages through `AppRoutes.jsx` and reuse `ModulePlaceholder.jsx` until a page is implemented.
- `AppLayout.jsx` owns desktop collapse and mobile drawer state; `Sidebar.jsx` renders grouped navigation; `Topbar.jsx` renders breadcrumbs, visual-only search, notifications access, and the preview profile menu.
- The `/design-system` route preserves the F02 showcase. Dashboard, Companies, Contacts, Leads, Campaigns, Tasks, Analytics, Notifications, and Settings use backend APIs. `SalesDataLayout.jsx` owns fetched collection state and API CRUD; never silently fall back to illustrative data on API failure. Topbar global search remains a preview.
- F02 browser verification was completed with headless Microsoft Edge at 1440px, 900px, and 390px viewport widths. The checks covered no page-level horizontal overflow, sidebar navigation, dropdown and modal keyboard behavior, focus handling, pagination examples, and unknown routes. One duplicate desktop toggle found during review was fixed.
- Auth screens live in `frontend/src/pages/auth/` and share `AuthLayout.jsx` and `components/auth/PasswordField.jsx`; auth routes are declared before the `AppLayout` route group in `AppRoutes.jsx`.
- Keep F04 form validation local in `utils/authValidation.js`, associate labels and field errors with their controls, and say clearly that valid submissions do not perform account actions. Do not connect forms to `AuthContext` or Axios until auth integration is authorized and registration field mapping (`name` versus first/last/company) is decided. Never store a password or imply that a reset email was sent in an unconnected preview.
- F04 browser verification used headless Microsoft Edge at 1440px, 900px, and 390px. Login, registration, recovery validation, password toggle/mismatch, terms, responsive overflow, workspace navigation, modal/dropdown keyboard close, and unknown routes were checked. No automated frontend test script is configured.
- `DashboardPage.jsx` composes dashboard feature components; `data/dashboardData.js` is the single source for illustrative values. Keep demo values labelled and never mix them with API responses.
- Dashboard charts use the installed Recharts package in a lazily loaded module. Keep a fixed-height responsive chart container, provide a text description for screen readers, use token colors, and turn off entrance animation unless a real interaction needs it.
- Only include dashboard controls that update local demo state or navigate to an existing route. Do not add refresh, export, or filters that imply a backend action.
- `Table` owns its horizontally scrollable wrapper and empty state. Keep dashboard table columns semantic and allow the wrapper to scroll at narrow widths rather than expanding the page.
- The Fast Refresh issue was fixed in F05 by keeping the React context object in `context/authContext.js`, the hook in `context/useAuth.js`, and the provider component in `context/AuthContext.jsx`.
- F05 Edge regression covered all dashboard breakpoints, chart rendering and tooltip/range interaction, table scrolling, navigation, F01/F02 showcase dropdown/modal Escape handling, F03 placeholders/mobile navigation, and F04 form layout/validation. Browser console was clear. Automated frontend tests remain unconfigured.
- F06 `/companies` and `/companies/:companyId` are frontend-only local illustrative experiences. `SalesDataLayout.jsx` now owns the shared in-memory company/contact lists across nested routes; `companiesData.js` holds sample companies; `companyUtils.js` handles company filtering, sorting, pagination, and form validation. Add/edit/delete reset on full reload and must not be described as persistent or API-backed.
- F06 reuses shared components and adds `components/companies/CompanyForm.jsx`, `pages/CompaniesPage.jsx`, and `pages/CompanyDetailPage.jsx`. `Table.jsx` supports an optional accessible caption. Keep `.example` demo websites fictional and all sample company data clearly labeled.
- F06 regression verification: lint/build pass; manual browser checks covered add validation and save, edit, detail/back state, search, filters, sorting, pagination, and desktop/tablet/mobile overflow. F01-F05 regression routes were revisited; no browser console errors were reported. No automated frontend test runner is configured.
- F07 `/contacts` and `/contacts/:contactId` use reusable `ContactForm.jsx`, `contactsData.js`, and `contactUtils.js`. Each contact stores a `companyId`; resolve the current company name through the shared `SalesDataLayout` state, and use a readable fallback when an ID is unavailable. Do not duplicate company-name strings as the relationship key.
- `SalesDataLayout.jsx` is the in-memory owner for both company and contact CRUD. `CompanyManagementLayout.jsx` and `ContactManagementLayout.jsx` pass the parent context through to their list/detail routes. Company detail derives its contact list by matching `companyId`, so local contact changes are visible in both views; deleting a company intentionally leaves contacts with an unavailable-company fallback.
- Contact form validation requires first/last name, job title, email, company, location, and status; validate email format and validate phone only when supplied. Phone is optional. Keep all contact names, phone numbers, addresses, and interactions fictional and visibly illustrative. Contact and company changes reset on full reload; no API, MongoDB, auth, or Socket.IO calls are active.
- F07 browser verification covered contact create/edit/delete, required and email validation, search, company/status/location filters, sorting, pagination, company/contact detail navigation, desktop/tablet/mobile overflow, and shared relationship updates. After moving company state to the shared parent, Companies add/edit/detail/delete and cancel behavior were rerun; newly added companies appeared in the contact form selector. Dashboard charts/range, auth routes/validation/password visibility, design-system keyboard behavior, mobile drawer Escape, and not-found routing were revisited. No browser console errors, failed local requests, or `/api/` requests were recorded. `npm run lint` and `npm run build` pass; there is no automated test runner.
- F08 `/leads` and `/leads/:leadId` use `LeadForm.jsx`, `leadsData.js`, `leadOptions.js`, and `leadUtils.js`. Leads reference shared companies and contacts by stable IDs. Require a contact from the selected company, clear mismatched contact details when the company changes, and show a fallback if a related record is unavailable.
- `SalesDataLayout.jsx` owns in-memory lead state alongside companies and contacts. Lead CRUD and status history update locally and reset on full reload. Keep sample leads, activity, scores, values, names, and assignments labeled illustrative. Use fixed sample scores only; do not calculate or update scores from frontend activity. Intent-score calculation remains a backend responsibility.
- F08 browser verification covered invalid and valid lead form submissions, company/contact association, local create/edit/delete/status update/detail history, modal Escape, no API requests, and desktop/tablet/mobile dimensions with contained table scrolling. F01-F07 routes were revisited; `npm run lint` and `npm run build` pass. There is no automated test runner.
- F09 carry-forward notes are historical. F10 wired authentication, workspace APIs, tasks, analytics, notifications, settings, and added Node built-in test suites for both packages. Production password-reset delivery needs provider configuration. Frontend socket `ws` is held at compatible patched 8.23.x through npm overrides.

## Known Issues
- On 2026-12-07, the Atlas-generated URI passed a ping and was copied into ignored `backend/.env`; `/api/health` returned HTTP 200 with `database: connected`, and a dummy `sales_rep` registered and logged in through the API. Its generated password is stored only in ignored `backend/.env`. Startup retries transient database connection failures.
- The opt-in MongoDB integration suite passed against a disposable `marketpulse_f11_test_*` database and confirmed cleanup; standard backend unit/API tests still mock Mongoose. Do not run destructive test flows against the Atlas project database.
- Production password-reset delivery remains unverified until email-provider configuration is supplied. Development mode exposes a development-only reset URL in the response for local testing.
- F10 browser verification at 1440px, 900px, and 390px was not available in the current environment; do not claim it was performed. npm lint/build and automated tests are the current verified frontend checks.
- `backend/tests/mongoAcceptance.test.js` is opt-in and may drop only a database explicitly named `marketpulse_f11_test_*` (maximum 38 bytes) when `MONGODB_TEST_ALLOW_DROP=1`; use a separate test database/user, never the project database. It verifies persistence through an in-process Express server.
- `npm run test:integration` in `backend/` requires `MONGODB_TEST_URI`, `MONGODB_TEST_DB`, `MONGODB_TEST_ALLOW_DROP=1`, `JWT_SECRET`, and `ACTIVITY_INGESTION_KEY`. Normal `npm test` skips this integration suite unless all safety variables are set.
- F11 isolated database suite passed 1 test; regular backend tests passed 15 with the opt-in test skipped; frontend tests passed 5; lint/build passed; npm audits reported zero vulnerabilities. Project database checks were read-only.
- Production deployment requires HTTPS, exact production CORS/FRONTEND_URL, a least-privilege MongoDB user, `VITE_API_URL` at build time, and email-provider configuration before reset delivery can be accepted.

F01-F09 phase notes below this point record their historical state at the end of each phase. For current behavior and integration rules, the F10/F11 notes above take precedence.

## F09 Recovery Notes
- Campaign list/detail routes replace the campaign placeholder. Demo campaign and account data use existing campaign schema fields and stable company IDs; all changes reset on reload.
- F08 demo scores now derive from the fictional activity records using `frontend/src/utils/leadUtils.js`; backend scoring remains the production source of truth.
- F09 browser checks covered CRUD, filtering, pagination, date validation, account relations/status, route details, and sample score values. Lint/build and responsive checks are recorded in README.
- F09 itself made no database connection. A later 2026-12-05 Atlas ping and API health check confirmed connectivity; this does not verify all backend features.

## B03 Progress Addendum
- [x] Live local Socket.IO auth/room test passes with mocked user lookup; Atlas-backed delivery remains unverified.
- [ ] Isolated Atlas CRUD/four-role and authenticated browser-to-API acceptance await a dedicated URI, exact `marketpulse_f11_test_<16 lowercase hex>` database, and `MONGODB_TEST_ALLOW_DROP=1`.
- [ ] Live Resend and authorized deployment checks await provider credentials and a selected hosting target. Fresh npm audits await registry connectivity.

## B04 Progress Addendum
- [x] API bearer-token and session-cookie authentication tests pass; notification-write failure is simulated to confirm the transaction abort path does not publish events.
- [ ] Real replica-set rollback, Mongo persistence, four-role CRUD, DB-backed Socket.IO, and browser-to-API acceptance remain blocked by the missing dedicated URI/user/database/drop opt-in.

## B05 Progress Addendum
- [x] Rechecked Atlas test prerequisites without displaying secret values; the provided Atlas URI matches the project username/host and is not an eligible disposable test connection.
- [ ] Real Atlas persistence/rollback, four-role acceptance, database-backed Socket.IO, and authenticated browser workflows remain unrun until a separate test user/database/drop opt-in is supplied.

## B06 Progress Addendum
- [x] Backend performance review removed the task reminder scheduler's per-task notification existence read and added a compound `{ userId: 1, createdAt: -1 }` notification index. Regression coverage passes; backend suite: 40 passed, 0 failed, 1 guarded Atlas test skipped.
- [ ] Query-plan/latency measurements and Atlas index-build verification were not run; no measured performance gain is claimed. Existing task summary queries were retained.
- Decisions: notification list reads filter on `userId` and sort by `createdAt` descending, so keep the compound index. Task due reminders use the unique `dedupeKey` index for idempotency instead of a preliminary read per task.

## B07 Progress Addendum
- [x] Due-task reminders now project only `_id`, `assignedTo`, `title`, and `dueDate`, then check existing dedupe keys in batches capped at 500. Regression tests cover repeats, exact due-date changes, and unique-key race recovery.
- [x] Safe mock measurement: 501 tasks over three runs made 3 task queries, 6 batched notification-key lookups, 502 recipient lookups/creates, and 0 normal-path duplicate-key reads. This does not measure MongoDB latency.
- [x] Backend suite: 41 passed, 0 failed, 1 guarded Atlas integration test skipped; `git diff --check` passes.
- [ ] Live notification query plan, actual compound-index build, and database timing remain blocked until a dedicated disposable Atlas URI/user/database and explicit drop opt-in are available. Never use the project database for destructive tests.
- [ ] Carry these live Atlas checks into B08; no other backend query/index changes were justified without query-plan evidence.

## B08 Progress Addendum
- [x] Checked test-setting presence without displaying values: `MONGODB_TEST_URI`, `MONGODB_TEST_DB`, and `MONGODB_TEST_ALLOW_DROP` are absent from shell and `backend/.env`; no isolated test user can be verified without the URI.
- [x] Added and ran a guard regression that rejects missing Atlas credentials before connection setup. Backend suite: 42 passed, 0 failed, 1 guarded Atlas test skipped; `git diff --check` passes.
- [ ] Live compound-index verification, `explain()` plans, and MongoDB timings remain blocked. No project DB connection or destructive operation was attempted.
- [ ] Carry B06/B07 live index, query-plan, and timing checks into B09; compare real results with the B07 mock call counts only when an isolated database is available.

## B09 Progress Addendum
- [ ] Live index, notification-list/reminder `explain()` plans, and MongoDB timings remain blocked: all three `MONGODB_TEST_*` settings are absent and no isolated test user can be verified. No database connection or destructive operation was attempted.
- [x] Safe prerequisite and notification mock tests passed 4/4; schema declaration is verified only at the Mongoose level. `git diff --check` passes.
- [ ] Carry live verification to B10 after dedicated disposable Atlas URI/user/database and explicit drop opt-in are supplied. Compare actual timings with B07 mock call counts; do not claim a speedup without measurements.

## B10 Progress Addendum
- [ ] Live Atlas checks remain blocked: `MONGODB_TEST_URI`, `MONGODB_TEST_DB`, `MONGODB_TEST_ALLOW_DROP`, and `ACTIVITY_INGESTION_KEY` are absent from shell and `backend/.env`; `JWT_SECRET` is present only in local `backend/.env`. No MongoDB connection or destructive action was attempted.
- [x] Safe prerequisite and notification regression tests passed 4/4. Mongoose declares the compound notification index; its live existence is unverified.
- [ ] Local test setup requires a separate least-privilege Atlas user, exact disposable DB name `marketpulse_f11_test_<16 lowercase hex>`, explicit drop opt-in, and local `JWT_SECRET`/`ACTIVITY_INGESTION_KEY`. Use the README PowerShell instructions; never commit or disclose the URI.
- [ ] Carry live index inspection, query plans, timings, and comparison with B07's mock measurements into B11. No project database may be used for destructive checks.

## B11 Progress Addendum
- [ ] Live Atlas checks remain blocked: no test URI, DB name, drop opt-in, or `ACTIVITY_INGESTION_KEY`; `JWT_SECRET` is present only in local `backend/.env`. No MongoDB connection was attempted.
- [x] Readiness review found the committed guard test depended on untracked `backend/config/mongoTestConfig.js`; B11 tracks that existing guard module so clean checkouts can load the test.
- [x] Backend suite: 42 passed, 0 failed, 1 guarded Atlas test skipped; `git diff --check` passes. No live performance result is claimed.
- [ ] Carry index, query-plan, actual timing, and B07 comparison work into B12 when the isolated database prerequisites are present. Keep B01?B05 parked.

## B12 Progress Addendum
- [x] Reviewed notification batching, schema index declaration, regression coverage, integration guard and clean-checkout dependency. Tracked `backend/config/mongoTestConfig.js` is present in the B11 commit.
- [x] Fixed legacy reminder deduplication compatibility: recent date-only keys from the earlier reminder format are recognized for 24 hours; new keys continue to include the exact due timestamp. Tests cover recent and stale legacy records.
- [x] Focused notification/guard tests: 5 passed. Full backend suite: 43 passed, 0 failed, 1 guarded Atlas test skipped. `git diff --check` passed.
- [ ] Live Atlas checks remain blocked: `MONGODB_TEST_URI`, `MONGODB_TEST_DB`, `MONGODB_TEST_ALLOW_DROP=1`, and `ACTIVITY_INGESTION_KEY` are absent; `JWT_SECRET` is present only in local `backend/.env`. No DB connection was made.
- [ ] Live index verification, `explain()` plans, measured timings and B07 comparison remain unverified. Schema declaration and mock call counts do not establish live MongoDB performance.
- External requirements: dedicated disposable Atlas test user/database and opt-in; Resend key, verified sender, and production HTTPS frontend URL; npm registry access for fresh audits; and an authorized deployment target. Keep B01�B05 parked; no additional milestone is needed solely to carry these blockers.

## B12 Progress Addendum
- [x] Reminder matching remains bounded to 500 tasks and at most 1,500 candidate keys per batch (exact key plus two legacy date keys).
- [x] Reviewed notification batching, schema index declaration, regression coverage, integration guard and clean-checkout dependency. Tracked `backend/config/mongoTestConfig.js` is present in the B11 commit.
- [x] Fixed legacy reminder deduplication compatibility: recent date-only keys from the earlier reminder format are recognized for 24 hours; new keys continue to include the exact due timestamp. Tests cover recent and stale legacy records.
- [x] Focused notification/guard tests: 5 passed. Full backend suite: 43 passed, 0 failed, 1 guarded Atlas test skipped. `git diff --check` passed.
- [ ] Live Atlas checks remain blocked: `MONGODB_TEST_URI`, `MONGODB_TEST_DB`, `MONGODB_TEST_ALLOW_DROP=1`, and `ACTIVITY_INGESTION_KEY` are absent; `JWT_SECRET` is present only in local `backend/.env`. No DB connection was made.
- [ ] Live index verification, `explain()` plans, measured timings and B07 comparison remain unverified. Schema declaration and mock call counts do not establish live MongoDB performance.
- External requirements: dedicated disposable Atlas test user/database and opt-in; Resend key, verified sender, and production HTTPS frontend URL; npm registry access for fresh audits; and an authorized deployment target. Keep B01�B05 parked; no additional milestone is needed solely to carry these blockers.
