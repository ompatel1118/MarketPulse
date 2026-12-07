# Authentication

## Objective
Provide registration, login, profile access, and password-change APIs using JWT authentication.

## Requirements
- Hash passwords with bcryptjs.
- Validate email format and require passwords with at least eight characters.
- Return a JWT and safe user data after registration or login; browser sessions also use an HttpOnly cookie.
- Never return the password field.
- Public registration always creates a `sales_rep`.
- Protect profile and password-change routes with JWT middleware.
- Support role-based authorization middleware for later protected routes.

## Constraints
- Use CommonJS.
- Use the existing `User` Mongoose model.
- Use `JWT_SECRET`, a seven-day token lifetime, and token-version invalidation for logout/password changes.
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
- Passwords shorter than eight characters return 400.
- Invalid email formats return 400.
- Protected routes require `Authorization: Bearer <token>`.

## Password Recovery
- Reset tokens use cryptographic randomness, are stored as SHA-256 hashes, expire after one hour, and are single-use.
- Email delivery uses provider values in `backend/.env`; configure `EMAIL_API_KEY` and `EMAIL_FROM` before enabling production delivery.
- Automated tests verify hashed token storage, expiry, reset, and session invalidation. Production delivery is not verified without provider credentials.

## Status
Implemented. Automated tests verify registration role enforcement, hashing, safe responses, duplicate/invalid inputs, login/logout, protected routes, reset token hashing/expiry, and token invalidation. On 2026-12-07, a temporary sales representative logged in and read the profile endpoint successfully against Atlas.
