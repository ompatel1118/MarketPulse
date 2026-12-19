# MarketPulse

**B2B sales and marketing intelligence workspace**

MarketPulse helps sales and marketing teams manage accounts, contacts, leads, campaigns, tasks, and engagement activity in one application. It calculates company intent scores on the backend and provides role-aware dashboards and notifications.

[Live application](https://market-pulse-six-iota.vercel.app/) | [API health](https://market-pulse-api-rho.vercel.app/api/health)

## Features

- Role-based authentication for administrators, sales managers, sales representatives, and marketing managers.
- Company and contact records linked to leads, campaign targets, activities, and follow-up tasks.
- Backend intent scoring from activity records, with transactional updates for related activity, score, lead, and notification writes.
- Campaign and target-account management, task assignment, status tracking, and due-date reminders.
- Role-aware analytics, workspace search, and in-app notifications.
- Input validation, bounded API requests, and protected routes.

## Use the application

1. Open the [live application](https://market-pulse-six-iota.vercel.app/) and create an account, or sign in with an administrator account provisioned by the project owner.
2. Public registration creates a `sales_rep` account. Ask an administrator to assign a different role when needed; users cannot select privileged roles during registration.
3. Add companies and their contacts, then create leads to track opportunities, ownership, notes, and pipeline status.
4. Use tasks to assign and follow up on work. Marketing managers can organize campaigns and link target companies. Dashboard, analytics, and notifications reflect saved workspace records and assigned access.
5. For integrations, submit engagement activity through the protected activity API. The backend calculates company intent scores; the browser does not set production scores.

The application stores workspace and account data in MongoDB (see [Data model](#data-model)). Do not enter real customer information into a development or test environment.

## Intent scoring

The backend calculates company intent on a 0–100 scale. Activity weights are homepage visit 5, product visit 10, pricing visit 20, brochure download 15, contact form submission 30, and repeat visit 10 points before decay. Contributions lose half their value every 30 days by default. A visitor can contribute at most one event of each type per UTC day. Configure `INTENT_SCORE_HALF_LIFE_DAYS` and `INTENT_DAILY_EVENT_CAP` in the backend environment; the defaults are 30 days and one event. Scores stay capped at 100. Existing scores decay from their stored update time as new activity arrives, and older activity records remain supported.

## Technology

| Layer | Tools |
|---|---|
| Frontend | React, Vite, React Router, Axios, Tailwind CSS, Recharts |
| Backend | Node.js, Express, CommonJS |
| Data | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs, secure HTTP-only session cookie |
| Notifications | Socket.IO for the persistent server; authenticated polling on Vercel Functions |
| Hosting | Vercel frontend and API; MongoDB Atlas database |
| Tests | Node.js test runner, jsdom, React Testing Library, user-event, oxlint |

### Why this stack and these choices

| Choice | Why it fits this application | Trade-off or deliberate boundary |
|---|---|---|
| React and Vite | Build the interactive, routed workspace and produce a frontend bundle for Vercel. | The browser handles presentation; business rules and access checks remain on the API. |
| Express REST API | Keep validation, role checks, CRM workflows, and integrations behind one JavaScript API. | The API is a separate Vercel project so it can have its own runtime configuration and secrets. |
| MongoDB with Mongoose | Store CRM records as collections with explicit schemas and references between companies, contacts, leads, campaigns, and users. | MongoDB Atlas is managed separately from Vercel and needs a database URI and network access. |
| Backend intent scoring | Keep production scores authoritative and derived from accepted activity records. | Activity ingestion is a protected API integration; the UI cannot submit a score directly. |
| Cookie plus JWT authentication | Support the existing browser session cookie and bearer-token API contract. Same-origin `/api` requests keep browser cookies on the frontend origin. | Token storage and revocation need care; the project preserves both contracts for compatibility. |
| Polling on Vercel, Socket.IO on the persistent local server | Vercel Functions serve request/response work; authenticated polling refreshes notifications there. The local Node server can keep Socket.IO connections open. | Vercel notification updates are periodic rather than instant. The scheduled reminder check is daily on the configured Hobby schedule. |

These choices describe the current implementation, not a claim that alternatives such as SQL databases, server-side sessions, or persistent API hosting are unsuitable for every product.

## Architecture

```mermaid
flowchart LR
    Browser[React application] -->|same-origin /api requests| Frontend[Vercel frontend]
    Frontend -->|rewrite| API[Express API on Vercel Functions]
    API --> Models[Mongoose models]
    Models --> DB[(MongoDB Atlas)]
    Cron[Vercel Cron] -->|protected daily reminder check| API
```

Production browser requests use relative `/api` paths so either Vercel frontend alias keeps authentication cookies same-origin. The Vercel cron job runs once daily and checks tasks due in the next 48 hours. MongoDB is a separate managed service; Vercel hosts the frontend and API.

## Data model

MarketPulse stores operational records in these MongoDB collections. References connect the records; this table describes their application purpose, not production customer data.

| Collection | What it represents | Main relationships or use |
|---|---|---|
| `users` | Accounts, roles, and password hashes | Own or receive assignments and notifications. Passwords are hashed and excluded from normal API responses. |
| `companies` | Business accounts and their intent score | Assigned to users; related to contacts, leads, activities, and campaign targets. |
| `contacts` | People at a company | References a company. |
| `leads` | Sales opportunities and pipeline state | References a company and an assigned user. |
| `activities` | Engagement events | References a company; accepted events feed backend intent scoring. |
| `campaigns` | Marketing initiatives and targeting criteria | Owned by a user; linked to target companies through campaign-account records. |
| `campaignaccounts` | A campaign-to-company link and its progress | Joins one campaign to one target company. |
| `tasks` | Assigned follow-up work | Assigned to a user and may reference a company, contact, lead, or campaign. |
| `notifications` | In-app updates and reminder state | Delivered to an individual user. |

## Run locally

### Requirements

- Node.js 20.19 or newer (or 22.12 or newer).
- npm.
- MongoDB Atlas or a local MongoDB replica set. Activity ingestion uses transactions, which require a replica set.

### 1. Configure the backend

```bash
git clone https://github.com/ompatel1118/MarketPulse.git
cd MarketPulse/backend
npm install
cp .env.example .env
```

Edit `backend/.env` and set `MONGODB_URI` and a unique `JWT_SECRET`. Do not replace an existing `.env`; update only the values needed. The template contains placeholders, not working credentials.

### 2. Start the backend

From `backend/`:

```bash
npm run dev
```

The API listens on `http://localhost:5000`. Check `http://localhost:5000/api/health` for database status. (For a local production-mode run, set `NODE_ENV=production` and all required production variables, then run `npm start`.)

### 3. Start the frontend

In a second terminal:

```bash
cd MarketPulse/frontend
npm install
cp .env.example .env.local
npm run dev
```

Open the local URL printed by Vite. In development, `frontend/.env.example` sets `VITE_API_URL=http://localhost:5000` (if omitted, the frontend defaults to `http://localhost:5000` locally and uses relative `/api` in production).

### Create an administrator and optional demo data

Set `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` of at least 12 characters in `backend/.env`. From `backend/`, run:

```bash
npm run seed:admin
```

Public registration always creates a `sales_rep`; the seed command is for the initial administrator account. For fictional local demo records and a limited sales representative login, set `DEMO_SALES_REP_EMAIL` and `DEMO_SALES_REP_PASSWORD` in `backend/.env`, then run `npm run seed:demo` from `backend/`. The demo password must be at least 12 characters. The command only seeds the `test` database in development. Production seeding requires both `ALLOW_PRODUCTION_DEMO_SEED=true` and a matching `DEMO_DATABASE_NAME`; avoid using it with production customer data.

## Configuration

`backend/.env.example` lists the backend settings. Production validates these required values:

| Variable | Purpose |
|---|---|
| `NODE_ENV` | Set to `production` for `npm start`; use `npm run dev` locally. |
| `MONGODB_URI` | MongoDB connection string. Use separate development, test, and production databases. |
| `JWT_SECRET` | Signs authentication tokens; production requires at least 32 characters. |
| `ACTIVITY_INGESTION_KEY` | Protects `POST /api/activities`; production requires at least 32 characters. |
| `CRON_SECRET` | Protects the scheduled reminder endpoint; production requires at least 32 characters. |
| `CORS_ORIGIN` | Comma-separated HTTPS frontend origins in production. |
| `DEMO_SALES_REP_EMAIL`, `DEMO_SALES_REP_PASSWORD` | Credentials for the fictional demo representative created by `npm run seed:demo`. |
| `INTENT_SCORE_HALF_LIFE_DAYS`, `INTENT_DAILY_EVENT_CAP` | Optional backend scoring decay and per-visitor daily event cap. |

`PORT` defaults to `5000`. `TRUST_PROXY_CIDRS` is optional and should contain only trusted proxy addresses. `ADMIN_EMAIL` and `ADMIN_PASSWORD` are used by the administrator seed command. On the frontend, `VITE_API_URL` (documented in `frontend/.env.example`) overrides the API base URL in local development; in production builds it is omitted so requests use the same-origin `/api` rewrite. Never commit `.env`, `.env.local`, or put secret values in deployment configuration or documentation.

## Deployment (Vercel)

MarketPulse deploys as two separate Vercel projects from this repository:

1. **Backend (`backend/`)**:
   - Entry point: `backend/index.js` with function timeout (`30s`) and daily reminder cron (`0 0 * * *` -> `/api/cron/task-due-check`) configured in `backend/vercel.json`.
   - Set `NODE_ENV=production`, `MONGODB_URI` (dedicated production Atlas database), `JWT_SECRET`, `ACTIVITY_INGESTION_KEY`, `CRON_SECRET`, and `CORS_ORIGIN` (the HTTPS frontend origin(s)) in the Vercel project's environment variables.
2. **Frontend (`frontend/`)**:
   - Built with Vite (`npm run build` -> `dist/`).
   - `frontend/vercel.json` rewrites `/api/:path*` to the deployed backend API and falls back all other routes to `/index.html` for React Router.
   - Leave `VITE_API_URL` unset in production so browser requests stay same-origin under `/api`.

## API overview

All routes are under `/api`. Protected routes require authentication; role-restricted actions enforce the relevant role on the server.

| Route | Purpose |
|---|---|
| `/auth` | Registration, login, logout, profile, and password change |
| `/companies` | Company records and archive workflow |
| `/contacts` | Contact records linked to companies |
| `/leads` | Lead records, notes, assignments, and status history |
| `/activities` | API-key-protected activity ingestion and authenticated activity history |
| `/campaigns` | Campaigns, target accounts, status, and campaign analytics |
| `/tasks` | Assigned tasks, due dates, completion, and relationships |
| `/notifications` | Authenticated in-app notification reads and status |
| `/users` | User settings and administrator user management |
| `/analytics` | Role-aware dashboard and overview data |
| `/cron/task-due-check` | Secret-protected scheduled reminder check |

## Roles

| Role | Access summary |
|---|---|
| `admin` | User administration and organization-wide management |
| `sales_manager` | Sales team and account workflows |
| `sales_rep` | Assigned sales records, leads, contacts, and tasks |
| `marketing_manager` | Campaign management and marketing workflows |

Route authorization is enforced by the backend; hiding a frontend control is not treated as an access check.

## Tests and quality checks

Run from each package directory:

```bash
# backend/
npm test

# frontend/
npm test
npm run lint
npm run build
```

Backend API tests mock database operations. They cover request validation, authentication, authorization, and domain behavior; they are not a substitute for a production database or full browser test. Frontend tests use jsdom and React Testing Library.

## Project structure

```text
backend/       Express API, Mongoose models, routes, controllers, middleware, tests
frontend/      React application, Vite configuration, component tests
  src/
docs/          Architecture, database design, and task documentation
README.md      Project overview and setup
AGENTS.md      Instructions for coding agents
```

More detail: [Architecture](docs/architecture.md) | [Database design](docs/database-design.md) | [Production readiness](docs/production-readiness-register.md)

## Screenshots

Add current application screenshots here:

- Dashboard: _placeholder — add screenshot_
- Company workspace: _placeholder — add screenshot_
- Lead pipeline: _placeholder — add screenshot_
- Campaign workspace: _placeholder — add screenshot_

## Development tool

The project owner reports using [Google Antigravity](https://antigravity.google/product/antigravity-ide/) extensively during development. Antigravity is an AI-assisted development environment; it is not part of the deployed application, does not run MarketPulse in production, and is not required to install or operate the project. The repository does not record which individual changes were authored with it, so this README makes no code attribution claim.

## Changelog

| Date | Change |
|---|---|
| 2026-12-19 | Allowed the `market-pulse-mhyd-d40qp3yrm-nova-581f1.vercel.app` preview origin in backend CORS configuration and the environment template. |
| 2026-12-19 | Updated the frontend Vercel `/api` rewrite to proxy to the Render backend `https://marketpulse-1-khrp.onrender.com`. |
| 2026-12-19 | Added `https://market-pulse-mhyd.vercel.app` to backend CORS allowed origins, local/server fallbacks, and `backend/.env.example`. |
| 2026-12-13 | Added configurable backend intent decay and daily visitor caps, MongoDB-backed distributed rate-limit counters, collection API query indexes, an opt-in replica-set integration test and CI workflow, and documented the demo account and scoring setup. Removed the unused design showcase and sample-data modules. |
| 2026-12-13 | Company, contact, lead, and campaign workspaces now query paged APIs with server-side filters and sorting, API summary counts, debounced search, and loading/error/empty states. Task reference requests are bounded to a small page; remote selectors are available for searchable company and representative filters. |
| 2026-12-12 | Added missing step-by-step frontend env setup, demo seed command, `VITE_API_URL` configuration, and Vercel deployment steps in `README.md`, and updated `AGENTS.md` with exact verification commands and key invariants. |
| 2026-12-12 | Added user workflow, data model, implementation rationale and trade-offs, and development-tool disclosure to help reviewers understand how to run and assess the project. |
| 2026-12-12 | Replaced duplicated historical logs and stale setup details with concise, code-verified project documentation. |
