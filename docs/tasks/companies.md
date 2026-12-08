# Company CRUD

## Objective
Implement complete company management APIs with search, filters, sorting, pagination, and role protection.

## Requirements
- Add Company create, read, update, and archive operations.
- Search companies by name.
- Filter by industry, location, size, and status.
- Sort by `intentScore` and `annualRevenue`.
- Add server-side pagination with bounded page and limit values.
- Archive a company instead of deleting its database record.
- Protect routes with JWT authentication and role-based authorization.

## Constraints
- Use CommonJS and the existing `Company` Mongoose model.
- Keep business logic in controllers or services, not routes.
- Use centralized error handling and proper HTTP status codes.
- Keep intent score logic on the backend.

## Files
- `backend/models/Company.js`
- `backend/controllers/companyController.js`
- `backend/routes/companyRoutes.js`
- `backend/app.js`
- `backend/middleware/authMiddleware.js`

## Acceptance Criteria
- A protected user can create a company.
- Company reads support name search and all requested filters.
- Results sort correctly by intent score or annual revenue.
- Pagination returns the requested page and total result metadata.
- Archiving changes `isArchived` instead of deleting the company.
- Unauthenticated requests return 401.
- Unauthorized roles return 403.

## Out of Scope
- Frontend company screens.
- Company bulk import.
- Permanent company deletion.
- Changes to intent-score calculation rules.

## Status
Implemented and connected to the API-backed frontend. Final isolated acceptance verified company create/list/detail/update and archive persistence in `marketpulse_crud_test`; the archive role guard also returned 403 for a sales representative. Cleanup removed only test-created IDs. Company archive is blocked while related contacts, leads, tasks, or campaign accounts exist.
