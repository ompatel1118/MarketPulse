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

The API listens on `http://localhost:5000`. Check `http://localhost:5000/api/health` for database status.

### 3. Start the frontend

In a second terminal:

```bash
cd MarketPulse/frontend
npm install
npm run dev
```

Open the local URL printed by Vite. In development, the frontend uses `http://localhost:5000` unless `VITE_API_URL` is set.

### Create an administrator

Set `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` of at least 12 characters in `backend/.env`. From `backend/`, run:

```bash
npm run seed:admin
```

Public registration always creates a `sales_rep`; the seed command is for the initial administrator account.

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

`PORT` defaults to `5000`. `TRUST_PROXY_CIDRS` is optional and should contain only trusted proxy addresses. `ADMIN_EMAIL` and `ADMIN_PASSWORD` are used by the administrator seed command. Never commit `.env` files or put secret values in deployment configuration or documentation.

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

## Changelog

| Date | Change |
|---|---|
| 2026-12-12 | Replaced duplicated historical logs and stale setup details with concise, code-verified project documentation. |
