# Development Plan

## Phase 1: Project Setup
Priority: Highest
Dependencies: None
- Confirm Node.js, MongoDB, and npm prerequisites.
- Create backend and frontend folders.
- Configure environment templates.
- Add health and global error handling.
- Acceptance: backend starts and health endpoint responds.
- Status: Implemented. Frontend lint/build and HTTP listener startup were verified. Earlier loopback and Atlas DNS checks were blocked; on 2026-12-05, authenticated Mongoose connection, admin ping, and `GET /api/health` confirmed `database: connected`. Feature-specific API verification remains pending.

## Phase 2: Authentication and Roles
Priority: Highest
Dependencies: Phase 1
- Implement user model, JWT generation, login, registration, and profile APIs.
- Add protected and role-based middleware.
- Acceptance: registration, login, password change, and unauthorized access behave correctly.

## Phase 3: Account and Contact Data
Priority: High
Dependencies: Phase 2
- Implement company and contact CRUD APIs.
- Add search, filtering, pagination, ownership, and archive behavior.
- Acceptance: each role receives only authorized account operations.

## Phase 4: Leads and Activities
Priority: High
Dependencies: Phase 3
- Implement lead CRUD and status/assignment operations.
- Implement activity ingestion and intent-score calculation.
- Acceptance: valid activity events update score data through backend rules.

## Phase 5: Campaigns
Priority: High
Dependencies: Phase 3
- Implement campaign CRUD, target accounts, launch, and analytics.
- Acceptance: campaigns can be created and account targeting is validated.

## Phase 6: Tasks and Notifications
Priority: Medium
Dependencies: Phase 2, Phase 3
- Implement task assignment and completion.
- Implement notifications and Socket.IO delivery.
- Acceptance: assigned users receive and can read their own notifications.

## Phase 7: Dashboard and Analytics
Priority: Medium
Dependencies: Phases 3-6
- Implement role-aware summary metrics and chart data.
- Connect frontend pages to shared APIs.
- Acceptance: dashboard totals match backend data and respect roles.

## Phase 8: Frontend Completion
Priority: High
Dependencies: Backend APIs
- Build shared layout, auth context, routes, pages, forms, and UI components.
- Add loading and error states.
- Acceptance: frontend builds and primary workflows are reachable.

## Phase 9: Testing and Deployment
Priority: Highest
Dependencies: All implementation phases
- Run lint/build checks and focused API verification.
- Verify environment configuration and secrets.
- Document deployment assumptions.
- Acceptance: no known critical blockers and documented verification limits.
