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
│   ├── middleware/     (errorHandler.js, authMiddleware.js)
│   ├── services/      (intentScoreService.js, notificationService.js)
│   ├── utils/          (generateToken.js, seedAdmin.js, seedDemo.js)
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
│   │   ├── services/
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
- [ ] Milestone 5: Contacts, Leads, Activities, Scoring, Campaigns (implemented; Atlas connection verified, API feature checks pending)
- [ ] Milestone 6: Dashboard, Tasks, Notifications, Socket.IO (implemented; Atlas connection verified, API feature checks pending)
- [ ] Milestone 7: Testing & Deployment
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
- VS Code Copilot project-wide guidance lives in `.github/copilot-instructions.md`.
- Frontend styling uses Tailwind CSS 4 plus shared CSS tokens in `frontend/src/styles/tokens.css`.
- The MarketPulse icon set uses the shared inline SVG component in `frontend/src/components/Icon.jsx`; no icon package is installed.
- Component preview data must be labeled as illustrative and must not imply live records or metrics.
- F01 keeps API, auth, and Socket.IO modules dormant; the active workspace shell does not make backend requests.
- `frontend/src/routes/navigation.js` is the source for sidebar groups and route labels. Add planned pages through `AppRoutes.jsx` and reuse `ModulePlaceholder.jsx` until a page is implemented.
- `AppLayout.jsx` owns desktop collapse and mobile drawer state; `Sidebar.jsx` renders grouped navigation; `Topbar.jsx` renders breadcrumbs, visual-only search, notifications access, and the preview profile menu.
- The `/design-system` route preserves the F02 showcase. `/dashboard`, `/companies` and its detail route, `/contacts` and its detail route, and `/leads` and its detail route plus `/campaigns` and its detail route render their F05-F09 illustrative pages. Tasks, analytics, notifications, and settings remain placeholders. Keep preview data labeled and do not add API calls before integration is authorized.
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
- F09 carry-forward issues: auth integration and registration field mapping remain deferred; password recovery/email delivery remain unimplemented; Tasks, Analytics, Notifications, and Settings are placeholders; automated frontend tests are not configured; Atlas connectivity was verified on 2026-12-05 with Mongoose ping and `/api/health`; feature API checks remain pending. Companies, Contacts, Leads, and Campaigns remain in-memory previews.

## Known Issues
- On 2026-12-05, authenticated Mongoose connection, admin ping, and `/api/health` all confirmed Atlas connectivity. Earlier DNS timeout and blocked-loopback reports are historical; feature API checks remain pending.
- Low / Historical verification issue resolved: a 2026-12-05 Mongoose ping and `/api/health` confirmed Atlas connectivity. Keep individual API feature verification separate.
- Medium / Deferred: F04 auth forms are presentation and local validation only. Login and registration need API integration; first/last/company UI fields need mapping to the API's `name` field. Backend password recovery and email delivery are not implemented.
- Medium / Deferred: Tasks, analytics, notifications, and settings remain placeholders. Implement them in their planned phases.
- Medium / Known frontend limitation: Companies and Contacts changes are in memory and reset on full reload. Company deletion does not cascade to related contacts; decide archive/delete behavior during API integration.
- Low / Unresolved tooling: No automated frontend test runner is configured. Keep lint/build and manual browser coverage; define automated test tooling in the testing phase.
- No paused or blocked frontend tasks were identified in the reviewed phase notes. Previous auth limitations remain intentionally deferred, and the earlier Atlas documentation conflict is resolved by the successful connection and health checks recorded on 2026-12-05.

## F09 Recovery Notes
- Campaign list/detail routes replace the campaign placeholder. Demo campaign and account data use existing campaign schema fields and stable company IDs; all changes reset on reload.
- F08 demo scores now derive from the fictional activity records using `frontend/src/utils/leadUtils.js`; backend scoring remains the production source of truth.
- F09 browser checks covered CRUD, filtering, pagination, date validation, account relations/status, route details, and sample score values. Lint/build and responsive checks are recorded in README.
- F09 itself made no database connection. A later 2026-12-05 Atlas ping and API health check confirmed connectivity; this does not verify all backend features.
