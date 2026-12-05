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

## Token Efficiency
- Use short replies with no filler.
- Do not perform full-file rewrites for small edits.
- Change only what is asked.

## Before Work
- Read `README.md`.
- Read `docs/architecture.md`.
- Read the relevant file in `docs/tasks/`.

## After Work
- Run and verify the relevant code or documentation.
- Report changed files.
- Update `README.md` changelog.
- Update `AGENTS.md` progress.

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
│   ├── middleware/     (errorHandler.js, authMiddleware.js)
│   ├── services/      (intentScoreService.js, notificationService.js)
│   ├── utils/          (generateToken.js, seedAdmin.js, seedDemo.js)
│   ├── app.js
│   ├── server.js
│   ├── package.json
│   ├── .env            (never commit)
│   └── .env.example
├── frontend/
├── docs/
│   ├── architecture.md
│   ├── decisions.md
│   └── tasks/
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
- Intent score calculation must be on the BACKEND only.

## Roles
admin, sales_manager, sales_rep, marketing_manager

## Current Progress
- [x] Milestone 0: Setup (folders, git, README, AGENTS.md)
- [x] Milestone 1: Planning, DB design, ER diagram (User and Company models done)
- [ ] Milestone 2: Frontend setup
- [x] Milestone 3: Backend setup (database connection and Express entry files created)
- [x] Milestone 4: Auth & roles (JWT and auth routes implemented)
- [ ] Milestone 5: Contacts, Leads, Activities, Scoring, Campaigns (implemented; live Atlas verification pending)
- [ ] Milestone 6: Dashboard, Tasks, Notifications, Socket.IO (implemented; live Atlas verification pending)
- [ ] Milestone 7: Testing & Deployment
- Documentation restructuring completed.

## Decisions & Conventions
- Backend uses CommonJS (`require`), not ES modules.
- Passwords use `select: false` so they are not returned in API responses.
- The backend entry point is `backend/server.js`; use `npm start` for Node.js or `npm run dev` for Nodemon.
- Environment secrets are stored in `backend/.env`; use `backend/.env.example` as the safe template.
- Mongoose models use CommonJS exports and belong in `backend/models/`.
- All Mongoose models use timestamps and ObjectId references are used for model relationships.
- API errors use centralized JSON handling in `backend/middleware/errorHandler.js`.
- Public registration always assigns the `sales_rep` role; role changes require admin logic.
- Protected routes use `Authorization: Bearer <token>` and role checks use `authorize(...roles)`.

## Known Issues
- Live database and REST verification is blocked until MongoDB Atlas is reachable from the environment.
