# Decision Log

This log distinguishes confirmed project requirements from implementation recommendations.

## Confirmed Requirements
- The product stack is MERN: MongoDB, Express.js, React.js, and Node.js.
- JavaScript is used instead of TypeScript.
- Backend modules use CommonJS.
- Public registration always creates `sales_rep`; admin logic controls role changes.
- Protected APIs use JWT bearer authentication and role authorization.
- Password fields must not be returned to clients.
- Intent-score calculation belongs to the backend.
- MongoDB access uses Mongoose.

## Recommendations
These items are implementation choices and may change when deployment or assessment requirements are confirmed.

### Decision: JWT for API Authentication
- **Status:** Confirmed project convention.
- **Decision:** Sign and verify seven-day JWTs with `JWT_SECRET`.
- **Reason:** Stateless tokens fit the Express API and assessment scope.
- **Alternatives:** Server-side sessions or an external identity provider.
- **Trade-offs:** Token revocation and secure browser storage require extra handling.
- **Date:** 2026-12-05

### Decision: MongoDB Atlas or Local MongoDB
- **Status:** Recommendation with unresolved deployment choice.
- **Decision:** Use MongoDB through Mongoose, with Atlas as the intended hosted target.
- **Reason:** MongoDB supports the document relationships and rapid MERN development used here.
- **Alternatives:** A local MongoDB instance or a relational database.
- **Trade-offs:** Hosted deployment needs network access and credentials; local verification is simpler.
- **Date:** 2026-12-05

### Decision: Socket.IO Notifications
- **Status:** Confirmed feature; delivery implementation is recommended.
- **Decision:** Join authenticated sockets to user-specific rooms.
- **Reason:** Real-time notifications require more than periodic REST polling.
- **Alternatives:** HTTP polling or server-sent events.
- **Trade-offs:** Socket.IO adds connection lifecycle and deployment considerations.
- **Date:** 2026-12-05
