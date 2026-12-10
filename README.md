# MarketPulse
> Build. Analyze. Prioritize. Convert.

AI-Powered B2B Sales & Marketing Intelligence Platform built with the MERN stack.

## Project Overview
MarketPulse is a MERN-based B2B sales and marketing intelligence application. It helps teams manage target companies and contacts, capture engagement activity, calculate buying intent scores, run account campaigns, assign follow-up tasks, receive notifications, and review role-aware analytics.

## Problem Statement
Sales and marketing teams often store prospect information across separate tools and cannot quickly identify which accounts are ready for follow-up. MarketPulse provides one workspace for account data, engagement signals, lead progress, campaign targets, and team tasks.

## Application Features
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

## Installation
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
If `backend/.env` already exists, keep it and edit only the settings you intend to change; do not replace it with the template.

## Run Locally
Start the backend locally with automatic restarts (the `dev` script selects development mode):

```bash
cd backend
npm run dev
```

Start the backend in a deployment only after setting `NODE_ENV=production` and all required production values:

```bash
cd backend
npm start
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
| React Router | Handle frontend navigation | Frontend/src/routes |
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
- [Security and Reliability Assessment](docs/security-reliability-assessment.md)
- [Email Integration Assessment](docs/email-integration-assessment.md)
- [Production Readiness Register](docs/production-readiness-register.md)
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
| `NODE_ENV` | Required by backend startup. Use `development` with `npm run dev`; `npm start` requires exactly `production`. |
| `PORT` | Express server port; defaults to `5000` |
| `MONGODB_URI` | Required for backend startup in every mode. Use a local replica-set URI for development or an approved deployment database URI. |
| `CORS_ORIGIN` | Optional in development (defaults to the two local Vite origins); required in production as comma-separated HTTPS origins including `FRONTEND_URL`. |
| `JWT_SECRET` | Required for authentication; production validation requires at least 32 characters. Use a unique secret and never reuse the template placeholder. |
| `ADMIN_EMAIL` | Initial admin account email |
| `ADMIN_PASSWORD` | Admin bootstrap password; `npm run seed:admin` rejects the template placeholder and passwords shorter than 12 characters. Existing account passwords are not changed by the seed command. |
| `FRONTEND_URL` | Origin used to build reset links; required in production and must be an HTTPS origin without a path. |
| `EMAIL_API_KEY` | Optional for local development; required by production validation for password-reset delivery. |
| `EMAIL_FROM` | Sender address used by password-reset email; required by production validation and must be verified with the provider. |
| `EMAIL_API_URL` | Optional provider endpoint (defaults to Resend) |
| `ACTIVITY_INGESTION_KEY` | Key required by the public activity ingestion endpoint; production validation requires at least 32 characters. |
| `TRUST_PROXY_CIDRS` | Optional comma-separated IPs/CIDRs for the exact reverse proxies in front of the backend; unset means forwarded IP headers are ignored |

### Configuration details

- `MONGODB_URI` (backend/app.js): required in development and production. Use `mongodb://` for a local replica-set URI or `mongodb+srv://` for a managed MongoDB cluster. Activity ingestion uses transactions, so a standalone MongoDB process is insufficient. Keep credentials in the ignored `.env` or an authorized secret store. `MONGODB_TEST_URI` is only for isolated tests and must target the exact test database.
- `JWT_SECRET` (backend/utils/generateToken.js, backend/middleware/authMiddleware.js): signs and verifies login tokens. Production requires at least 32 characters; generate a unique random value and never reuse an example value.
- `ACTIVITY_INGESTION_KEY` (backend/controllers/activityController.js): sent in the `x-activity-key` header to `POST /api/activities`; production requires at least 32 characters. Provide it only to the authorized activity-ingestion client.
- `CORS_ORIGIN` (backend/app.js): comma-separated origin URLs with no paths. In production use HTTPS origins and include the exact `FRONTEND_URL` origin.
- `FRONTEND_URL` (backend/controllers/authController.js): used to construct password-reset links; production requires an HTTPS origin without a path.
- `EMAIL_API_KEY`, `EMAIL_FROM`, and optional `EMAIL_API_URL` (backend/services/emailService.js): used only for password-reset messages. The current default is the Resend email API. Create a provider API key, verify the sender domain/address with that provider, then set the key and verified sender in the deployment secret store. Keep `EMAIL_API_URL` unset to use the current default or set it to a trusted HTTPS-compatible endpoint. Do not send a test message until an inbox and send approval are authorized.
- `VITE_API_URL` (frontend/src/services/api.js): set before the frontend production build to the HTTPS API origin, for example `https://api.your-domain.example`. The example host is a placeholder; production builds reject localhost and non-HTTPS URLs.

The frontend accepts `VITE_API_URL` in `frontend/.env` to override the API base URL; otherwise it uses `http://localhost:5000` during development. A production build fails unless `VITE_API_URL` is a non-local HTTPS API origin. `MONGODB_URI` is required for backend startup in all modes. Use `MONGODB_TEST_URI` only for an explicitly isolated database test, after verifying its database name. `JWT_SECRET` signs authentication tokens. Production startup requires `NODE_ENV=production` and validates configuration before connecting. `npm run dev` is the local development command; `npm start` is production-only. All `.env.example` values are placeholders, not credentials. Never overwrite an existing local `.env`.

For production, set `NODE_ENV=production`, `MONGODB_URI`, a unique `JWT_SECRET` of at least 32 characters, the exact deployed frontend HTTPS origin in both `CORS_ORIGIN` and `FRONTEND_URL`, an `ACTIVITY_INGESTION_KEY` of at least 32 characters, `EMAIL_API_KEY`, and a provider-verified `EMAIL_FROM`. The current production validator requires email settings at startup. Set a non-local HTTPS `VITE_API_URL` before the frontend build. HTTPS is required for production session cookies. Supply secrets through the deployment platform's secret store; never copy `.env` into a deployment artifact.

Authentication requests are throttled per process: registration and password-reset requests allow 5 per IP per 15 minutes; login and reset submissions allow 10 per IP per 15 minutes. Excess requests receive HTTP 429 with `Retry-After`. Buckets are held in a bounded in-memory map, so limits reset on restart and are not shared across backend instances. Run one backend instance or add a shared store before scaling horizontally. Express ignores forwarded IP headers by default. When a reverse proxy is used, set `TRUST_PROXY_CIDRS` to the exact proxy IPs/CIDRs; do not use `true`, wildcards, or ranges that include untrusted clients. The proxy must replace incoming forwarded-IP headers, and the backend should not be reachable around that proxy. An unset or invalid setting cannot enable forwarded-IP trust.

Collection endpoints reject malformed pagination values and cap page size at 100 and offset (`skip`) at 1,000,000 rows to bound MongoDB work.

Activity ingestion accepts JSON objects up to 16 KiB (the general API parser is capped at 1 MiB), validates body shape before controller access, and is limited to 300 requests per client IP per minute per backend process. Activity, intent score, optional contact-form lead, and high-intent notification records commit in one MongoDB transaction. Socket.IO notification publication occurs only after commit. Use Atlas or a MongoDB replica set; configure a shared rate-limit store before horizontally scaling ingestion.

## Database Models
The application uses MongoDB collections through Mongoose. See [Database Design](docs/database-design.md) for fields, relationships, indexes, validation, and unresolved decisions.

MongoDB uses one Mongoose connection call in `backend/app.js`, configured by `MONGODB_URI` in `backend/.env`. `backend/server.js` starts the HTTP and Socket.IO listeners only after the connection succeeds; startup exits with a clear error if connection fails. The models, CRUD controllers/routes, and database availability middleware remain. The dedicated live-acceptance harness was removed; automated backend tests mock database operations. On 2026-12-09, temporary presentation records were removed from verified isolated database `marketpulse_crud_test` by exact IDs. Collections, indexes, two user records, and five older acceptance notifications were preserved. No application or production database was used.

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
3. Run `npm run dev` for local development. In deployments, set `NODE_ENV=production` and all required values before running `npm start`.
4. Check the API health endpoint at `http://localhost:5000/api/health`.
5. Start the frontend with `npm run dev`.

The API reads `PORT` and `MONGODB_URI` from `backend/.env` and uses port `5000` when no port is configured. Verify `/api/health` reports `database: connected` before using database-backed routes. The backend stops its reminder timer, Socket.IO, HTTP listener, and MongoDB connection on SIGINT/SIGTERM.

To create or update the admin account, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`, then run:

```bash
cd backend
npm run seed:admin
```

To add fictional records for a product demo, first ensure `MONGODB_URI` resolves to the intended development database named `test` and that an active user exists. In PowerShell, run `$env:NODE_ENV='development'; npm run seed:demo` from `backend/` (this sets the mode only for that command). The command is additive and repeatable: it inserts fixed-ID companies, contacts, leads, activities, campaigns, campaign targets, tasks, and notifications without overwriting existing records or creating login accounts. It refuses production mode and any database whose name is not `test`. Seeded companies, contacts, and opportunities are fictional; no real customer data is included.

Company APIs are available under `/api/companies` and require a Bearer token.

## API Overview
- `/api/auth` — registration, login, profile, password change
- `/api/companies` — company CRUD and archive
- `/api/contacts` — contact CRUD and search
- `/api/leads` — lead CRUD, notes, assignment, and status changes
- `/api/activities` — API-key-protected activity ingestion and protected activity history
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

The automated tests use Node's built-in test runner. Frontend tests preload jsdom from `tests/setup.js`; focused React component tests use React Testing Library and user-event, loading actual JSX modules through the Vite SSR module loader. Backend endpoint tests mock Mongoose calls; they verify request behavior, validation, and authorization, but do not prove live MongoDB persistence. No permanent database-writing integration suite is included. A production frontend build requires a valid HTTPS `VITE_API_URL`; use an authorized deployment API origin rather than a placeholder.



Chrome headless responsive review opened the authenticated dashboard at 1440px, 900px, and 390px. The document and body did not overflow horizontally. The 390px review found and fixed an overflow in the mobile authentication layout; the corrected page measures 390px wide at a 390px viewport. No project-database writes were made for browser review.

Password reset has provider-mocked coverage for the default Resend endpoint and bearer/payload format, missing credentials, HTTP failure, network failure, provider timeout, generic production responses, hashed/expiring/one-use reset tokens, and the frontend `/reset-password` screen. The screen rendered in headless Chrome; the reset controller/API behaviors are automated. No live email was sent. Production requires a valid provider key, provider-verified sender address, and deployed HTTPS frontend origin; `EMAIL_API_URL` is optional and defaults to `https://api.resend.com/emails`.

Backend startup now requires an explicit runtime mode: `npm start` requires `NODE_ENV=production`, and `npm run dev` is the local development entry point. Production validation runs before a database connection and checks `MONGODB_URI`, `JWT_SECRET` and `ACTIVITY_INGESTION_KEY` lengths, HTTPS CORS/frontend origins, email key/sender, and an optional HTTPS email endpoint. The latest production-start check failed before opening a listener because `ACTIVITY_INGESTION_KEY`, `CORS_ORIGIN`, `FRONTEND_URL`, and `EMAIL_API_KEY` were missing and `JWT_SECRET` was below the 32-character minimum. No secret values were printed or changed.

Fresh online `npm audit` checks completed on 2026-12-09: backend 0 vulnerabilities across 147 dependency entries; frontend 0 across 220. An earlier restricted-network attempt was blocked with OS `EACCES`; no dependency updates were needed. Vercel and Render configuration is prepared, but account connections, production secrets, and deployment verification remain outstanding; no external infrastructure has been changed.

Full npm audits on 2026-12-07 reported zero vulnerabilities after applying compatible overrides for frontend Socket.IO `ws` and backend `nodemon`'s `minimatch` dependencies.

Production password-reset email is not active until `EMAIL_API_KEY`, a provider-verified `EMAIL_FROM`, and `FRONTEND_URL` are configured. The development-only reset URL is never returned in production mode; authentication responses use `Cache-Control: no-store`. The repository no longer includes a permanent database-writing integration harness; isolated live acceptance uses temporary scripts and exact-ID cleanup. Never use the application database for acceptance writes.

## Deployment

The deployment configuration uses Vercel for the Vite frontend and Render for the Express, MongoDB, and Socket.IO backend. `frontend/vercel.json` routes frontend paths back to the React entry point. The root `render.yaml` defines the backend service and keeps secret values out of Git.

Connect the GitHub repository in both hosting accounts. Create the Vercel project first with project root `frontend`, framework preset Vite, build command `npm run build`, and output directory `dist`. Set `VITE_API_URL` temporarily to a valid HTTPS origin so the initial frontend build can complete, then record the Vercel site origin. Create the Render Blueprint and provide the exact Vercel origin for both `FRONTEND_URL` and `CORS_ORIGIN`. After Render assigns the API URL, replace Vercel's temporary `VITE_API_URL` with that API origin and redeploy the frontend.

During Render Blueprint creation, provide a dedicated production `MONGODB_URI`, `CORS_ORIGIN`, `FRONTEND_URL`, `EMAIL_API_KEY`, and a provider-verified `EMAIL_FROM` through Render's secret prompts. Render generates unique production `JWT_SECRET` and `ACTIVITY_INGESTION_KEY` values. Never use `MONGODB_TEST_URI` or the local `MONGODB_URI` that targets the `test` database for deployment. The production validator also requires email settings even when password-reset delivery is not being used.

The blueprint selects Render's free backend plan to avoid creating a paid service without an explicit budget. Free web services sleep after 15 minutes without inbound traffic, so Socket.IO connections drop while asleep and the in-process reminder scheduler pauses. Use an always-on paid plan if those features must run continuously; review the provider's current pricing before upgrading. Verify `GET /api/health` returns HTTP 200 and `database: connected`, then check login, cookie behavior, and the deployed API from the Vercel frontend. Do not send a live reset email without a designated inbox and explicit send approval.

Live password-reset delivery and staging smoke testing remain open. A complete fresh browser workflow pass is also outstanding; the scoped isolated browser/API checks above are historical evidence, and backend mock tests remain a separate regression layer.

## Prior Acceptance Evidence (2026-12-08)

This section records the previous run. Current statuses and fresh evidence are in [the consolidated readiness register](docs/production-readiness-register.md).

- Live database access used only `MONGODB_TEST_URI`; the parsed database name and connected Mongoose database were both exactly `marketpulse_crud_test`. Read-only ping succeeded. No production URI was used.
- A one-off HTTP acceptance run passed 37 checks for company, contact, lead, campaign/account, task, notification, activity, role, relationship, rollback, and reconnect persistence behavior. Follow-up live route checks passed user create/update, contact/lead/task delete, campaign/company archive, and role denial for company archive. An injected notification insert failure in the activity route returned HTTP 500 and MongoDB rolled back both the activity and company score update.
- Live API validation checks rejected a client-supplied company intent score, malformed contact email, invalid lead status, and reversed campaign dates with HTTP 400.
- Cleanup removed only the run's tracked test IDs; exact-ID verification passed. No database, collection, or unrelated record was dropped or reset.
- Live Socket.IO verification passed database-backed user authentication, per-user room isolation, token-version revocation disconnect, and rejection of a revoked token. The two temporary users were deleted by exact ID.
- The notification compound index `{ userId: 1, createdAt: -1 }` exists. Read-only `explain('executionStats')` ran for notification list, due-task range, and reminder dedupe-key queries. The isolated database was empty after cleanup: each plan returned 0 documents and examined 0 keys/documents. Ten notification-list queries measured 12.435–15.717 ms, median 13.853 ms (client-observed wall time, not server execution time). B07's 501-task mock benchmark recorded 3 Task queries, 6 notification-key lookups, 502 recipient lookups/creates, and 0 normal-path `findOne` reads; those counts are not comparable latency measurements.
- Backend tests: 41 passed, 0 failed; 61 backend JavaScript files passed `node --check`. At that time frontend tests: 19 passed, 0 failed; lint and build passed. The 2026-12-07 online dependency audits reported 0 vulnerabilities.
- Safe startup was checked with a deliberately unreachable local MongoDB endpoint: startup exited 1 with `ECONNREFUSED`, and port 55127 remained closed. No listener was opened before database connection success.
- On 2026-12-08, Chrome 158 was started with a local DevTools Protocol endpoint. The Admin, Sales Manager, Sales Representative, and Marketing Manager signed in through the browser. Contacts and leads completed create/list/update/delete flows; campaigns completed create/read/update/archive; tasks completed create/read/update/delete. The task list displayed its company, contact, lead, and campaign relationships. The Sales Representative had no campaign management controls and a protected campaign-create request returned 403.
- The same browser run injected a temporary DevTools-only HTTP 503 for `GET /api/companies`, displayed the Companies error state, removed the interception, and clicked Retry. The real request returned 200 and `/api/health` reported the database connected. This proves UI recovery, not a backend-generated 503. No genuine backend 503 occurred during the run; its prior cause remains unknown. The database availability middleware returns 503 when Mongoose is not connected, but historical logs are unavailable to establish whether that condition caused the earlier response.
- Browser test records and accounts were removed from `marketpulse_crud_test` by exact IDs. Final counts were zero for users, companies, contacts, leads, campaigns, tasks, and campaign accounts; the three pre-existing notifications were preserved.
- Backend tests: 41 passed. Frontend tests: 19 passed. Frontend lint and production build passed. These regressions supplement, but do not replace, the browser and live database evidence above.
- Live email delivery remains unverified. Current environment details and required inputs are in the consolidated register. Staging and current registry-backed audit status were not verified in that run.
- No application code changed during this acceptance. MarketPulse is **not fully accepted** until live test-recipient email delivery and staging smoke testing are verified; the cause of the earlier real 503 also remains unconfirmed.

## Consolidated Recovery Review (2026-12-09)

- Added two meaningful React component tests for `/api/auth/me` session loading/restoration/expiration and login validation, server failure, retry, and successful navigation. No dependencies were added.
- Frontend tests now report 21 passed; `npm.cmd run lint` and `npm.cmd run build` pass. Backend tests report 41 passed.
- Fresh isolated Atlas checks used only `MONGODB_TEST_URI`, verified the connected database name `marketpulse_crud_test`, passed scoped HTTP CRUD/authorization checks, transaction rollback, database-authenticated Socket.IO delivery/revocation, index verification, and exact-ID cleanup. One initial check correctly hit the company archive guard while a campaign target remained; removing the target first allowed campaign/company archival.
- `explain('executionStats')` used real reads. Notification list selected the compound user/date index; reminder due-date used `dueDate_1`; dedupe lookup used `dedupeKey_1`. Ten actual client-observed reads each measured medians of 18.822 ms (notifications), 15.759 ms (due-task range), and 14.502 ms (dedupe). The due-task and dedupe datasets were empty, so these numbers are not production-scale benchmarks.
- Production configuration still fails locally; live email, complete browser acceptance, and staging remain blocked or unverified. Fresh online audits completed with zero findings. See [the task register](docs/production-readiness-register.md) for current dependencies and acceptance criteria.
- Worktree before these edits was clean on `main`, commit `52a3594`; local `origin/main` tracking refs showed no ahead/behind commits. No commit, push, deployment, or production write was made.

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
- Backend models, authentication, role-aware API routes/controllers, and database-backed modules remain in place.
- `backend/app.js` calls `mongoose.connect()` once using `MONGODB_URI`; `backend/server.js` waits for success before listening.
- The MongoDB-specific acceptance harness and its test-only configuration were removed. Existing API tests use mocked Mongoose methods.
- Optional demo-data seeding and its fixed-credential manual API script were removed; the admin bootstrap command remains.
- The application `MONGODB_URI` has no explicit database path and selects its default database; final acceptance did not use it. All live writes used only the separately configured `MONGODB_TEST_URI` targeting `marketpulse_crud_test`.
- Read-only live check outside the restricted sandbox: Node SRV/TXT lookups succeeded in 5 ms; TCP handshakes to all three Atlas hosts on 27017 succeeded in 23–26 ms; public TCP/443 succeeded. Mongoose connect plus `admin().ping()` succeeded against `test` (234 ms connect, 252 ms total). The app connection method plus `GET /api/health` returned HTTP 200 with `database: connected` (249 ms).
- Sandbox comparison: Node SRV/TXT returned `ETIMEOUT` after 22.165 s and Node `dns.lookup` returned `ENOTFOUND`; Windows `Resolve-DnsName` resolved three SRV records (299 ms) and one TXT record (20 ms). TCP probes to Atlas 27017 and public HTTPS 443 returned `SocketError.AccessDenied`. This identifies the prior failure as sandbox network policy, not an Atlas allowlist or application defect.
- `npm.cmd start` inside the restricted sandbox exited with code 1 at the 15-second watchdog; port 5000 was not listening. The listener is only created after connection succeeds.
- Isolated test URI was present and verified; live acceptance evidence is recorded above. No application database writes were made.
- Historical F10 regression: backend 41 passed; frontend 19 passed; frontend lint/build passed; 61 backend JS syntax checks and `git diff --check` passed. Current final hardening results are summarized in the latest section above and readiness register.

### MongoDB connectivity commands and evidence
Diagnostics used a temporary `node -` script that loaded `MONGODB_URI` in memory, printed only the URI scheme/host (never credentials), and independently timed Node `dns.Resolver.resolveSrv()` and `resolveTxt()`. Windows DNS was checked with `Resolve-DnsName -Type SRV/TXT -QuickTimeout`. TCP handshakes used PowerShell `.NET TcpClient.BeginConnect()` for each SRV target on port 27017 and public controls on port 443. The read-only MongoDB probe used `mongoose.connect()` followed only by `mongoose.connection.db.admin().ping()`. The app-health probe called `app.connectToDatabase()` and `GET /api/health` on an ephemeral loopback listener; it did not start the due-task notification scheduler.

Conclusion: the underlying Windows network and Atlas access are working; the previous failure occurred inside the restricted command sandbox, which denied outbound sockets and Node DNS queries. A live MongoDB ping and app health check succeeded outside it. No TLS/authentication failure was observed; successful Mongoose connection and ping verify both for this configured URI. CRUD persistence remains untested by design.

### CRUD coverage review (code and mocked tests)

| Module | Existing operations and authorization |
|---|---|
| Users | Public registration creates `sales_rep`; admin APIs list/create/update users; users can read/update their own profile and settings. No user-delete route exists. |
| Companies | List/detail for all roles; admin and sales managers create/update; admin archives. Archive is blocked while related contacts, leads, tasks, or campaign accounts remain. |
| Contacts | Authenticated list/detail; admin, sales managers, and sales reps create/update/delete. Contacts reference a company. |
| Leads | Authenticated list/detail; admin, sales managers, and sales reps create/update and change status/add notes; admin and sales managers delete. Delete is blocked while tasks reference the lead. Leads reference company, optional contact, and users. |
| Campaigns | Authenticated list/detail; admin and marketing managers create/update/launch/archive and update target-account status. Campaign accounts are managed through campaign routes, not a standalone API. |
| Tasks | Authenticated list/detail; all four roles create/update/complete; admin, sales managers, and marketing managers delete. Tasks can reference users, companies, leads, contacts, and campaigns. |
| Notifications | Authenticated users list, read/unread, mark all read, and delete their own notifications. Creation is internal to application workflows. |
| Activities | Guarded ingestion creates activity records and lists them for authenticated users; there are no update/delete routes. Ingestion transactionally updates company intent score and can create a lead and notification. |
| Analytics | Read-only dashboard and overview aggregations. |
| Campaign accounts | Created/updated internally through campaign launch and nested status endpoints; unique campaign/company relationship. |

This is a route/controller/model review, not live CRUD acceptance. The 41 passing backend tests use mocked Mongoose methods for endpoint, validation, transaction-flow, and role behavior; they do not establish database persistence. No CRUD operation or cleanup write was attempted against the application database.

### Prerequisite for live CRUD acceptance

No isolated test database settings are present in the shell or `backend/.env`. To authorize a later run, provide a separate disposable MongoDB URI and exact database name, with a database user restricted to that database, and confirm that database is approved for test writes. The application URI selects the existing `test` database and is not safe for CRUD acceptance. A one-off test can use the existing routes/controllers and delete only records it created; it must not drop the database. No test framework or connection configuration file is needed.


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



## F07 Contacts management UI and issue recovery
- `/contacts` provides four data-derived summary cards, a searchable contact table, company/status/location filters, name/company/activity sorting, filter reset, and five-row pagination. Search includes contact name, email, job title, and associated company name.
- `/contacts/:contactId` displays contact information, status, notes, company industry/location, and clearly labeled illustrative interactions. Contact rows link to company details; company detail contact lists now link back to contact details.
- Add/edit forms collect first and last name, job title, email, phone, company, location, status, and notes. Required fields and email format are validated inline; phone is optional and validates common international/national characters. Delete requires confirmation. Local changes update the in-memory list and data-derived KPIs; they reset on full reload.
- `frontend/src/data/contactsData.js` derives fictional contact profiles from F06 company examples and stores relationships by stable `companyId`. `frontend/src/layouts/SalesDataLayout.jsx` owns shared in-memory company/contact state so local company edits, additions, and removals are reflected in contact selection and related views. A missing company displays a safe fallback. Company deletion does not cascade to contacts.
- Contact names, addresses, companies, dates, phone numbers, and interactions in the F07 local preview are fictional sample content. The frontend preview uses no API, MongoDB, authentication, or Socket.IO requests. No dependency was added.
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
- Sample leads reference shared company/contact IDs and reset on full page reload along with local edits. Their preview scores are calculated from fictional activity events in the frontend; production intent scoring remains a backend responsibility. No API, authentication, MongoDB, or Socket.IO calls were added, and no dependency was installed.
- Verification: `npm.cmd run lint` and `npm.cmd run build` pass. Headless Edge checked lead create/edit/delete, validation, company/contact selection, status update, detail/history, keyboard Escape, page-level overflow, and contained table scrolling at desktop/tablet/mobile widths. F01–F07 routes were revisited; no `/api/` requests occurred. The project has no automated frontend test runner.



The earlier Fast Refresh lint warning and Recharts chunk-size warning were fixed in F05. No paused or blocked frontend tasks were found in the reviewed phase notes. F08 browser checks covered the new lead flow and routes; app page dimensions and the table's internal scroll were checked at 1440px, 900px, and 390px. The phase status is **Completed with known issues** because deferred integrations and test tooling remain outstanding.

## F09 Campaign management UI and issue recovery
- `/campaigns` provides illustrative summary cards, search, status and industry filters, sorting, reset, pagination, local create/edit/delete, and campaign status changes. `/campaigns/:campaignId` shows criteria, date range, stable company-ID associations, account status, status history, and activity history.
- Campaign records follow the existing Campaign model fields; linked target companies are maintained as CampaignAccount-style records. Missing company references are handled safely. Campaign form validation checks required fields, supported statuses/sizes, score bounds, date order, and valid company references.
- Data and edits are frontend-only, in memory, clearly illustrative, and reset on reload. No campaign is launched or sent. No dependency, API, auth, MongoDB, or Socket.IO request was added.
- F08 recovery: sample lead preview scores are calculated from fictional activity entries using the documented event weights and 100-point cap. This is a frontend preview for sample records only; production intent scoring stays backend-owned.
- Files created: `frontend/src/data/campaignOptions.js`, `frontend/src/data/campaignsData.js`, `frontend/src/utils/campaignUtils.js`, `frontend/src/layouts/CampaignManagementLayout.jsx`, `frontend/src/components/campaigns/CampaignForm.jsx`, `frontend/src/pages/CampaignsPage.jsx`, and `frontend/src/pages/CampaignDetailPage.jsx`.
- Files updated: `frontend/src/utils/leadUtils.js`, `frontend/src/data/leadsData.js`, `frontend/src/pages/LeadDetailPage.jsx`, `frontend/src/layouts/SalesDataLayout.jsx`, `frontend/src/routes/AppRoutes.jsx`, `frontend/src/routes/navigation.js`, `frontend/src/layouts/Sidebar.jsx`, `frontend/src/layouts/Topbar.jsx`, and `frontend/src/App.css`.
- Existing Edge checks verified campaign totals, filters, pagination, create/date validation, local status/edit/delete flows, details, account status, and intent-score calculations. The frontend has no automated test runner. F09 did not verify Atlas; a later 2026-12-05 check confirmed connectivity and reconciled the historical reports.
- Remaining: auth integration and password recovery, Companies/Contacts/Leads persistence and company-delete relationship policy, Tasks, Analytics, Notifications, Settings, automated test tooling, and feature-specific API verification.

## Changelog
| Date | Change | Reason |
|---|---|---|
| 2026-12-10 | Add Vercel SPA routing and a secret-safe Render backend blueprint | Prepare the selected two-host deployment while keeping development and test database credentials out of deployment configuration |
| 2026-12-09 | Add guarded, repeatable local demo data seeding | Populate dashboard and CRM modules with fictional records while avoiding fixed demo credentials and protecting other databases |
| 2026-12-09 | Remove presentation-only guide and exact-ID demo records from the isolated test database | Return to regular development and deployment preparation while preserving application functionality and fixtures |
| 2026-12-09 | Harden runtime mode, auth responses, admin bootstrap, request timeouts, shutdown, and production frontend configuration | Fail closed on mode/configuration mistakes and bound local service behavior before deployment review |
| 2026-12-08 | Complete authenticated browser CRUD and Retry verification | Record role-based Chrome workflows and isolated database cleanup; distinguish the injected UI 503 from the still-unexplained historical backend response |
| 2026-12-08 | Review existing CRUD routes and safe acceptance prerequisites | Record supported operations and authorization while preventing writes to the application database |
| 2026-12-08 | Diagnose MongoDB network access in and outside the sandbox | Prove the prior SRV/TCP failure was sandbox policy; verify Atlas with a read-only ping and app health request |
| 2026-12-08 | Verify isolated MongoDB CRUD, Socket.IO and query plans | Exercise existing routes against `marketpulse_crud_test`, verify exact-ID cleanup, transaction rollback and live query evidence |
| 2026-12-08 | Remove optional demo seeding and bound stalled MongoDB startup | Remove fixed demo credentials and ensure an unresolved SRV lookup cannot leave the server hanging |
| 2026-12-08 | Simplify MongoDB connection startup and remove Atlas-only acceptance infrastructure | Keep one direct Mongoose connection in `backend/app.js` and avoid test writes against application data |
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
| 2026-12-09 | Add auth component coverage and refresh production-readiness evidence | Verify frontend auth states and run scoped isolated Atlas CRUD, rollback, Socket.IO, index, and real query checks; record external blockers |
| 2026-12-09 | Assess infrastructure, email, security, and reliability | Remove obsolete provider-specific project references and document inspection findings without changing application behavior or external infrastructure |

F11 remains open for live email delivery and authorized hosting smoke tests. The earlier 2026-12-08 note recorded that the removed permanent MongoDB suite had not been rerun in that pass; scoped live CRUD was verified on 2026-12-09 as recorded above.

## B03 Verification and Changelog
- PASS: focused live Socket.IO test validates active JWT/session-cookie handshakes, rejects missing/invalid/inactive/stale sessions, isolates user rooms, and confirms recipient-only notification delivery. User lookup is mocked; Atlas-backed delivery is unverified.
- PASS: B02 activity checks accept exactly 16 KiB, reject larger payloads with 413, allow 300 requests per IP per minute, and reject the 301st with 429. A separate limiter instance has an independent counter; Mongo transaction persistence remains unit-mocked.
- NOT VERIFIED: persisted CRUD/four-role and authenticated browser-to-API workflows. The database-writing acceptance harness has been removed; no project database writes were made during cleanup.
- BLOCKED: live Resend and deployment checks; provider and hosting settings are absent. npm audits were not retried because registry access was previously unavailable.
| Date | Change | Reason |
|---|---|---|
| 2026-12-07 | Verify authenticated Socket.IO notification delivery | Add a live local connection test for session validation, room isolation, and recipient-specific delivery |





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
