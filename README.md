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
└── AGENT.md
```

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
From the `backend/` folder:
- `npm start` runs the server with Node.js.
- `npm run dev` runs the server with Nodemon for automatic restarts during development.

## User Roles
- Admin
- Sales Manager
- Sales Representative
- Marketing Manager

## Changelog
| Date | Change | Reason |
|---|---|---|
| 2026-12-05 | Project created, folders and git initialised | Starting the project |
| 2026-12-05 | Added README.md and AGENT.md | Documentation and AI rules |
| 2026-12-05 | Configured backend entry point and start scripts | Added `server.js` as the backend entry point and simplified starting the server |
| 2026-12-05 | Added environment configuration and database models | Prepared backend settings and Mongoose schemas for users and companies |
| 2026-12-05 | Added contacts, leads, activities, campaigns, tasks, and notifications models | Completed the main sales and marketing database schema |