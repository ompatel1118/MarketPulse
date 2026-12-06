# MarketPulse agent instructions

## Project context
- MarketPulse is a MERN application for B2B sales and marketing intelligence.
- Read `README.md`, `docs/architecture.md`, and the relevant file in `docs/tasks/` before changing code.
- The backend owns business rules, validation, authentication, role authorization, database access, and intent-score calculation.
- The frontend consumes the REST API and real-time notification events.

## Repository layout
- Put Express routing in `backend/routes/`, request logic in `backend/controllers/`, shared middleware in `backend/middleware/`, and Mongoose schemas in `backend/models/`.
- Keep Node.js backend modules in CommonJS format with `require()` and `module.exports`.
- Put React components in `frontend/src/components/`, contexts in `frontend/src/context/`, layouts in `frontend/src/layouts/`, routes in `frontend/src/routes/`, and API access in `frontend/src/services/`.
- Use existing UI components from `frontend/src/components/UI.jsx` and existing auth/API helpers instead of duplicating them.

## Coding conventions
- Use JavaScript, not TypeScript.
- Use async/await and centralized error handling in the backend.
- Use JWT bearer authentication and `authorize(...roles)` for protected role-based APIs.
- Public registration creates `sales_rep`; only admin logic may change roles.
- Never expose password fields or commit secrets in `backend/.env`.
- Preserve ObjectId relationships and Mongoose timestamps.
- Use React function components and hooks. Use React Router for navigation and `AuthContext` for authentication state.
- Use the existing Axios instance in `frontend/src/services/api.js` for API requests.
- Use Tailwind CSS utilities and existing shared components where available.
- Do not add libraries or dependencies without asking.

## Validation
- Before changing backend code, inspect the matching route, controller, model, middleware, and task document.
- For frontend changes, run `npm run lint` and `npm run build` from `frontend/`.
- For backend changes with available dependencies and configuration, run `npm start` and verify `http://localhost:5000/api/health` when practical.
- Do not claim live MongoDB or deployed API verification succeeded unless it was actually observed.
- Report changed files and mention assumptions or verification limits clearly.
