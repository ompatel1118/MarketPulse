# MarketPulse
> Build. Analyze. Prioritize. Convert.

AI-Powered B2B Sales & Marketing Intelligence Platform built with the MERN stack.

## What is this project?
MarketPulse helps businesses find potential customer companies, track their activity, calculate a buying intent score, and prioritize sales leads. Inspired by Demandbase.

## Technology Used
| Technology | Why we use it | Where we use it |
|---|---|---|
| Node.js | Run JavaScript on the server | Backend |
| Express.js | Build REST APIs easily | Backend |
| MongoDB | Store data (companies, leads, etc.) | Database |
| Mongoose | Define schemas for MongoDB | Backend/models |
| React.js | Build the user interface | Frontend |
| Git/GitHub | Version control | Whole project |
| Socket.IO | Real-time notifications | Backend notification rooms |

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
- [Decision Log](docs/decisions.md)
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
Copy `backend/.env.example` to `backend/.env`, then add your MongoDB connection string and JWT secret. Never commit `backend/.env`.

## Database Models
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
2. Copy `.env.example` to `.env` if needed and confirm `MONGO_URI` is set.
3. Run `npm start` to start the server with Node.js.
4. Use `npm run dev` instead to start with Nodemon and enable automatic restarts.
5. Check the API health endpoint at `http://localhost:5000/api/health`.

The API reads `PORT` from `backend/.env` and uses port `5000` when no port is configured.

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

To seed demo users and data:

```bash
cd backend
npm run seed:demo
```

Demo users use `DEMO_PASSWORD` from `backend/.env`, or `DemoPassword123!` when it is not set.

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