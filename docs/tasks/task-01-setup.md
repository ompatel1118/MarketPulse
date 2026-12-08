# Task 01: Project Setup

## Objective
Create the initial MERN project structure and verify that both applications can run in development.

## Requirements
- Preserve the existing `backend/` and `frontend/` folders.
- Use Node.js and Express in `backend/`.
- Use React, Vite, and the existing frontend dependencies in `frontend/`.
- Add `backend/.env.example` values for the server, database, JWT, admin, and demo configuration.
- Never create or commit real secrets.
- Add a backend health endpoint and centralized error handling.

## Technical Constraints
- Backend JavaScript uses CommonJS.
- Frontend JavaScript uses React function components and ES modules.
- Do not add dependencies unless explicitly approved.
- Use the existing project structure instead of introducing a second framework or service.

## Expected Outcome
- Backend dependencies are installable with `npm install`.
- Frontend dependencies are installable with `npm install`.
- Backend connects using `MONGODB_URI` and starts listening only after MongoDB connects.
- Frontend is reachable through Vite.
- Project documentation identifies setup and environment requirements.

## Acceptance Criteria
- `backend/package.json` contains working `start` and `dev` scripts.
- `frontend/package.json` contains working `dev`, `lint`, and `build` scripts.
- `backend/.env.example` contains safe placeholder names only.
- `backend/server.js` starts the Express application.
- `GET /api/health` is registered.
- README and architecture documentation match the actual structure.

## Testing Requirements
- Run `npm install` only when dependencies need restoring.
- From `backend/`, run `npm start` when environment configuration is available.
- From `frontend/`, run `npm run lint`.
- From `frontend/`, run `npm run build`.
- If MongoDB is unreachable, report that live database verification is not possible.

## Documentation Updates
- Update [README.md](../../README.md) setup and status sections.
- Update [Architecture](../architecture.md) with the implemented folder and communication structure.
- Update [AGENTS.md](../../AGENTS.md) progress and project structure.
