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
│   ├── config/         (db.js, mongoTestConfig.js, validateProductionEnvironment.js, demoSeedConfig.js, trustedProxyConfig.js)
│   ├── models/         (User.js, Company.js, Contact.js, Lead.js, Activity.js, Campaign.js, CampaignAccount.js, Task.js, Notification.js)
│   ├── controllers/    (authController.js, companyController.js, contactController.js, leadController.js, activityController.js, campaignController.js, taskController.js, notificationController.js, userController.js, analyticsController.js)
│   ├── routes/         (authRoutes.js, companyRoutes.js, contactRoutes.js, leadRoutes.js, activityRoutes.js, campaignRoutes.js, taskRoutes.js, notificationRoutes.js, userRoutes.js, analyticsRoutes.js)
│   ├── middleware/     (errorHandler.js, authMiddleware.js, authRateLimit.js, activityIngestionGuard.js, requireObjectBody.js, databaseAvailability.js)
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
│   │   ├── components/ (shared UI, GlobalSearch.jsx, auth/PasswordField.jsx, companies/CompanyForm.jsx, contacts/ContactForm.jsx, leads/LeadForm.jsx, campaigns/CampaignForm.jsx, dashboard/ (MetricCard, DashboardCharts, HighIntentCompanies, RecentActivity), Icon.jsx, Modal.jsx, Table.jsx, Dropdown.jsx, Toast.jsx)
│   │   ├── context/ (AuthContext.jsx, authContext.js, useAuth.js)
│   │   ├── hooks/
│   │   ├── layouts/ (AppLayout.jsx, AuthLayout.jsx, SalesDataLayout.jsx, CompanyManagementLayout.jsx, ContactManagementLayout.jsx, LeadManagementLayout.jsx, CampaignManagementLayout.jsx, Sidebar.jsx, Topbar.jsx)
│   │   ├── pages/ (DashboardPage.jsx, CompaniesPage.jsx, CompanyDetailPage.jsx, ContactsPage.jsx, ContactDetailPage.jsx, LeadsPage.jsx, LeadDetailPage.jsx, CampaignsPage.jsx, CampaignDetailPage.jsx, auth/LoginPage.jsx, auth/RegisterPage.jsx, auth/ForgotPasswordPage.jsx, FoundationPage.jsx, ModulePlaceholder.jsx, NotFoundPage.jsx)
│   │   ├── routes/ (AppRoutes.jsx, navigation.js)
│   │   ├── services/ (api.js, collectionApi.js, globalSearch.js, socket.js)
│   │   ├── tests/ (domain validation, workspace search, and jsdom React component regressions)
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
- [ ] F11 final acceptance: responsive browser review passed at 1440px, 900px, and 390px; mobile auth overflow fixed. Provider-mocked reset security/error tests and production environment validation pass. The full backend suite passed 23 with the isolated test skipped. Still requires the isolated four-role matrix run, live email delivery, network access for a fresh audit, and an authorized deployment target smoke test.
- [x] F12 production hardening: demo seeding refuses production; auth routes are throttled; malformed auth bodies and excessive Mongo offsets fail with 400; proxy trust is opt-in and allowlisted; frontend failure states avoid false zero/empty results. Backend 32 passed/1 isolated Mongo test skipped; focused limiter/proxy/production tests 7 passed; final Edge failure-state checks passed at 1440×1000 and 390×844. Shared rate-limit storage remains required before horizontal scaling.
- [x] F13 product completion: top-bar search now returns live company, contact, lead, and campaign matches with keyboard navigation, partial-failure handling, and a mobile search control. Frontend tests 8 passed; lint/build passed; desktop keyboard selection and mobile result navigation passed in headless Edge at 1440px and 390px.
- [ ] F14 release readiness: dashboard and analytics clear stale reports on failed refresh; Dashboard now has a Retry action. Headless Edge verified report removal and visible errors at 1440px and 390px. Frontend tests 8 passed; lint/build/diff check passed. Release remains blocked by missing isolated Atlas settings, Resend credentials/sender, npm registry connectivity, and an authorized deployment target.
- [ ] F15 production release: this pass backend tests 32 passed/1 guarded Mongo integration test skipped; frontend tests 8 passed; lint, build, and `git diff --check` passed. Browser evidence from F14 remains applicable; no frontend code changed in this pass. F11 external gates remain blocked because dedicated Atlas test settings, Resend sender/key, production URL, and deployment authorization are absent; registry TCP/443 is unavailable.
- Final frontend check: 8 frontend tests, lint, and production build pass. Existing Vite server returned HTTP 200 at `http://localhost:5173/`; the already-running API health returned 200/database connected and unauthenticated `/api/auth/me` returned expected 401 with localhost CORS. Start the frontend with `cd frontend && npm run dev` if stopped. Browser automation was attempted but Chrome/Edge failed during GPU initialization. Authenticated module acceptance through a browser was not performed; do not treat the localhost URL as full demo data availability.
- [x] B01 backend audit: inspected routes/controllers/models, middleware/configuration, tests, package scripts, API compatibility, and release notes. Initial backend suite: 32 passed, 1 isolated Mongo test skipped. Identified activity body validation, ingestion limits, and multi-write consistency gaps.
- [x] B02 activity hardening: activity ingestion requires an object body, caps raw payloads at 16 KiB, and applies a 300/IP/minute per-process limit. Activity, score, optional lead, and notification records use one MongoDB transaction; Socket.IO publication follows commit. Backend suite: 35 passed, 1 guarded Mongo integration skipped; focused activity/task suite: 8 passed; frontend tests: 8 passed. Transaction persistence still requires isolated replica-set Atlas acceptance.
- [x] B03 Socket.IO test: extracted authenticated Socket.IO middleware into `backend/services/socketServer.js`; a live local test verifies invalid, inactive, and stale sessions are rejected, JWT/cookie sessions join only their own rooms, and notifications are delivered only to the matching user room. The test uses mocked User queries; Atlas delivery is not claimed.
- [x] B04 small checks: bearer-token and session-cookie API authentication pass; a simulated notification persistence error aborts the activity request without publishing; activity body/size/rate limits and trusted-proxy tests pass. Database transaction rollback remains unverified without Atlas.
- [ ] B04 database/browser acceptance: test URI, unique disposable DB, and explicit drop opt-in are absent. The attached Atlas credential uses the same username/host as the project URI and is not an eligible test user; no project DB writes were made. Full CRUD/persistence, four-role matrix, DB-backed Socket.IO, and authenticated browser-to-API workflow remain unrun.
- [ ] External release checks: Resend key/sender/frontend URL and a deployment target are absent; fresh npm audits were not retried because registry TCP/443 was previously unavailable. Do not retry until prerequisites exist.
- [x] B05 prerequisite audit: rechecked shell/backend test settings and the attached Atlas credential metadata without printing secrets; guarded integration test safely skipped.
- [ ] B05 real Atlas/browser acceptance remains blocked: no dedicated URI, distinct test user, matching disposable DB name, or drop opt-in.
- [ ] B05 Atlas/browser acceptance remains blocked: no dedicated URI, distinct test user, matching disposable DB name, or drop opt-in. The new MongoDB index has not been built against Atlas.
- Historical recommendation superseded by the final consolidated recovery: B01-B05 are revived for review, with live acceptance blocked on external prerequisites. Do not create another milestone solely to repeat those checks.
- [x] Milestone 5: Contacts, Leads, Activities, Scoring, Campaigns (implemented; API flows and official scoring weights covered by tests)
- [x] Milestone 6: Dashboard, Tasks, Notifications, Socket.IO (implemented; core controllers and task/notification flows tested)
- [ ] Milestone 7: Testing & Deployment
- Documentation restructuring completed.

## Decisions & Conventions
- Backend uses CommonJS (`require`), not ES modules.
- `MONGODB_URI` is the preferred database variable; `MONGO_URI` is retained only as a compatibility fallback.
- Local frontend CORS allows Vite origins and may be extended through `CORS_ORIGIN`.
- Passwords use `select: false` so they are not returned in API responses.
- The backend entry point is `backend/server.js`; use `npm start` for Node.js or `npm run dev` for Nodemon.
- Environment secrets are stored in `backend/.env`; use `backend/.env.example` as the safe template.
- Demo seed data is for development/testing only; `seed:demo` must refuse production even when `DEMO_PASSWORD` is set.
- Public auth throttles are bounded per-process protection; multi-instance deployments need a shared store. Express ignores forwarded IP headers by default; set `TRUST_PROXY_CIDRS` only to the exact reverse-proxy IPs/CIDRs. Never trust arbitrary forwarded headers, wildcard proxies, or broad ranges that include clients.
- `TRUST_PROXY_CIDRS` is an optional comma-separated allowlist of explicit proxy IPs or narrow ranges; IPv4 CIDRs must be /24 or narrower and IPv6 CIDRs /64 or narrower. Leave it empty unless the deployment has known proxies. Configure proxies to replace client-supplied forwarding headers and prevent direct access to the backend.
- Collection pagination validates integer parameters and caps `skip` at 1,000,000 to limit expensive offset queries.
- Frontend component tests run with Node's test runner after `tests/setup.js` initializes jsdom. `tests/componentHarness.js` uses Vite's SSR module loader to import actual JSX modules; tests assert observable DOM behavior and ARIA attributes, not real-browser rendering or screen-reader behavior.
- Socket.IO handshakes must authenticate an active, unexpired JWT/session with the current token version, then join only the server-assigned user-ID room. JWT expiry timers and server-side session revocation disconnect local user sockets. Cross-instance socket revocation needs a shared Socket.IO adapter; auth and activity throttles also need shared storage for multiple instances.
- Auth mutation routes require top-level JSON objects; bodyless protected logout remains supported.
- Mongoose models use CommonJS exports and belong in `backend/models/`.
- All Mongoose models use timestamps and ObjectId references are used for model relationships.
- API errors use centralized JSON handling in `backend/middleware/errorHandler.js`.
- Public registration always assigns the `sales_rep` role; role changes require admin logic.
- Protected routes use `Authorization: Bearer <token>` and role checks use `authorize(...roles)`.
- Production startup validates MongoDB, strong JWT/activity secrets, HTTPS frontend/CORS origins, and reset-email configuration before starting listeners.
- Destructive Mongo acceptance tests require a distinct database user and generated `marketpulse_f11_test_<16 lowercase hex>` name; cleanup may drop only the explicitly selected test database.
- API health is registered before database availability middleware; database-dependent API routes return HTTP 503 while Mongoose is disconnected or connecting. Mongoose buffering/network failures are mapped to a safe 503 message.
- VS Code Copilot project-wide guidance lives in `.github/copilot-instructions.md`.
- Frontend styling uses Tailwind CSS 4 plus shared CSS tokens in `frontend/src/styles/tokens.css`.
- The MarketPulse icon set uses the shared inline SVG component in `frontend/src/components/Icon.jsx`; no icon package is installed.
- Component preview data must be labeled as illustrative and must not imply live records or metrics.
- F01 keeps API, auth, and Socket.IO modules dormant; the active workspace shell does not make backend requests.
- `frontend/src/routes/navigation.js` is the source for sidebar groups and route labels. Add planned pages through `AppRoutes.jsx` and reuse `ModulePlaceholder.jsx` until a page is implemented.
- `AppLayout.jsx` owns desktop collapse and mobile drawer state; `Sidebar.jsx` renders grouped navigation; `Topbar.jsx` renders breadcrumbs, live workspace search, notifications access, and the preview profile menu.
- The `/design-system` route preserves the F02 showcase. Dashboard, Companies, Contacts, Leads, Campaigns, Tasks, Analytics, Notifications, and Settings use backend APIs. `SalesDataLayout.jsx` owns fetched collection state and API CRUD; never silently fall back to illustrative data on API failure. `GlobalSearch.jsx` queries the existing collection APIs and shows partial-search failures rather than hiding unavailable record types.
- Workspace search waits for two characters, requests at most two matches from each existing collection endpoint, aborts stale requests, and links directly to record details. Keep results keyboard-accessible and provide a mobile top-bar toggle; do not add a separate search backend or illustrative matches.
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
- `npm run test:integration` in `backend/` requires a dedicated Atlas URI with a database user separate from the project URI, `MONGODB_TEST_DB=marketpulse_f11_test_<16 lowercase hex chars>` (37 bytes), and `MONGODB_TEST_ALLOW_DROP=1`, plus `JWT_SECRET` and `ACTIVITY_INGESTION_KEY`. It verifies the connected DB name and drops only that named DB. Partial settings fail before connecting; no settings means the suite is skipped.
- Historical F11 baseline: the original isolated database suite passed 1 test; backend tests passed 15 with the opt-in test skipped; frontend tests passed 5; lint/build passed; npm audits reported zero vulnerabilities. These earlier results do not cover the expanded role matrix or current audit status. Project database checks were read-only.
- 2026-12-07 follow-up: backend tests passed 15 with the integration test skipped; frontend tests passed 5; lint/build passed. Four-role allow/deny integration cases were added for company, contact, lead, campaign, and task APIs, but remain unverified because `MONGODB_TEST_URI`, `MONGODB_TEST_DB`, and `MONGODB_TEST_ALLOW_DROP=1` are absent. Only run them against a separately named `marketpulse_f11_test_*` database.
- Chrome headless review of the authenticated dashboard at 1440px, 900px, and 390px found no horizontal overflow. A mobile login overflow was fixed and the corrected 390px document width was verified.
- Final-blocker follow-up: backend suite passed 23, with one DB integration test skipped. Added tests for Resend payload/default endpoint, missing configuration, HTTP/network errors, production response secrecy, reset token expiry/hash/one-use, and production environment validation. Production startup now fails fast unless MongoDB, long signing/ingestion secrets, HTTPS CORS/frontend origins, and email configuration are valid; the startup check rejected the current incomplete local environment before opening a listener. Dedicated unit tests verify these rules and DB drop guards. Browser rendering of the public reset screen succeeded. The integration URI and live email credentials remain unavailable; the live four-role matrix and delivery remain unverified.
- F12 review found demo seeding used a predictable password fallback and could create/reactivate all four role accounts in production. It now refuses production before connecting; seed failures set a nonzero exit code. The production refusal was observed with exit code 1. Backend suite result is recorded in README.
- F12 continuation added bounded per-process auth limits, object-body guards on auth mutations, and a one-million-row max offset shared by list APIs including companies. Frontend notification counts no longer present failed reads as zero; campaign analytics and task-reference failures now provide feedback and retry states. Last checks: backend 30 passed/1 DB integration skipped, frontend 5 passed, lint/build/diff-check passed.
- Per-process rate limits are a single-instance safeguard, not a distributed limit. Before multi-instance deployment, use a shared limiter store and configure trust-proxy CIDRs for the actual host; never trust arbitrary forwarded headers.
- F12 finalization added `backend/config/trustedProxyConfig.js`, which keeps Express proxy trust disabled by default and accepts only explicit IP/CIDR entries. Tests verify forwarded-header spoofing is ignored without a trusted proxy and reject wildcard/named trust settings. Rate limits still use bounded in-memory per-process maps; no shared-store service or dependency exists in the current architecture.
- Final browser review found that failed notification/task reads still displayed zero or caught-up summaries. Those states are now suppressed until successful reads. Campaign analytics failures retain an explicit status and do not render zero metrics. Headless Edge checks used controlled 503 responses at desktop (1440×1000) and mobile (390×844) sizes; all three pages had no document-level horizontal overflow.
- Final environment-presence check confirmed no `MONGODB_TEST_*`, `EMAIL_API_KEY`, `EMAIL_FROM`, or `FRONTEND_URL` values in shell/backend `.env`; no secret values were printed. The `registry.npmjs.org` TCP/443 probe failed, so fresh npm audits were not run. Do not copy forward prior audit success as current status. No hosting target is configured or authorized.
- F13 rechecked these prerequisites without printing values: no `MONGODB_TEST_URI`, `MONGODB_TEST_DB`, `MONGODB_TEST_ALLOW_DROP`, `EMAIL_API_KEY`, `EMAIL_FROM`, `FRONTEND_URL`, or deployment target is configured. The four-role matrix, real email delivery, fresh npm audits, and deployment smoke test remain unverified/unrun.
- Password-reset email code uses Resend by default. Current `backend/.env` has no `EMAIL_API_KEY` or `EMAIL_FROM`; configure a Resend API key, a provider-verified sender address, and production `FRONTEND_URL` before claiming delivery. `EMAIL_API_URL` is optional.
- Fresh backend and frontend `npm audit` attempts failed to reach the npm advisory endpoint; current audit status is unverified (prior zero-vulnerability audits are historical). No hosting target is selected, so deployment was not attempted.
- Production deployment requires HTTPS, exact production CORS/FRONTEND_URL, a least-privilege MongoDB user, `VITE_API_URL` at build time, and email-provider configuration before reset delivery can be accepted.

F01-F09 phase notes below this point record their historical state at the end of each phase. For current behavior and integration rules, the F10/F11 notes above take precedence.

## F09 Recovery Notes
- Campaign list/detail routes replace the campaign placeholder. Demo campaign and account data use existing campaign schema fields and stable company IDs; all changes reset on reload.
- F08 demo scores now derive from the fictional activity records using `frontend/src/utils/leadUtils.js`; backend scoring remains the production source of truth.
- F09 browser checks covered CRUD, filtering, pagination, date validation, account relations/status, route details, and sample score values. Lint/build and responsive checks are recorded in README.
- F09 itself made no database connection. A later 2026-12-05 Atlas ping and API health check confirmed connectivity; this does not verify all backend features.

## B03 Progress Addendum
- [x] Live local Socket.IO auth/room test passes with mocked user lookup; Atlas-backed delivery remains unverified.
- [x] B02 request-boundary checks verify exact 16 KiB acceptance, oversized 413, 300/IP/minute allowance, and 301st-request 429; rate-limit state is process-local and transaction persistence remains mocked.
- [ ] Isolated Atlas CRUD/four-role and authenticated browser-to-API acceptance await a dedicated URI, exact `marketpulse_f11_test_<16 lowercase hex>` database, and `MONGODB_TEST_ALLOW_DROP=1`.
- [ ] Live Resend and authorized deployment checks await provider credentials and a selected hosting target. Fresh npm audits await registry connectivity.

## B04 Progress Addendum
- [x] API bearer-token and session-cookie authentication tests pass; notification-write failure is simulated to confirm the transaction abort path does not publish events.
- [ ] Real replica-set rollback, Mongo persistence, four-role CRUD, DB-backed Socket.IO, and browser-to-API acceptance remain blocked by the missing dedicated URI/user/database/drop opt-in.

## B05 Progress Addendum
- [x] Rechecked test prerequisites without displaying secrets. The attached Atlas URI uses the project username/host; all three `MONGODB_TEST_*` settings are absent from shell and backend `.env`.
- [ ] Guarded real Atlas and authenticated browser acceptance remain unrun. No project database was used.
- [ ] Live Resend, npm audits, and deployment smoke tests remain blocked by missing provider settings, registry connectivity, and hosting authorization.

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
- [ ] Carry B06/B07 live index, query-plan, and timing checks into B09; compare real results with B07 mock call counts only when an isolated database is available.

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
- [ ] Historical B11 handoff: live index/query/timing work remained blocked. The consolidated recovery revives B01-B05; do not use the project database or repeat prerequisite checks without a configuration change.

## B12 Progress Addendum
- [x] Reminder matching remains bounded to 500 tasks and at most 1,500 candidate keys per batch (exact key plus two legacy date keys).
- [x] Reviewed notification batching, schema index declaration, regression coverage, integration guard and clean-checkout dependency. Tracked `backend/config/mongoTestConfig.js` is present in the B11 commit.
- [x] Fixed legacy reminder deduplication compatibility: recent date-only keys from the earlier reminder format are recognized for 24 hours; new keys continue to include the exact due timestamp. Tests cover recent and stale legacy records.
- [x] Focused notification/guard tests: 5 passed. Full backend suite: 43 passed, 0 failed, 1 guarded Atlas test skipped. `git diff --check` passed.
- [ ] Live Atlas checks remain blocked: `MONGODB_TEST_URI`, `MONGODB_TEST_DB`, `MONGODB_TEST_ALLOW_DROP=1`, and `ACTIVITY_INGESTION_KEY` are absent; `JWT_SECRET` is present only in local `backend/.env`. No DB connection was made.
- [ ] Live index verification, `explain()` plans, measured timings and B07 comparison remain unverified. Schema declaration and mock call counts do not establish live MongoDB performance.
- External requirements: dedicated disposable Atlas test user/database and opt-in; Resend key, verified sender, and production HTTPS frontend URL; npm registry access for fresh audits; and an authorized deployment target. The consolidated recovery revives B01-B05 for review but leaves live acceptance blocked; no additional milestone is needed solely to carry these blockers.

## Final Consolidated Recovery Addendum (F01-F15 and B01-B12)
- [x] Reviewed auth/session wiring, route coverage, API mappings, role guards, transaction paths, activity bounds, notification batching, proxy configuration, production validation, and clean-checkout integration guard.
- [x] Rejected client-provided company intent scores; activity ingestion remains the score source. Added regression coverage for create and update.
- [x] Removed an unnecessary sales-rep contact-detail company lookup by including `assignedTo` in the populated company projection; focused authorization test passes.
- [x] Kept that ownership field out of the contact-detail response so the lookup optimization preserves the existing API response shape; focused regression covers authorization and response serialization.
- [x] Connected Socket.IO clients disconnect at JWT expiry and after logout, role/token-version change, or account deactivation. Local socket regressions cover expiry, logout, token-version change, deactivation and cross-user notification isolation; database lookup remains mocked.
- [x] Trusted proxy configuration rejects broad IPv4 prefixes wider than /24 and IPv6 prefixes wider than /64 while accepting explicit proxy addresses and narrower ranges.
- [x] Dashboard, analytics and task refreshes enter loading state before fetching and ignore canceled-request completion, preventing stale content from resurfacing during a refresh.
- [x] Fixed the narrow login layout so the password recovery link is visible on its own row. Headless Edge rendered login screenshots at desktop 1440x1000 and nominal mobile 390x844. Authenticated pages and API workflows were not exercised in the browser.
- [x] Backend suite: 45 passed, 0 failed, 1 guarded Atlas test skipped. Frontend suite: 19 passed, 0 failed, including jsdom component regressions. Frontend lint/build and `git diff --check` passed.
- [x] Fresh backend and frontend `npm audit --json` each reported zero vulnerabilities; registry access was available for this final check.
- [ ] Atlas acceptance remains blocked: `MONGODB_TEST_URI`, exact unique `MONGODB_TEST_DB`, `MONGODB_TEST_ALLOW_DROP=1`, and `ACTIVITY_INGESTION_KEY` are missing; `JWT_SECRET` exists only in local ignored `backend/.env`. The guarded suite skipped; a separate read-only ping using the supplied conditions file failed with `MongoNetworkError`. No records were changed.
- [ ] Real database persistence, full four-role CRUD matrix, transaction commit/rollback, DB-backed Socket.IO, authenticated browser-to-API flows, live notification index/explain/timing verification remain unverified.
- [ ] Live Resend delivery requires an API key, verified sender, and HTTPS frontend URL. Deployment smoke testing requires an authorized target. Fresh backend/frontend npm audits passed with zero reported vulnerabilities.
- [x] Added dev-only jsdom 31.0.1, React Testing Library 16.3.3, and user-event 14.6.14. Component tests cover global search keyboard/mobile/accessibility/partial-failure states; dashboard and analytics retries/stale responses; campaign metrics loading/error/retry; notification concurrency/unknown counts; and task loading/error/retry/cancellation/route changes.
- [ ] Full authenticated browser and assistive-technology acceptance remains unverified; jsdom does not emulate a real browser or screen reader.
- Code-level implementation is verified to the extent stated above. Do not report production readiness while external acceptance remains blocked. B01-B05 are revived for this consolidated recovery; their live acceptance remains blocked until isolated credentials are supplied. No new milestone is required solely to repeat setup checks.
