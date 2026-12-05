# Authentication

## Objective
Provide registration, login, profile access, and password-change APIs using JWT authentication.

## Requirements
- Hash passwords with bcryptjs.
- Validate email format and require passwords with at least six characters.
- Return a JWT and user data after registration or login.
- Never return the password field.
- Public registration always creates a `sales_rep`.
- Protect profile and password-change routes with JWT middleware.
- Support role-based authorization middleware for later protected routes.

## Constraints
- Use CommonJS.
- Use the existing `User` Mongoose model.
- Use `JWT_SECRET` and a seven-day token lifetime.
- Use proper HTTP status codes and centralized JSON error handling.

## Files
- `backend/controllers/authController.js`
- `backend/middleware/authMiddleware.js`
- `backend/utils/generateToken.js`
- `backend/routes/authRoutes.js`
- `backend/app.js`

## Acceptance Criteria
- Register creates a sales representative and returns a JWT.
- Duplicate email registration returns 409.
- Login with valid credentials returns a JWT.
- Wrong passwords return 401.
- Passwords shorter than six characters return 400.
- Invalid email formats return 400.
- Protected routes require `Authorization: Bearer <token>`.

## Out of Scope
- Admin role assignment API.
- Password reset or email verification.
- Refresh tokens.
- Session storage.

## Status
Implemented and verified with manual tests: register, duplicate email, login, wrong password, and short password.
