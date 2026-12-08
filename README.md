# MarketPulse
> Build. Analyze. Prioritize. Convert.

AI-Powered B2B Sales & Marketing Intelligence Platform built with the MERN stack.

## Project Overview
MarketPulse is a MERN-based B2B sales and marketing intelligence application. It helps teams manage target companies and contacts, capture engagement activity, calculate buying intent scores, run account campaigns, assign follow-up tasks, receive notifications, and review role-aware analytics.

## Problem Statement
Sales and marketing teams often store prospect information across separate tools and cannot quickly identify which accounts are ready for follow-up. MarketPulse provides one workspace for account data, engagement signals, lead progress, campaign targets, and team tasks.

## Assessment Features
- JWT authentication and role-based authorization.
- Company, contact, lead, activity, campaign, task, notification, and user management.
- Backend intent-score calculation from tracked activities.
- Sales and marketing dashboards with role-aware analytics.
- Real-time notification delivery with Socket.IO.
- MongoDB persistence through Mongoose.

## Prerequisites
- Node.js and npm.
- MongoDB Atlas, or a local MongoDB replica set. Activity ingestion uses transactions to keep related writes consistent; a standalone MongoDB server does not support that workflow.
- Git.
- A modern browser.

## Planned Installation
```bash
git clone <repository-url>
cd MarketPulse

cd backend
npm install
cp .env.example .env

cd ../frontend
npm install
```

Set the required values in `backend/.env` before starting the servers.

## Planned Running Instructions
Start the backend:

```bash
cd backend
npm start
```

For backend development with automatic restarts:

```bash
cd backend
npm run dev
```

Start the frontend in a separate terminal:

```bash
cd frontend
npm run dev
```

The API health endpoint is planned to remain at `http://localhost:5000/api/health`. Vite prints the frontend local URL in the terminal.

## Technology Used
| Technology | Why we use it | Where we use it |
|---|---|---|
| Node.js | Run JavaScript on the server | Backend |
| Express.js | Build REST APIs easily | Backend |
| MongoDB | Store data (companies, leads, etc.) | Database |
| Mongoose | Define schemas for MongoDB | Backend/models |
| React.js | Build the user interface | Frontend |
| React Router | Handle frontend navigation and route placeholders | Frontend/src/routes |
| Tailwind CSS 4 | Provide the existing utility styling foundation alongside shared component CSS | Frontend/src |
| Git/GitHub | Version control | Whole project |
| Socket.IO | Real-time notifications | Backend notification rooms |
| jsdom 31 | Provide a browser-like DOM for component regression tests | Frontend dev dependency; `frontend/tests/setup.js` |
| React Testing Library 16 | Test rendered React behavior and accessibility semantics | Frontend dev dependency; `frontend/tests/componentRegressions.test.js` |
| `@testing-library/user-event` 14 | Exercise keyboard, focus, selection, and button interactions | Frontend dev dependency; `frontend/tests/componentRegressions.test.js` |

## Folder Structure
```
MarketPulse/
├── backend/
│   ├── .env
│   ├── .env.example
│   ├── models/        (User, Company, Contact, Lead, Activity, Campaign, CampaignAccount, Task, Notification)
├── frontend/
├── docs/
├── README.md
└── AGENTS.md
```

## Documentation
- [Architecture](docs/architecture.md)
- [Database Design](docs/database-design.md)
- [Development Plan](docs/development-plan.md)
- [Decision Log](docs/decisions.md)
- [Setup Task](docs/tasks/task-01-setup.md)
- [Authentication Task](docs/tasks/authentication.md)
- [Company CRUD Task](docs/tasks/companies.md)
- [Contacts Task](docs/tasks/contacts.md)
- [Leads Task](docs/tasks/leads.md)
- [Activities Task](docs/tasks/activities.md)
- [Campaigns Task](docs/tasks/campaigns.md)
- [Tasks Task](docs/tasks/tasks.md)
- [Notifications Task](docs/tasks/notifications.md)
- [Users Task](docs/tasks/users.md)
- [Analytics Task](docs/tasks/analytics.md)
- [AI Assistant Rules](AGENTS.md)

## Environment Configuration
Copy `backend/.env.example` to `backend/.env`, then set its values. Never commit `backend/.env`.

| Variable | Purpose |
|---|---|
| `PORT` | Express server port; defaults to `5000` |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `CORS_ORIGIN` | Comma-separated local/frontend origins |
| `JWT_SECRET` | Secret used to sign authentication JWTs |
| `ADMIN_EMAIL` | Initial admin account email |
| `ADMIN_PASSWORD` | Initial admin account password |
| `DEMO_PASSWORD` | Password used by demo users |
| `FRONTEND_URL` | Frontend origin used to build reset links |
| `EMAIL_API_KEY` | Optional email provider API key for production password reset |
| `EMAIL_FROM` | Verified sender address for password reset emails |
| `EMAIL_API_URL` | Optional provider endpoint (defaults to Resend) |
| `ACTIVITY_INGESTION_KEY` | Key required by the public activity ingestion endpoint |
| `TRUST_PROXY_CIDRS` | Optional comma-separated IPs/CIDRs for the exact reverse proxies in front of the backend; unset means forwarded IP headers are ignored |

The frontend accepts `VITE_API_URL` in `frontend/.env` to override the API base URL; otherwise it uses `http://localhost:5000`.

For production, set `NODE_ENV=production`, `MONGODB_URI`, a strong unique `JWT_SECRET`, the exact deployed frontend origin in `CORS_ORIGIN`, `FRONTEND_URL`, and a strong `ACTIVITY_INGESTION_KEY`. Set `VITE_API_URL` before building the frontend. HTTPS is required for production session cookies. Configure `EMAIL_API_KEY` and `EMAIL_FROM` to enable password-reset delivery. Supply secrets through the deployment platform's secret store; never copy `.env` into a deployment artifact.

Authentication requests are throttled per process: registration and password-reset requests allow 5 per IP per 15 minutes; login and reset submissions allow 10 per IP per 15 minutes. Excess requests receive HTTP 429 with `Retry-After`. Buckets are held in a bounded in-memory map, so limits reset on restart and are not shared across backend instances. Run one backend instance or add a shared store before scaling horizontally. Express ignores forwarded IP headers by default. When a reverse proxy is used, set `TRUST_PROXY_CIDRS` to the exact proxy IPs/CIDRs; do not use `true`, wildcards, or ranges that include untrusted clients. The proxy must replace incoming forwarded-IP headers, and the backend should not be reachable around that proxy. An unset or invalid setting cannot enable forwarded-IP trust.

Collection endpoints reject malformed pagination values and cap page size at 100 and offset (`skip`) at 1,000,000 rows to bound MongoDB work.

Activity ingestion accepts JSON objects up to 16 KiB (the general API parser is capped at 1 MiB), validates body shape before controller access, and is limited to 300 requests per client IP per minute per backend process. Activity, intent score, optional contact-form lead, and high-intent notification records commit in one MongoDB transaction. Socket.IO notification publication occurs only after commit. Use Atlas or a MongoDB replica set; configure a shared rate-limit store before horizontally scaling ingestion.

## Database Models
The application uses MongoDB collections through Mongoose. See [Database Design](docs/database-design.md) for fields, relationships, indexes, validation, and unresolved decisions.

- `backend/models/User.js` stores sales and marketing users, including their role and active status.
- `backend/models/Company.js` stores company details, sales status, intent score, and the assigned user.
- `backend/models/Contact.js` stores people linked to companies.
- `backend/models/Lead.js` stores sales opportunities, status, notes, and follow-up information.
- `backend/models/Activity.js` stores website visitor events used for intent scoring.
- `backend/models/Campaign.js` stores campaign settings and target criteria.
- `backend/models/CampaignAccount.js` links campaigns to target companies.
- `backend/models/Task.js` stores assigned work and due dates.
- `backend/models/Notification.js` stores notifications for users.

## How to Run
1. Open the `backend/` folder.
2. Copy `.env.example` to `.env` and set `MONGODB_URI` and `JWT_SECRET`.
3. Run `npm start`, or use `npm run dev` for Nodemon.
4. Check the API health endpoint at `http://localhost:5000/api/health`.
5. Start the frontend with `npm run dev`.

The API reads `PORT` and `MONGODB_URI` from `backend/.env` and uses port `5000` when no port is configured. On 2026-12-07, the MongoDB URI in the supplied Atlas credentials file passed an authenticated read-only ping outside the sandbox. It was copied into the ignored `backend/.env` without displaying or committing the credential. An earlier API registration attempt failed during database connection; CORS preflight succeeded. The backend returns HTTP 503 promptly while MongoDB is unavailable and retries transient startup connection failures with bounded backoff. Verify `/api/health` reports `database: connected` before registering users.

To create or update the admin account, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`, then run:

```bash
cd backend
npm run seed:admin
```

Company APIs are available under `/api/companies` and require a Bearer token.

## API Overview
- `/api/auth` — registration, login, profile, password change
- `/api/companies` — company CRUD and archive
- `/api/contacts` — contact CRUD and search
- `/api/leads` — lead CRUD, notes, assignment, and status changes
- `/api/activities` — public demo events and protected activity history
- `/api/campaigns` — campaign CRUD, targets, launch, and analytics
- `/api/tasks` — task CRUD and completion
- `/api/notifications` — own notifications and read state
- `/api/users` — admin-only user management
- `/api/analytics/dashboard` — role-aware dashboard metrics and charts

## F10 Verification

Run checks from their package directories:

```bash
cd backend && npm test
cd ../frontend && npm run lint && npm test && npm run build
```

The automated tests use Node's built-in test runner. Frontend tests preload jsdom from `tests/setup.js`; focused React component tests use React Testing Library and user-event, loading the app's actual JSX modules through the existing Vite SSR module loader in `tests/componentHarness.js`. They verify observable DOM state and accessibility attributes; they are not browser or assistive-technology acceptance. Backend unit/API tests mock Mongoose calls. `npm run test:integration` skips when no `MONGODB_TEST_*` variable is set; partial or invalid test configuration fails before connecting. The integration suite requires a dedicated authenticated test URI with a database user different from the project URI, `MONGODB_TEST_ALLOW_DROP=1`, and a uniquely generated database name matching `marketpulse_f11_test_` plus 16 lowercase hex characters (37 bytes). It drops only the database named by `MONGODB_TEST_DB` before and after the run and verifies the connected database name before the first drop. Do not use the project URI/user.

PowerShell setup and exact command (get the test-user URI from the secret manager; never print or commit it):

```powershell
cd backend
$env:MONGODB_TEST_URI = '<dedicated Atlas test-user URI>'
$env:MONGODB_TEST_DB = "marketpulse_f11_test_$([guid]::NewGuid().ToString('N').Substring(0,16))"
$env:MONGODB_TEST_ALLOW_DROP = '1'
npm.cmd run test:integration
```

F11 follow-up verification on 2026-12-07: backend suite passed (23 passed, one isolated DB suite skipped); targeted cases cover auth/reset security, mocked email-provider outcomes, production environment validation, and DB safety guards. The final environment-presence check found no `MONGODB_TEST_*` settings, `EMAIL_API_KEY`, `EMAIL_FROM`, or `FRONTEND_URL` in the shell or `backend/.env`. The isolated database suite remains unrun. Its route matrix covers company/contact/lead/campaign creation and task deletion, but no live role result is claimed until it runs against a disposable Atlas database. A previous version of the persistence suite passed and cleaned up its disposable database; that does not verify this matrix.

Chrome headless responsive review opened the authenticated dashboard at 1440px, 900px, and 390px. The document and body did not overflow horizontally. The 390px review found and fixed an overflow in the mobile authentication layout; the corrected page measures 390px wide at a 390px viewport. No project-database writes were made for browser review.

Password reset has provider-mocked coverage for the default Resend endpoint and bearer/payload format, missing credentials, HTTP failure, network failure, generic production responses, hashed/expiring/one-use reset tokens, and the frontend `/reset-password` screen. The screen rendered in headless Chrome; the reset controller/API behaviors are automated. No live email was sent. `EMAIL_API_KEY`, `EMAIL_FROM`, and `FRONTEND_URL` are absent from the current backend environment. Production requires a valid Resend API key, provider-verified sender address, and the deployed HTTPS frontend origin; `EMAIL_API_URL` is optional and defaults to `https://api.resend.com/emails`.

Backend startup now validates production configuration before opening the listener: `MONGODB_URI`, a `JWT_SECRET` and `ACTIVITY_INGESTION_KEY` of at least 32 characters, HTTPS-only `CORS_ORIGIN` containing the `FRONTEND_URL` origin, an HTTPS origin `FRONTEND_URL`, `EMAIL_API_KEY`, and `EMAIL_FROM`. If supplied, `EMAIL_API_URL` must use HTTPS. `VITE_API_URL` remains a frontend build-time setting. A production-mode startup check against the current local configuration correctly stopped before opening a listener; it reported missing `ACTIVITY_INGESTION_KEY`, `CORS_ORIGIN`, `FRONTEND_URL`, `EMAIL_API_KEY`, and `EMAIL_FROM`, plus a too-short `JWT_SECRET`.

Network probing confirmed TCP/443 to `registry.npmjs.org` is unavailable, so npm audit was not retried and current audit status remains unverified. Prior 2026-12-07 audits recorded zero vulnerabilities, as noted above. Deployment remains target-neutral; no hosting target is configured or authorized, and no external infrastructure was changed.

Full npm audits on 2026-12-07 reported zero vulnerabilities after applying compatible overrides for frontend Socket.IO `ws` and backend `nodemon`'s `minimatch` dependencies.

Production password-reset email is not active until `EMAIL_API_KEY` and `EMAIL_FROM` are configured. Development mode may return a development-only reset URL for local use. Avoid running destructive or write-based acceptance checks against the project Atlas database; configure a separate test database first.

## Deployment Readiness

No deployment or external infrastructure was changed in F11. The repository is prepared for target-neutral deployment, but no hosting target has been selected. Before deployment:

1. Create a production MongoDB user with least-privilege access and network allowlisting.
2. Set production environment variables listed above in the host's secret manager.
3. Set `VITE_API_URL` before building (`cd frontend && npm run build`) and publish `frontend/dist` as static assets.
4. Start the backend with `cd backend && npm start`; configure HTTPS, exact CORS origin, and `FRONTEND_URL`.
5. Check `GET /api/health` for HTTP 200 and `database: connected`, then verify login, cookie behavior, and password-reset delivery on the deployed host.
6. Run backend/frontend tests and npm audits in CI. Never point destructive tests at the project database.

Until an isolated test database is configured and the updated role matrix passes, F11 remains open. Live email needs provider credentials and a delivery check. A hosting target must be selected and authorized before deployment smoke testing.

To seed demo users and data:

```bash
cd backend
npm run seed:demo
```

Demo seeding is for development and testing only. It exits with an error in production before connecting to MongoDB, even if `DEMO_PASSWORD` is set. In non-production environments it uses `DEMO_PASSWORD` or the documented fallback `DemoPassword123!`.

## Authentication API

### Register
`POST http://localhost:5000/api/auth/register`

```json
{
  "name": "Jane Smith",
  "email": "jane@example.com",
  "password": "secret123"
}
```

Public registration always creates a `sales_rep` account.

### Login
`POST http://localhost:5000/api/auth/login`

```json
{
  "email": "jane@example.com",
  "password": "secret123"
}
```

Copy the returned `token` and send it as `Authorization: Bearer <token>` for protected routes.

Protected routes:
- `GET http://localhost:5000/api/auth/me`
- `PUT http://localhost:5000/api/auth/change-password`

## User Roles
- Admin
- Sales Manager
- Sales Representative
- Marketing Manager

## Current Project Status
- Backend setup, authentication, domain models, REST modules, analytics, seed utilities, and Socket.IO integration are implemented.
- Frontend F02 design system is implemented and browser-verified. The F03 responsive application shell is implemented with grouped navigation, breadcrumbs, live workspace search, profile menu preview, and module placeholders.
- F10 recovery has connected authentication, companies, contacts, leads, campaigns, dashboard, tasks, analytics, notifications, and settings to the existing APIs. Tasks, analytics, notifications, and settings render live API data; the previous frontend-only sales previews now use persisted API records.
- Current auth implementation connects login, registration, logout, profile, and password-change screens to the backend. Password-reset email still requires provider configuration.
- Frontend production build and lint pass. The carried Fast Refresh warning in `AuthContext.jsx` was resolved in F05 by moving the hook out of the provider module.
- Backend starts independently of MongoDB so its health route remains available; database-dependent API calls now fail fast with HTTP 503 while the database is disconnected.
- Planning and documentation baseline is available.
- Atlas connectivity was rechecked on 2026-12-07: `/api/health` returned HTTP 200 with `database: connected`; a generated test `sales_rep` account registered and logged in through the API. Its temporary credentials are kept only in ignored `backend/.env`.
- Production deployment configuration is pending.
- The earlier isolated F11 CRUD/persistence suite passed and cleaned up its disposable database. The expanded four-role matrix remains unrun because no isolated MongoDB test URI is configured. Test guards now require a generated 16-hex DB suffix, drop opt-in, and separate database user; unit tests cover these safeguards. The authenticated dashboard passed responsive review at 1440px, 900px, and 390px; the mobile auth overflow found during review was fixed. Provider-mocked reset tests and production environment validation now pass. F11 remains open for the isolated matrix run, live email delivery, a successful fresh audit, and authorized host-specific deployment verification.
- F12 hardening found that `seed:demo` could create/reactivate known demo accounts in production with a predictable fallback password. The command now refuses production before database connection; seed script failures return a nonzero status. The production refusal was verified with exit code 1.
- F12 targeted verification: backend suite passed (24 passed, one isolated MongoDB test skipped); `NODE_ENV=Production npm run seed:demo` refused execution with exit code 1 before connecting. No frontend files changed during this pass, so the prior frontend lint/build and responsive checks were reused.
- F12 continuation: added bounded authentication throttles, auth request-body shape validation, bounded pagination across list APIs, and explicit feedback/retry behavior for task reference and campaign analytics failures. Backend tests passed (30, one isolated MongoDB test skipped); frontend tests (5), lint, and build passed. The refreshed topbar announces when notification counts are unavailable instead of labeling them zero.
- F12 is complete for the current single-instance architecture. Bounded auth throttles and auth body checks are in place; trusted proxy IPs are opt-in and allowlisted; API failure states no longer imply zero data. Multi-instance deployments still require shared rate-limit storage. Final verification: backend tests 32 passed/1 isolated MongoDB test skipped; focused rate-limit/proxy/production tests 7 passed; frontend tests 5 passed; lint/build/diff check passed; headless Edge failure states passed at desktop/mobile sizes.
- F13 replaced the company-only search shortcut with live, keyboard-accessible results across companies, contacts, leads, and campaigns. Partial API failures are reported, and mobile users can open search from the top bar. Frontend suite: 8 passed; lint/build passed; desktop keyboard and mobile link navigation passed in headless Edge at 1440px and 390px.
- F13 rechecked F11 prerequisites without exposing values: the isolated MongoDB test variables, Resend sender/API key, production frontend URL, and deployment target are not configured. The role matrix, live email, and deployment smoke test remain unrun; fresh npm audits remain unverified because registry connectivity previously failed.
- F14 review found that failed dashboard/analytics refreshes left the previous report visible under a new error. Both pages now clear stale reports; Dashboard also offers Retry. Headless Edge confirmed a successful report is removed after a simulated 503 at 1440px and 390px, with no horizontal overflow. Frontend tests 8 passed; lint, build, and diff check passed. Registry TCP/443 remains unavailable; isolated Atlas settings, Resend configuration, and a deployment target are absent.
- F15 release check: this pass backend tests passed (32 passed, one isolated Mongo test skipped); frontend tests passed (8), lint, build, and `git diff --check` passed. Browser checks from F14 remain the latest browser evidence; no frontend code changed in this pass. Rechecked prerequisites: no dedicated Atlas test URI/database/drop opt-in, Resend key/sender, production frontend URL, or deployment target is configured. Registry TCP/443 is unavailable. The four-role matrix, live delivery, fresh audits, and deployment smoke test remain blocked; MarketPulse is not production-ready.
- Final frontend verification: `http://localhost:5173/` returned HTTP 200 from the existing Vite process. `cd frontend && npm run dev` starts it when stopped. The already-running API returned health HTTP 200 with database connected; unauthenticated `/api/auth/me` returned 401 with the expected localhost CORS origin. Frontend tests (8), lint, and build pass. Fresh browser automation could not run because the installed headless browser exited on a GPU-process fatal error; prior F13/F14 browser results remain historical evidence. No credentials were exposed or used.
- B01/B02 backend hardening: `POST /api/activities` now rejects empty/non-object bodies with HTTP 400, enforces a 16 KiB raw-body cap, and allows 300 requests per IP per minute per process. Activity, score, optional lead, and high-intent notification records now share a MongoDB transaction; Socket.IO notification events publish after commit. Backend suite after B02: 35 passed, 0 failed, 1 guarded Mongo test skipped; focused activity/task tests passed 8/8. Transaction behavior is unit-mocked; live persistence and transaction support were not verified against Atlas. This flow requires Atlas or another replica-set MongoDB deployment; standalone MongoDB cannot process activity ingestion. Rate limits remain process-local.
- B03 Socket.IO verification: a live local Socket.IO test now verifies missing/invalid/stale/inactive sessions are rejected, active JWT and session-cookie connections join only their own user rooms, and notifications reach only the addressed room. This test uses mocked user lookups and does not verify Atlas-backed delivery. Backend-to-browser end-to-end behavior across Companies, Contacts, Leads, Campaigns, Tasks, and Notifications remains BLOCKED because no dedicated disposable Atlas settings are present.
- B03 prerequisite check: `MONGODB_TEST_URI`, `MONGODB_TEST_DB`, and `MONGODB_TEST_ALLOW_DROP` are absent from the shell and `backend/.env`, so destructive persistence/four-role acceptance was not run and the project database was not used. `EMAIL_API_KEY`, `EMAIL_FROM`, `FRONTEND_URL`, and a deployment target are absent; live Resend and deployment checks remain BLOCKED. npm audit was not retried because registry TCP/443 was previously unavailable. Activity ingestion remains capped at 16 KiB and 300 requests per IP per minute per backend process; use shared rate-limit storage before running multiple backend instances.
- Release limitation: auth and activity rate limits are process-local. A multi-instance deployment must use shared rate-limit storage and configure Express to trust only its actual proxy addresses. No hosting target has been selected or changed.
- Release limitation: auth rate limits are process-local. A multi-instance deployment must use a shared rate-limit store and configure Express to trust only its actual proxy addresses. No hosting target has been selected or changed.

### Frontend architecture and routes
- `frontend/src/layouts/AppLayout.jsx` owns the responsive shell and sidebar state. `Sidebar.jsx` owns grouped route links; `Topbar.jsx` owns breadcrumbs, live workspace search, notifications access, and the profile menu preview.
- `frontend/src/routes/navigation.js` is the shared source for sidebar groups, route labels, and breadcrumb metadata. `/dashboard`, `/companies`, `/contacts`, `/leads`, `/campaigns`, `/tasks`, `/analytics`, `/notifications`, and `/settings` render API-connected pages. `/design-system` remains the F02 component showcase; unimplemented routes use reusable placeholders.
- `/` redirects to `/dashboard`. Sidebar routes are `/dashboard`, `/companies`, `/contacts`, `/leads`, `/tasks`, `/campaigns`, `/analytics`, `/notifications`, and `/settings`. The profile menu links to `/profile` and `/settings`; `/design-system` keeps the F02 component showcase available. Unknown paths show a not-found screen.
- The shared Axios client in `frontend/src/services/api.js` uses the backend URL from `VITE_API_URL` (default `http://localhost:5000`), sends session cookies, and handles expired sessions. Topbar workspace search queries the existing company, contact, lead, and campaign list APIs and links directly to matching records.

### F05 dashboard
- `/dashboard` renders the first product page with six illustrative KPI cards, four Recharts visualizations, a high-intent companies table, and a recent activity panel.
- Mock values and records are maintained separately in `frontend/src/data/dashboardData.js`. The page labels all content as illustrative and makes no API or Socket.IO requests.
- The lead generation time-range selector changes the chart's illustrative local dataset. Links navigate to existing module routes; no refresh or business action is presented as working.
- Chart components are lazy-loaded in `frontend/src/components/dashboard/DashboardCharts.jsx`, keeping the initial JavaScript bundle below Vite's chunk warning threshold. Recharts transitions are disabled so the charts show their data immediately.
- The dashboard uses the shared `MetricCard`, `Table`, `Badge`, `PageHeader`, and `EmptyState` patterns. The account table scrolls inside its own container on narrow screens.

### F05 verification and issue register
- No frontend-specific F01-F04 task files exist under `docs/tasks/`; phase history is maintained here and in AGENTS.md.
- Baseline: `npm.cmd run lint` reported the carried warning in `AuthContext.jsx:44`; the production build passed. Baseline worktree also had unrelated backend and planning-document changes, which were left untouched. The Vite app already answered HTTP 200 at port 5173 and was reused; no second server or lock-file cleanup was attempted.
- `npm.cmd run lint` now passes with no warnings. The warning was resolved by separating `useAuth` from the provider module. `npm.cmd run build` passes without a chunk-size warning; chart code is a 481.64 kB lazy chunk and the main JS bundle is 305.25 kB.
- Edge browser checks at 1440px, 900px, and 390px confirmed the dashboard heading, six KPI cards, four charts, four table rows, five activity entries, responsive chart rendering, no page-level horizontal overflow, and contained table scrolling at tablet/mobile widths.

## F06 Companies management UI
- `/companies` provides a local illustrative company list with summary cards, search by name/industry/location, status and industry filters, intent/activity/name sorting, and five-row pagination. The list includes view, edit, and delete actions.
- `/companies/:companyId` displays a company overview, contacts, and recent activity. The Companies route layout owns in-memory records so edits remain visible while navigating between the list and detail views.
- Add/edit forms validate required fields and website URLs. Delete uses a confirmation dialog. These actions update only browser memory; the initial illustrative records and local edits reset on reload. No API, database, or Socket.IO requests are used.
- The initial dataset uses fictional `.example` websites and is labeled illustrative in the interface. Company scores are display-only; frontend code does not calculate backend intent scores.
- F06 reuses shared table, modal, confirmation dialog, pagination, badge, search, select, and toast components. No dependency was added.
- Verification: `npm.cmd run lint` passes with no warnings; `npm.cmd run build` passes. Manual Edge checks confirmed local add (including required and URL validation), edit, detail navigation with list state retained, search, filters, sorting, pagination, and responsive layout at desktop/tablet/mobile widths. Browser regression checks covered dashboard/auth/design-system navigation; no browser console errors were reported. No automated frontend test runner is configured.

### F06 issue register and carry-forward items
- Medium / Deferred: auth forms remain local previews; login/registration API integration and mapping first/last/company fields to the API `name` field are outstanding.
- Medium / Configuration required: production password-reset email delivery needs `EMAIL_API_KEY` and `EMAIL_FROM`; without them, the backend intentionally does not deliver email. In non-production it returns a development-only reset URL.
- Medium / Verification gap: an isolated MongoDB suite verified persisted CRUD and representative admin/sales-rep authorization; the full four-role authorization matrix and production-host acceptance remain unverified.
- Low / Verification gap: Edge was unavailable in this execution environment, so F10 responsive browser verification at 1440px, 900px, and 390px was not performed.
- High / Dependency advisory resolved: the frontend Socket.IO client's `ws` dependency was pinned through npm overrides to a patched compatible 8.23.x release after npm audit reported a denial-of-service advisory.
- Pre-existing backend and planning-document worktree changes were preserved and left outside F06.

## F07 Contacts management UI and issue recovery
- `/contacts` provides four data-derived summary cards, a searchable contact table, company/status/location filters, name/company/activity sorting, filter reset, and five-row pagination. Search includes contact name, email, job title, and associated company name.
- `/contacts/:contactId` displays contact information, status, notes, company industry/location, and clearly labeled illustrative interactions. Contact rows link to company details; company detail contact lists now link back to contact details.
- Add/edit forms collect first and last name, job title, email, phone, company, location, status, and notes. Required fields and email format are validated inline; phone is optional and validates common international/national characters. Delete requires confirmation. Local changes update the in-memory list and data-derived KPIs; they reset on full reload.
- `frontend/src/data/contactsData.js` derives fictional contact profiles from F06 company examples and stores relationships by stable `companyId`. `frontend/src/layouts/SalesDataLayout.jsx` owns shared in-memory company/contact state so local company edits, additions, and removals are reflected in contact selection and related views. A missing company displays a safe fallback. Company deletion does not cascade to contacts.
- All contact names, addresses, companies, dates, phone numbers, and interactions are illustrative demo content. F07 makes no API, MongoDB, authentication, or Socket.IO requests. No dependency was added.
- Files created: `frontend/src/data/contactsData.js`, `frontend/src/utils/contactUtils.js`, `frontend/src/layouts/SalesDataLayout.jsx`, `frontend/src/layouts/ContactManagementLayout.jsx`, `frontend/src/components/contacts/ContactForm.jsx`, `frontend/src/pages/ContactsPage.jsx`, and `frontend/src/pages/ContactDetailPage.jsx`.
- Files modified: `frontend/src/App.css`, `frontend/src/routes/AppRoutes.jsx`, `frontend/src/routes/navigation.js`, `frontend/src/layouts/Topbar.jsx`, `frontend/src/layouts/Sidebar.jsx`, `frontend/src/layouts/CompanyManagementLayout.jsx`, and `frontend/src/pages/CompanyDetailPage.jsx`.
- `npm.cmd run lint` passes without warnings; `npm.cmd run build` passes (668 modules, 349.02 kB main JS and 481.64 kB lazy dashboard charts, no chunk warning).
- Headless Edge checks covered 1440px desktop, 900px tablet, and 390px mobile. Contacts list and detail had no page-level horizontal overflow; the wide table scrolls within its own container. The mobile add form stays within the viewport and can scroll internally. Contact create/edit/delete, validation, company filtering, email search, sorting, pagination, confirmation cancel/confirm, and contact↔company detail navigation were exercised. Browser monitoring recorded no console errors, failed requests, or `/api/` requests.
- Regression checks confirmed dashboard 6 KPI cards, 4 charts and working range selector; F02 showcase dropdown/modal Escape and focus restoration; F03 mobile drawer Escape and unknown-route handling; F04 login/register/recovery routes, local validation and password visibility; and F06 company list/detail routes. After the shared-state move, Companies add/edit/detail/delete and delete cancel were rerun; a locally added company also appeared in the Contact company selector. Authentication remains unintegrated.

## F08 Leads management UI and issue recovery
- `/leads` provides five data-derived summary cards, search, company/status/source/representative/intent filters, sorting, reset, five-row pagination, and status updates. Rows link to existing company/contact details and the new `/leads/:leadId` page.
- Add/edit forms validate lead details and require the selected contact to belong to the selected company. Contact selection can fill email and phone; switching company clears an incompatible contact and linked values. Deletion uses a confirmation dialog.
- Lead details show company/contact references, status history, notes, illustrative activity, and intent category. Missing relationships show a readable fallback.
- New files: `frontend/src/data/leadOptions.js`, `frontend/src/data/leadsData.js`, `frontend/src/utils/leadUtils.js`, `frontend/src/layouts/LeadManagementLayout.jsx`, `frontend/src/components/leads/LeadForm.jsx`, `frontend/src/pages/LeadsPage.jsx`, and `frontend/src/pages/LeadDetailPage.jsx`.
- Updated files: `frontend/src/layouts/SalesDataLayout.jsx`, `frontend/src/routes/AppRoutes.jsx`, `frontend/src/routes/navigation.js`, and `frontend/src/App.css`.
- Demo leads reference shared company/contact IDs and reset on full page reload along with local edits. Their scores are calculated from fictional activity events in the frontend as an illustrative preview only; production intent scoring remains a backend responsibility. No API, authentication, MongoDB, or Socket.IO calls were added, and no dependency was installed.
- Verification: `npm.cmd run lint` and `npm.cmd run build` pass. Headless Edge checked lead create/edit/delete, validation, company/contact selection, status update, detail/history, keyboard Escape, page-level overflow, and contained table scrolling at desktop/tablet/mobile widths. F01–F07 routes were revisited; no `/api/` requests occurred. The project has no automated frontend test runner.

### Current issue register after F08
| Severity | Status | Issue | Reason / next action |
|---|---|---|---|
| Medium | Deferred | F04 auth previews are not connected; registration fields are first/last/company while the API expects `name`, `email`, and `password`. | Keep the explicit preview until API mapping and auth integration are agreed. |
| Medium | Configuration required | Production password reset requires a configured email provider (`EMAIL_API_KEY`, `EMAIL_FROM`, optionally `EMAIL_API_URL`). | Configure provider credentials in ignored `backend/.env` and verify delivery. |
| Medium | Verification gap | Backend endpoint tests mock model methods and do not cover full CRUD against an isolated MongoDB test database. | Add isolated integration infrastructure before relying on automated persistence acceptance. |
| Low | Verification gap | F10 browser checks at desktop/tablet/mobile widths were not available in this environment. | Verify 1440px, 900px, and 390px in a supported browser. |
| Resolved | Database connectivity | Conflicting historical Atlas status in older phase notes. | On 2026-12-07, `/api/health` returned HTTP 200 and `database: connected`; registration and login were verified. |
| Resolved | Frontend dependency audit | `ws` in the Socket.IO client dependency chain had a high-severity advisory. | Applied a compatible `ws` 8.23.x override; npm audit now reports no frontend vulnerabilities. |
| N/A | Preserved | Backend and planning-document worktree changes predate F07. | They were inspected and left untouched. |

The earlier Fast Refresh lint warning and Recharts chunk-size warning were fixed in F05. No paused or blocked frontend tasks were found in the reviewed phase notes. F08 browser checks covered the new lead flow and routes; app page dimensions and the table's internal scroll were checked at 1440px, 900px, and 390px. The phase status is **Completed with known issues** because deferred integrations and test tooling remain outstanding.

## F09 Campaign management UI and issue recovery
- `/campaigns` provides illustrative summary cards, search, status and industry filters, sorting, reset, pagination, local create/edit/delete, and campaign status changes. `/campaigns/:campaignId` shows criteria, date range, stable company-ID associations, account status, status history, and activity history.
- Campaign records follow the existing Campaign model fields; linked target companies are maintained as CampaignAccount-style records. Missing company references are handled safely. Campaign form validation checks required fields, supported statuses/sizes, score bounds, date order, and valid company references.
- Data and edits are frontend-only, in memory, clearly illustrative, and reset on reload. No campaign is launched or sent. No dependency, API, auth, MongoDB, or Socket.IO request was added.
- F08 recovery: demo lead intent scores are now calculated from the fictional activity entries using the documented event weights and 100-point cap. This is a frontend preview for sample records only; production intent scoring stays backend-owned.
- Files created: `frontend/src/data/campaignOptions.js`, `frontend/src/data/campaignsData.js`, `frontend/src/utils/campaignUtils.js`, `frontend/src/layouts/CampaignManagementLayout.jsx`, `frontend/src/components/campaigns/CampaignForm.jsx`, `frontend/src/pages/CampaignsPage.jsx`, and `frontend/src/pages/CampaignDetailPage.jsx`.
- Files updated: `frontend/src/utils/leadUtils.js`, `frontend/src/data/leadsData.js`, `frontend/src/pages/LeadDetailPage.jsx`, `frontend/src/layouts/SalesDataLayout.jsx`, `frontend/src/routes/AppRoutes.jsx`, `frontend/src/routes/navigation.js`, `frontend/src/layouts/Sidebar.jsx`, `frontend/src/layouts/Topbar.jsx`, and `frontend/src/App.css`.
- Existing Edge checks verified campaign totals, filters, pagination, create/date validation, local status/edit/delete flows, details, account status, and intent-score calculations. The frontend has no automated test runner. F09 did not verify Atlas; a later 2026-12-05 check confirmed connectivity and reconciled the historical reports.
- Remaining: auth integration and password recovery, Companies/Contacts/Leads persistence and company-delete relationship policy, Tasks, Analytics, Notifications, Settings, automated test tooling, and feature-specific API verification.

## Changelog
| Date | Change | Reason |
|---|---|---|
| 2026-12-05 | Added the F06 local Companies management and detail UI, validation, and verification notes. | Provide a reusable frontend company workflow while backend integration remains out of scope. |

At F06 completion, Contacts was the next recommendation. F07, F08, and F09 have since completed; F10 recovery is now in progress.
- Checked the chart range selector, chart tooltip, active sidebar route, mobile drawer Escape behavior, profile dropdown Escape behavior, design-system dropdown and modal Escape handling, Companies placeholder, unknown route, and F04 auth layouts and form errors. Browser console reported no errors.
- No automated frontend test script is defined in `frontend/package.json`; the available project checks are lint and build, with manual browser regression through Edge DevTools Protocol.

| Severity | Status | Issue | Evidence / next action |
|---|---|---|---|
| Low | Fixed | Fast Refresh warning in `frontend/src/context/AuthContext.jsx:44`. | Moved the context object and `useAuth` hook into separate modules; `npm.cmd run lint` now passes without warnings. |
| Low | Fixed | Initial eager Recharts import exceeded Vite's 500 kB chunk warning threshold. | Lazy-loaded the dashboard chart module; the final build emits a 481.64 kB chart chunk without the warning. |
| Medium | Deferred | Auth UI is not connected to backend services; registration asks for first/last/company while the API accepts `name`, `email`, and `password`. | F04 frontend-only scope. Agree on field mapping and auth integration before connecting forms. |
| Medium | Deferred | Password recovery endpoint and email delivery are not implemented. | F04 scope. Define a backend recovery flow before enabling reset requests. |
| Medium | Deferred | Some planned modules remain F03 placeholders. | Tasks, analytics, notifications, and settings need their planned frontend pages. |
| Low | Unresolved (tooling) | No automated frontend test runner is configured. | Browser regression was manual; select a test approach in the testing phase. |
| Medium | Unresolved (documentation) | Backend verification status differs across project notes. | A historical README connected claim conflicts with `docs/tasks/companies.md`, `docs/tasks/analytics.md`, and `docs/development-plan.md`, which record pending, timed out, or blocked checks. Reverify from a reachable backend environment. |

The first F05 build included a new chunk-size warning from eager Recharts imports. Lazy-loading the chart module resolved it, and the final build is below Vite's warning threshold. No paused frontend tasks were listed in the reviewed notes.

### F04 authentication preview
- This section records F04 status at that time. Its lint finding was fixed during F05; see the current register above.
- `/login` includes required email/password fields, local validation, password visibility, a remember-me control, and navigation to registration and recovery.
- `/register` includes first/last name, work email, company, password and confirmation, strength guidance, a terms checkbox, and field-level errors.
- `/forgot-password` validates an email and clearly says that no reset email was sent.
- These pages do not call the API, create accounts, authenticate users, store passwords, or persist the remember-me choice. The “Checking…” button state covers local validation only. Registration UI fields need a mapping to the current API payload (`name`, `email`, `password`) before integration; backend password recovery is not implemented.
- `AuthContext` and the Axios API client were preserved. Auth routes render outside `AppLayout`; existing workspace routes, including `/design-system`, remain available.

### F04 verification and issue register
- `npm.cmd run lint` reports the same pre-existing Fast Refresh warning at `frontend/src/context/AuthContext.jsx:44`; the file was not changed. `npm.cmd run build` passes.
- Headless Microsoft Edge checks covered `/login`, `/register`, and `/forgot-password` at 1440px, 900px, and 390px with no horizontal overflow. Checks covered empty fields, invalid email, password visibility and mismatch, required terms, local checking state, and navigation.
- Regression checks covered the design-system showcase, dashboard/companies placeholders, unknown routes, mobile sidebar Escape, profile-dropdown Escape, and modal Escape.
- The existing Vite process at port 5173 returned HTTP 200. A duplicate dev-server start exited because Vite already held the project lock. No test script or automated frontend test framework is defined in `frontend/package.json`; browser checks were manual through Edge DevTools Protocol.

| Severity | Status | Issue | Evidence / next action |
|---|---|---|---|
| Low | Unresolved (pre-existing) | Fast Refresh warning in `frontend/src/context/AuthContext.jsx:44`. | Baseline and post-change lint report the same warning. Refactor when AuthContext is next changed; do not suppress it. |
| Medium | Deferred | Login, registration, and password recovery are not connected to backend services. | Required by F04 frontend-only scope. Agree on auth mapping and recovery API before presenting these forms as live. |
| Medium | Deferred | Product module routes remain F03 placeholders. | Dashboard, companies, and other module routes rendered in regression checks; implement in planned module phases. |
| Low | Unresolved (tooling) | No automated frontend test runner is configured. | Browser checks cover this phase; choose a test approach in a later testing phase. |

No paused frontend tasks were listed in the reviewed project notes. The existing Vite server on port 5173 was reachable during F04.

### F02 browser verification completed during F03
- Inspected the F02 showcase in headless Microsoft Edge at desktop (1440px), tablet (900px), and mobile (390px) CSS viewport widths.
- Verified the showcase sections, dropdown selection and Escape handling, pagination sample-page changes, modal Escape handling, focus trapping and focus restoration, mobile drawer Escape handling and focus restoration, all sidebar route links, profile links, and the unknown-route screen.
- Compared document client width and scroll width at all three viewport sizes; no page-level horizontal overflow was found. Tables remain horizontally scrollable inside their container.
- The first desktop screenshot showed both sidebar toggles at once. The mobile toggle visibility rule was corrected; the desktop view now shows one toggle.
- Lint and build results are listed below. The `AuthContext.jsx` export warning recorded at that time was resolved in F05.

## Changelog
| Date | Change | Reason |
|---|---|---|
| 2026-12-05 | Project created, folders and git initialised | Starting the project |
| 2026-12-05 | Added README.md and AGENTS.md | Documentation and AI rules |
| 2026-12-05 | Configured backend entry point and start scripts | Added `server.js` as the backend entry point and simplified starting the server |
| 2026-12-05 | Added environment configuration and database models | Prepared backend settings and Mongoose schemas for users and companies |
| 2026-12-05 | Added contacts, leads, activities, campaigns, tasks, and notifications models | Completed the main sales and marketing database schema |
| 2026-12-05 | Added database, Express app, server, health route, 404 handling, and error middleware | Started the backend application entry flow |
| 2026-12-05 | Added JWT authentication and protected account routes | Enabled secure registration, login, profile access, and password changes |
| 2026-12-05 | Restructured project documentation | Added architecture, decision log, task documents, and renamed assistant rules to AGENTS.md |
| 2026-12-05 | Implemented Company CRUD and admin seeding | Added paginated, filtered company APIs and the admin seed command |
| 2026-12-05 | Implemented remaining backend modules | Added contacts, leads, activities, campaigns, tasks, notifications, users, analytics, Socket.IO, and demo seeding |
| 2026-12-05 | Added VS Code Copilot workspace instructions | Added project-specific agent guidance in `.github/copilot-instructions.md` |
| 2026-12-05 | Added the project development foundation | Configured React placeholder, Express health, Mongoose startup, CORS, and MongoDB environment setup; frontend checks passed |
| 2026-12-05 | Expanded project and assessment documentation | Added project overview, setup, database design, development plan, decisions, and setup task documentation |
| 2026-12-07 | B03 live Socket.IO authorization and notification test | Verify session authentication, user-room isolation, and delivery without requiring MongoDB or adding dependencies |
| 2026-12-05 | Verified MongoDB Atlas connectivity | Authenticated Mongoose connection, admin ping, and the running `/api/health` endpoint reported `database: connected`; no credential was printed or changed |
| 2026-12-05 | Established the F01 frontend foundation | Added a responsive workspace shell and reusable design-system components without adding dependencies or activating API calls |
| 2026-12-05 | Completed the F02 SaaS design system | Consolidated visual tokens, refined accessible shared components, and added an illustrative component showcase without API calls or new dependencies |
| 2026-12-05 | Verified F02 in Edge and implemented the F03 application shell | Checked responsive layouts and keyboard interactions, corrected duplicate toggles, and added routed module placeholders without connecting APIs |
| 2026-12-05 | Implemented F04 authentication UI previews and browser verification | Added local-only validation routes, verified responsive and regression behavior, and documented remaining integration work |
| 2026-12-05 | Implemented F05 dashboard UI and regression checks | Added illustrative metrics, responsive Recharts panels, account/activity previews, resolved the carried lint warning, and documented deferred integrations |
| 2026-12-05 | Implemented F07 Contacts UI and recovered relationship state consistency | Added local contact management, ID-based company links, cross-view state, browser regression coverage, and current issue tracking |
| 2026-12-05 | Implemented F08 Leads management UI and issue recovery | Added local lead management linked to shared company/contact examples, detail history, responsive checks, and updated issue tracking |
| 2026-12-05 | Implemented F09 Campaign management UI and recovered illustrative lead scoring | Added local campaign workflows and stable account associations, and derived sample lead scores from activities |
| 2026-12-07 | Return HTTP 503 while MongoDB is unavailable | Avoid misleading registration 500 responses and long Mongoose buffer waits when Atlas cannot be reached |
| 2026-12-07 | Sync the ignored backend Mongo URI and retry transient startup failures | Use the supplied Atlas-generated URI securely and recover after transient TLS/network failures |
| 2026-12-07 | Verify live registration and login against Atlas | Created a test sales representative through the public auth API and confirmed the account can log in |
| 2026-12-07 | Recover F10 API-backed modules and test coverage | Connected workspace pages to persisted API data, completed task/analytics/notification/settings flows, and added frontend/backend test suites |
| 2026-12-07 | Patch frontend WebSocket dependency advisory | Apply a compatible `ws` 8.23.x override after npm audit reported a denial-of-service vulnerability |
| 2026-12-07 | Complete F11 isolated API persistence acceptance | Add a guarded MongoDB suite, fix Mongoose 9 activity-score updates, verify CRUD/RBAC/relationships/scoring, and document deployment setup |
| 2026-12-07 | Make reverse-proxy IP trust explicit for safe rate limiting | Ignore forwarded IP headers by default and allow only explicitly configured proxy IPs/CIDRs |
| 2026-12-07 | Keep notification and task API failures from appearing empty | Hide zero summaries and success-shaped empty states when the underlying reads fail |
| 2026-12-07 | Close F12 production hardening | Verify rate limiting, trusted-proxy safeguards, production defaults, and desktop/mobile failure states while documenting single-instance limits |
| 2026-12-07 | Complete F13 workspace search | Search existing CRM collections from the top bar with keyboard navigation and mobile access |
| 2026-12-07 | Improve F14 analytics failure consistency | Clear stale dashboard/analytics reports after failed refreshes and recheck release blockers |
| 2026-12-07 | Complete F15 local release checks | Re-run backend suite, inspect blocker prerequisites, and document the external release gates that remain unavailable |
| 2026-12-07 | Verify final frontend and local demo access | Re-run frontend checks, confirm the local Vite URL, and record the browser automation limitation and API prerequisites |
| 2026-12-07 | Complete B01 backend audit | Review backend modules and run safe tests; record one activity request-validation gap and carry external release blockers forward |
| 2026-12-07 | Harden activity ingestion consistency | Validate and bound ingestion requests, limit request volume, and transact event, score, optional lead, and notification writes |
| 2026-12-07 | Patch backend development dependency advisories | Apply a scoped `nodemon`/`minimatch` override and verify npm audit |
| 2026-12-07 | Close additional F11 review gaps | Add four-role isolated route checks, fix mobile auth overflow, and record current verification blockers |
| 2026-12-07 | Harden F11 final acceptance paths | Reject unsafe/partial integration configuration, test reset-email failure paths, and validate required production settings before startup |
| 2026-12-07 | Block demo seeding in production | Prevent predictable demo credentials and role fixtures from being created or reactivated in production; make seed failures visible to automation |
| 2026-12-07 | Harden API abuse and failure paths | Throttle authentication routes, bound MongoDB pagination, reject malformed auth bodies, and surface failed notification/task/campaign reads |

F11 remains open because the isolated role matrix and live email delivery need external credentials, npm audit cannot reach its advisory endpoint in this environment, and no authorized hosting target is selected for smoke testing. Do not describe F11 as complete.

## B03 Verification and Changelog
- PASS: focused live Socket.IO test validates active JWT/session-cookie handshakes, rejects missing/invalid/inactive/stale sessions, isolates user rooms, and confirms recipient-only notification delivery. User lookup is mocked; Atlas-backed delivery is unverified.
- PASS: B02 activity checks accept exactly 16 KiB, reject larger payloads with 413, allow 300 requests per IP per minute, and reject the 301st with 429. A separate limiter instance has an independent counter; Mongo transaction persistence remains unit-mocked.
- BLOCKED: Atlas persistence/four-role and authenticated browser-to-API workflows; no dedicated test URI, unique disposable DB, or explicit drop opt-in is configured. The project database was not used.
- BLOCKED: live Resend and deployment checks; provider and hosting settings are absent. npm audits were not retried because registry access was previously unavailable.
| Date | Change | Reason |
|---|---|---|
| 2026-12-07 | Verify authenticated Socket.IO notification delivery | Add a live local connection test for session validation, room isolation, and recipient-specific delivery |

## B04 Acceptance Status
- PASS: backend suite 38 passed, 0 failed, 1 guarded Atlas test skipped; frontend suite 8 passed; lint, build, and `git diff --check` passed.
- PASS: API bearer-token and session-cookie authentication; existing role-permission unit checks; trusted-proxy safeguards; activity request validation/size/rate boundaries; simulated failed-notification transaction abort with no socket publication.
- BLOCKED: the attached Atlas URI shares its username and host with the project URI and does not select a disposable `marketpulse_f11_test_<16 lowercase hex>` database. `MONGODB_TEST_URI`, `MONGODB_TEST_DB`, and `MONGODB_TEST_ALLOW_DROP=1` are absent. No project database was used.
- BLOCKED: real transaction rollback/persistence, full four-role CRUD, database-backed Socket.IO, and authenticated browser workflows across Companies, Contacts, Leads, Campaigns, Tasks, and Notifications need a separate replica-set test account/database.
- BLOCKED: live Resend needs provider key, verified sender, and production HTTPS frontend URL; deployment needs an authorized target. npm audits were not repeated because registry connectivity was previously unavailable.
| Date | Change | Reason |
|---|---|---|
| 2026-12-07 | Verify B04 auth and transaction failure paths | Confirm session-cookie API access and no post-failure socket publication while recording external database acceptance blockers |

## B05 Real Atlas and E2E Acceptance
- BLOCKED: shell and `backend/.env` contain no `MONGODB_TEST_URI`, `MONGODB_TEST_DB`, or `MONGODB_TEST_ALLOW_DROP`. The attached Atlas credential matches the project URI's username and host and is not a separate test user; its database name does not match `marketpulse_f11_test_<16 lowercase hex>`. No project database was used.
- NOT RUN: guarded Atlas CRUD/persistence/relationship and four-role acceptance, actual transaction rollback, DB-backed Socket.IO user lookup/delivery, and authenticated browser workflows across Companies, Contacts, Leads, Campaigns, Tasks, and Notifications. `npm run test:integration` safely skipped the one guarded test because no test settings were present.
- PASS: backend automated checks 38 passed, 0 failed, 1 guarded integration test skipped; B04 evidence remains for activity boundaries, simulated transaction abort/no-publish, bearer/cookie auth, mocked Socket.IO isolation, role unit checks, and trusted proxies. Frontend tests/lint/build passed in B04; no frontend files changed in B05.
- BLOCKED: Resend API key, verified sender, production HTTPS frontend URL, and deployment target are absent. npm audits were not run because registry TCP/443 was previously unreachable; that blocker was not retried.
| Date | Change | Reason |
|---|---|---|
| 2026-12-07 | Check B05 real integration prerequisites | Avoid project-database writes and document why real Atlas/browser acceptance cannot run yet |

## B06 Backend Performance Review
- PASS: code review found that hourly due-task notifications issued one `Notification.findOne` per task before creating a record, despite the existing unique `dedupeKey` index. The check now attempts creation directly and lets the unique key handle concurrent repeats; the duplicate-key recovery lookup remains as a race fallback.
- PASS: notification list reads filter by `userId` and sort newest-first by `createdAt`. The model now defines `{ userId: 1, createdAt: -1 }`; its `userId` prefix replaces the redundant standalone `userId` index for new index builds.
- PASS: focused model/service regressions verify the compound index and no per-task existence query on the normal reminder path.
- PASS: full backend suite reports 40 passed, 0 failed, and 1 guarded Atlas test skipped; `git diff --check` passes.
- NOT RUN: no MongoDB query-plan or latency benchmark was run, so no measured speedup is claimed. Existing task summary queries were retained because the current test harness depends on their behavior and no query-plan evidence justified changing them.
- BLOCKED: Atlas persistence/index build verification still needs a dedicated test database; do not run index or destructive checks against the project database.
| Date | Change | Reason |
|---|---|---|
| 2026-12-07 | Reduce notification query work | Remove the reminder scheduler's per-task existence read and index the user notification sort path |

## B07 Performance Verification
- PASS: reminder checks now load only `_id`, `assignedTo`, `title`, and `dueDate`, then look up existing dedupe keys in batches of at most 500. The unique index remains the concurrency safeguard.
- PASS: safe mock-backed measurement used 501 due tasks across three runs: 3 task queries, 6 notification key lookups (2 per run), 502 recipient lookups and creates, and 0 normal-path `findOne` duplicate-key reads. Repeated tasks were skipped; changing one due timestamp produced one new reminder. These are model-call counts, not MongoDB latency measurements.
- PASS: focused regressions cover the compound schema index, 500-key batch bound, repeated-run deduplication, exact due-date changes, and duplicate-key race fallback without duplicate Socket.IO publication.
- PASS: full backend suite passed: 41 passed, 0 failed, 1 guarded Atlas integration test skipped; `git diff --check` passes.
- BLOCKED: no dedicated `MONGODB_TEST_URI`, `MONGODB_TEST_DB`, or `MONGODB_TEST_ALLOW_DROP=1` is configured. No MongoDB `explain()` plan, live index build, or database timing was run; the project DB was not used.
- NOT RUN: other query/index changes were not made because no safe query plan or measured hotspot demonstrated that they would help. Existing API, role, transaction, and pagination behavior was retained.
| Date | Change | Reason |
|---|---|---|
| 2026-12-07 | Verify notification reminder batching and deduplication | Bound lookup batches, measure safe model-call counts, and preserve idempotency across repeats and due-date changes |

## B08 Real MongoDB Performance Verification
- PASS: shell and `backend/.env` presence checks found no `MONGODB_TEST_URI`, `MONGODB_TEST_DB`, or `MONGODB_TEST_ALLOW_DROP`; no secret values were printed. Without the test URI, a separate test user could not be verified. No MongoDB connection or destructive operation was attempted.
- PASS: a focused guard test now verifies missing Atlas test credentials are rejected before connection configuration. Existing tests also verify the unique disposable database-name, separate-user, and explicit-drop guards.
- PASS: full backend suite passed: 42 passed, 0 failed, 1 guarded Atlas integration test skipped; notification schema and B07 mock regressions passed; `git diff --check` passes.
- BLOCKED: live `{ userId: 1, createdAt: -1 }` index verification, notification-list and reminder `explain()` plans, and actual MongoDB timing require the missing dedicated disposable test settings.
- NOT RUN: B07's mock call counts are retained as code-path measurements only. No live result exists to compare against them, and no performance gain is claimed.
- Carry to B09: supply a dedicated disposable Atlas test URI/user/database and explicit drop opt-in, then verify the index, query plans, and real notification-list/reminder timings without using the project DB.
| Date | Change | Reason |
|---|---|---|
| 2026-12-07 | Check isolated MongoDB performance prerequisites | Reject unsafe or incomplete test setup and record why live query-plan/index/timing checks remain blocked |

## B09 Live MongoDB Performance Verification
- BLOCKED: `MONGODB_TEST_URI`, `MONGODB_TEST_DB`, and `MONGODB_TEST_ALLOW_DROP` were absent from the shell and `backend/.env`. A separate test user could not be verified without the dedicated URI. No MongoDB connection, setup attempt, or destructive operation was made.
- NOT RUN: actual index details, notification-list/reminder `explain()` plans, and MongoDB query/reminder timings. There are no live measurements to compare with B07's mock call counts.
- PASS: safe prerequisite and mock-backed notification tests passed 4/4. The model schema declares `{ userId: 1, createdAt: -1 }`; this does not verify a live MongoDB index.
- PASS: `git diff --check` passes. No application code changed and no performance improvement is claimed.
- Historical B09 handoff (superseded by the consolidated recovery): Atlas performance verification remains blocked until isolated disposable credentials are supplied.
| Date | Change | Reason |
|---|---|---|
| 2026-12-07 | Recheck live MongoDB performance prerequisites | Stop safely when dedicated disposable Atlas settings are absent and carry the unverified measurements forward |

## B10 Atlas Prerequisites and Performance Verification
- BLOCKED: presence checks found `MONGODB_TEST_URI`, `MONGODB_TEST_DB`, `MONGODB_TEST_ALLOW_DROP`, and `ACTIVITY_INGESTION_KEY` absent from the shell and `backend/.env`. `JWT_SECRET` is present in the local backend environment. A separate test user could not be verified without the test URI. No MongoDB connection or destructive action was attempted.
- PASS: safe prerequisite-guard and mock-backed notification tests passed 4/4. The Mongoose schema declares `{ userId: 1, createdAt: -1 }`; no live MongoDB index is claimed.
- NOT RUN: live index inspection, notification-list/reminder `explain()` plans, and database timings or comparison with B07 mock counts.
- Local setup for a future authorized run: use a dedicated Atlas user restricted to a disposable test database, separate from the project user. In a local PowerShell session from `backend/`, set `MONGODB_TEST_URI` to that test user's URI, generate `MONGODB_TEST_DB` as below, set `MONGODB_TEST_ALLOW_DROP=1`, and ensure local `JWT_SECRET` and `ACTIVITY_INGESTION_KEY` are configured. Never paste or commit the URI. The integration test drops only the named test database.
  ```powershell
  $env:MONGODB_TEST_URI = '<dedicated Atlas test-user URI>'
  $env:MONGODB_TEST_DB = "marketpulse_f11_test_$([guid]::NewGuid().ToString('N').Substring(0,16))"
  $env:MONGODB_TEST_ALLOW_DROP = '1'
  npm.cmd run test:integration
  ```
- PASS: `git diff --check` passes; no application code changed and no performance improvement is claimed.
- Historical B10 handoff (superseded by the consolidated recovery): verify live index/query/timing evidence only after safe isolated test settings become available.
| Date | Change | Reason |
|---|---|---|
| 2026-12-08 | Record B10 Atlas prerequisite status and setup steps | Keep live MongoDB checks blocked until isolated credentials and explicit disposable-database opt-in exist |

## B11 Integration Readiness and Performance Verification
- BLOCKED: one prerequisite check found `MONGODB_TEST_URI`, `MONGODB_TEST_DB`, `MONGODB_TEST_ALLOW_DROP=1`, and `ACTIVITY_INGESTION_KEY` absent from shell and `backend/.env`. `JWT_SECRET` is present in `backend/.env`; a separate Atlas test user cannot be verified without the URI. No database connection or destructive operation was attempted.
- PASS: readiness review found the committed `mongoTestPrerequisiteGuard.test.js` imports `backend/config/mongoTestConfig.js`, but Git did not track that module. The existing guard module is now included so the committed test can load from a clean checkout.
- PASS: backend suite passed: 42 passed, 0 failed, 1 guarded Atlas test skipped; `git diff --check` passes.
- BLOCKED: live index verification, notification-list/reminder `explain()` plans, query/reminder timings, and comparison to B07 mock counts remain unavailable without the isolated database.
- Local setup: choose a unique `marketpulse_f11_test_<16 lowercase hex>` database name, then configure a dedicated Atlas test user for that exact disposable database with only the access needed by the guarded suite. Set `MONGODB_TEST_URI` to that user's URI and set `MONGODB_TEST_ALLOW_DROP=1` in the same local PowerShell session. Ensure `JWT_SECRET` and `ACTIVITY_INGESTION_KEY` are configured locally. Do not regenerate the database name while reusing a user scoped to a different name; never use the project user or disclose/commit the URI.
- Historical B11 handoff: live Atlas performance checks remain blocked until the disposable test prerequisites exist. The consolidated recovery revived B01-B05 for review; no project database is eligible for destructive tests.
| Date | Change | Reason |
|---|---|---|
| 2026-12-08 | Track the Mongo test guard and record B11 readiness | Make the committed guard test work in a clean checkout and document why live Atlas verification remains blocked |

## B12 Final Performance Verification Checkpoint
- PASS: reminder matching remains bounded to 500 tasks and at most 1,500 candidate keys per batch (exact key plus two legacy date keys).
- PASS: one prerequisite-presence check found `MONGODB_TEST_URI`, `MONGODB_TEST_DB`, `MONGODB_TEST_ALLOW_DROP=1`, and `ACTIVITY_INGESTION_KEY` missing from the shell and `backend/.env`; `JWT_SECRET` is present only in local `backend/.env`. No MongoDB connection or destructive action was attempted.
- PASS: final readiness review confirmed the B11 clean-checkout guard dependency is tracked. The notification schema declares `{ userId: 1, createdAt: -1 }`; this is code-level evidence only.
- PASS: fixed a rollout deduplication gap. Reminder lookup now recognizes the legacy date-only key for records created within the prior 24 hours, while new reminders keep their exact due-date key. A regression verifies recent legacy records suppress duplicates and stale legacy records do not.
- PASS: focused notification and prerequisite guard tests passed 5/5. Full backend suite passed 43, failed 0, with 1 guarded MongoDB integration test skipped. `git diff --check` passed (see B12 final verification).
- BLOCKED: live index details, notification-list/reminder `explain()` plans, actual query/reminder timings, transaction persistence, and comparison to B07 mock counts. No live performance result or speedup is claimed. B07's mock call counts remain 3 task queries, 6 batched notification-key queries, 502 recipient lookups/creates, and 0 normal-path `findOne` reads for the 501-task/three-run scenario; these are not timings.
- BLOCKED: external release checks remain dependent on an authorized disposable Atlas configuration, Resend API key/verified sender/HTTPS frontend URL, npm registry access for fresh audits, and an authorized deployment target. Do not retry absent prerequisites or use the project database.
- Historical B12 status: code-level performance review is complete for the reviewed implementation. Live Atlas verification remains externally blocked. The consolidated recovery revived B01-B05 for review; no additional milestone is needed just to repeat missing prerequisite checks.
| Date | Change | Reason |
|---|---|---|
| 2026-12-08 | Close B12 code review and preserve reminder deduplication across key-format rollout | Fix the verified legacy-key compatibility gap and record live Atlas checks as blocked by missing isolated credentials |

## Final Consolidated Recovery Review (F01-F15 and B01-B12)
- PASS: code review confirms the implemented frontend routes cover authentication, dashboard, Companies, Contacts, Leads, Campaigns, Tasks, Analytics, Notifications, and Settings. Login and registration submit the backend field names; auth sessions use the HttpOnly cookie with `withCredentials`. Backend auth tests verify bearer-token and cookie access, registration role enforcement, session invalidation, reset-token protections, and safe responses.
- PASS: final local verification: backend 45 passed, 0 failed, 1 guarded Atlas test skipped; frontend component/domain tests 19 passed, 0 failed; frontend lint/build and `git diff --check` passed. Earlier login screenshots cover 1440x1000 and nominal 390x844 only. Component tests are jsdom tests, not browser or assistive-technology acceptance.
- PASS: fresh backend and frontend `npm audit --json` each reported 0 vulnerabilities (backend: 147 dependencies; frontend: 220 dependencies). Audits ran successfully after remote registry access was restored.
- PASS: company create/update reject client-supplied `intentScore`; backend activity ingestion remains the score source. Contact detail authorization reads the populated company `assignedTo` field without a second lookup, then removes that authorization-only field from the response to preserve the API shape. Focused regressions cover both changes.
- PASS: route and model review confirms API-backed collection flows and relationship validation are implemented. Mock-backed tests exercise role denials and transaction failure/no-publication behavior. Socket.IO local client tests verify active JWT/session-cookie handshake, per-user rooms and notification isolation; database-backed user lookup is mocked. Final remediation covers connected-session expiry and revocation.
- PASS: activity boundary tests verify empty/array/null bodies return 400, exactly 16 KiB reaches validation, oversized bodies return 413, and the 301st request in a minute returns 429. The limit remains process-local; shared storage is needed for multiple instances. Trusted proxies remain disabled by default; IPv4 ranges broader than /24 and IPv6 ranges broader than /64 are rejected.
- BLOCKED: the latest prerequisite check found `MONGODB_TEST_URI`, `MONGODB_TEST_DB`, `MONGODB_TEST_ALLOW_DROP=1`, and `ACTIVITY_INGESTION_KEY` absent from the shell and local backend environment; `JWT_SECRET` is present only in ignored `backend/.env`. The guarded Atlas suite skipped. A separate read-only ping using the supplied conditions file failed with `MongoNetworkError`; no database records were changed. Real CRUD/persistence/relationships, the complete four-role Atlas matrix, replica-set transaction rollback, actual MongoDB-backed Socket.IO lookup, and authenticated browser-to-API workflows remain unverified.
- BLOCKED: the schema declares `{ userId: 1, createdAt: -1 }`, but live index existence, notification-list/reminder `explain()` plans, and real timings are unverified. B07 mock counts remain 3 Task queries, 6 notification-key lookups, 502 recipient lookups/creates, and 0 normal-path `findOne` reads for 501 tasks across three runs; these are call counts, not timings or speedups. Reminder deduplication tests include exact due-date keys, repeated runs, legacy date-only keys, stale keys, and duplicate-key race behavior.
- BLOCKED: no Resend API key, verified sender, or production HTTPS frontend URL is configured; no deployment target was authorized. Mock email tests pass, but live delivery and deployment smoke checks were not performed.
- NOT RUN: full authenticated browser review of login-to-CRUD workflows across dashboard, analytics, companies, contacts and search at desktop and mobile; screen-reader and assistive-technology testing.
- Production readiness: NOT ACCEPTED. Code-level tests, builds, and dependency audits pass, while mandatory database, live email, deployment, and authenticated browser checks remain blocked or unverified. Keep B01-B05 revived but externally blocked; no additional milestone is needed solely to repeat missing prerequisites.
| Date | Change | Reason |
|---|---|---|
| 2026-12-08 | Consolidate F01-F15/B01-B12 code review and acceptance evidence | Record verified local fixes separately from external checks that need isolated credentials or authorized infrastructure |
| 2026-12-08 | Remediate socket sessions, proxy boundaries and UI regressions | Revoke active sockets on session invalidation, constrain trusted CIDRs and add focused regression tests |
| 2026-12-08 | Verify recovery remediation | Backend 45 passed/1 guarded Atlas skip; frontend 19 passed; lint/build/diff-check passed. |
| 2026-12-08 | Add frontend component regression testing | Add dev-only jsdom/Testing Library tooling and cover search, dashboard, analytics, notifications, campaign and task async states |
| 2026-12-08 | Preserve contact-detail API response shape | Use company ownership for sales-rep authorization without returning the authorization-only field |
| 2026-12-08 | Refresh dependency audit evidence | Backend and frontend npm audits both completed with zero reported vulnerabilities |
