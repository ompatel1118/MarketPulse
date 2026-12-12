# Architecture

## Overview
MarketPulse uses a React frontend, an Express and Node.js backend, and MongoDB through Mongoose.

- React.js is the implemented frontend, built with Vite.
- Express.js exposes REST APIs in `backend/routes/`.
- Mongoose models in `backend/models/` represent users, companies, contacts, leads, activities, campaigns, tasks, and notifications.
- MongoDB is configured through `MONGODB_URI` in the ignored `backend/.env`; keep credentials private. Local development uses the separate `test` database; Vercel production uses the dedicated Atlas database `marketpulse_production`.
- `backend/app.js` connects Mongoose directly using `MONGODB_URI`. `backend/server.js` waits for that connection before opening the HTTP listener; a connection failure stops startup.
- Local CORS origins default to port `5173` and can be overridden with `CORS_ORIGIN`.
- JWT middleware protects account routes.
- Socket.IO delivers notifications to JWT-authenticated user rooms.
- Deployment uses two Vercel projects in the same account: the static Vite frontend and the Express API as a Vercel Function. MongoDB remains a separate managed replica-set service. The existing Render blueprint remains a legacy alternative.
- `backend/index.js` exports the Express app to Vercel. A request middleware establishes or reuses the process-level Mongoose connection before API work; local `backend/server.js` still starts the persistent HTTP/Socket.IO server.
- Vercel's Hobby plan allows scheduled jobs once per day. The protected cron endpoint checks tasks due in the next 48 hours, while in-app notification changes are polled every 30 seconds because serverless Functions do not hold a persistent Socket.IO connection.

## High-Level Architecture

```text
React Frontend -> Axios REST requests -> Express routes -> controllers/services
                                                    -> Mongoose -> MongoDB
React polling client -> authenticated notification API -> MongoDB
Vercel Cron -> protected reminder endpoint -> notification service
```

The browser owns presentation and navigation. The backend owns validation, authorization, database access, and intent-score calculation.

## Frontend/Backend Communication
- REST APIs use JSON and Axios with an existing shared Axios instance.
- Protected requests send `Authorization: Bearer <JWT>`.
- React Router and `AuthContext` handle navigation and authentication state.
- Express routes define endpoints; controllers perform request work; Mongoose models define data.
- Centralized error middleware converts backend errors into JSON responses.
- Local persistent-server runtime can deliver Socket.IO notifications to rooms keyed by user ID; the Vercel frontend polls the authenticated notification API every 30 seconds.

## Workspace Search
- The top-bar search uses the existing authenticated company, contact, lead, and campaign list endpoints with their `search` filters. It requests two records per type and links to the corresponding detail route.
- Search requests are debounced and canceled when the query changes. Partial endpoint failures keep available matches visible and are announced to the user.
- Desktop users can use arrow keys and Enter to select results. Mobile users open the search field from the top-bar search button. Search results follow each endpoint's existing role-based access rules; no separate search API or cache is used.

## Proposed Folder Structure
```text
backend/
  controllers/
  middleware/
  models/
  routes/
  services/
  utils/
frontend/src/
  components/
  context/
  hooks/
  layouts/
  routes/
  services/
docs/
  tasks/
```

## Database Architecture
- MongoDB stores each domain entity as a collection through Mongoose.
- ObjectId references connect users, companies, contacts, leads, activities, campaigns, tasks, and notifications.
- Mongoose timestamps provide `createdAt` and `updatedAt` where configured.
- Related records should not duplicate mutable identity data unnecessarily.
- Database design details are in [Database Design](database-design.md).

## Authentication and Authorization
- Public registration creates `sales_rep` only.
- Passwords are hashed with bcryptjs and excluded from normal queries.
- Login issues a signed JWT with a seven-day lifetime.
- `protect` validates bearer tokens and loads the active user.
- `authorize(...roles)` restricts routes to allowed roles.
- Admin logic alone may assign or change user roles.

## Important Architectural Decisions and Trade-offs
- REST is used for CRUD and report operations; Socket.IO is limited to real-time notification delivery.
- CommonJS is used for Node.js modules to match existing project conventions.
- MongoDB and Mongoose are used for rapid document-oriented development.
- Intent scoring remains server-side to prevent client tampering.
- Role-aware server responses and route authorization prevent unauthorized data access.

## Open Architectural Questions
- Production Atlas database `marketpulse_production` is configured through a sensitive Vercel environment variable; keep the local `test` database separate.
- Define production CORS origins and frontend deployment URLs.
- Decide whether JWT storage will remain browser-based or move to a more restrictive token strategy.
- Define notification retention and cleanup behavior.
- Configure a unique activity-ingestion key in the deployment secret store and restrict its use to the authorized ingestion client.

## Current Backend Structure

```
backend/
├── app.js (direct Mongoose connection and Express routes)
├── models/
├── controllers/
│   ├── authController.js
│   ├── companyController.js
│   ├── contactController.js
│   ├── leadController.js
│   ├── activityController.js
│   ├── campaignController.js
│   ├── taskController.js
│   ├── notificationController.js
│   ├── userController.js
│   └── analyticsController.js
├── routes/
│   ├── authRoutes.js
│   ├── companyRoutes.js
│   ├── contactRoutes.js
│   ├── leadRoutes.js
│   ├── activityRoutes.js
│   ├── campaignRoutes.js
│   ├── taskRoutes.js
│   ├── notificationRoutes.js
│   ├── userRoutes.js
│   └── analyticsRoutes.js
├── middleware/
│   ├── authMiddleware.js
│   └── errorHandler.js
├── utils/
│   ├── generateToken.js
│   ├── seedAdmin.js
├── server.js
├── .env
└── .env.example
```

## Decisions

### JWT Authentication
- **Decision:** Use JSON Web Tokens for authentication and store the signing secret in `JWT_SECRET`.
- **Reason:** JWTs provide stateless API authentication and fit protected Express routes.
- **Alternatives:** Server-side sessions or third-party identity providers.
- **Trade-offs:** Tokens need secure storage and invalidation is more complex than server-side sessions.

### bcryptjs
- **Decision:** Hash passwords with bcryptjs before saving users.
- **Reason:** It provides password hashing for the Node.js backend and is already installed.
- **Alternatives:** Node.js `crypto` or another password-hashing package.
- **Trade-offs:** bcrypt hashing is intentionally slow and requires tuning for server resources.

### CommonJS
- **Decision:** Use CommonJS imports and exports throughout the backend.
- **Reason:** It matches the project's existing JavaScript convention and Node.js modules.
- **Alternatives:** Native ES modules or a TypeScript setup.
- **Trade-offs:** CommonJS differs from browser ES module syntax but keeps the backend consistent.

### MongoDB
- **Decision:** Use MongoDB through Mongoose. Development and production connection targets are configured with `MONGODB_URI`.
- **Reason:** The application models and transaction-based workflows use MongoDB.
- **Alternatives:** A local replica set or a managed MongoDB cluster; production uses the configured Atlas cluster.
- **Trade-offs:** Hosted MongoDB requires network and credential configuration; local development is simpler with a local replica-set URI.

### Single Mongoose Connection
- **Decision:** The Express app exposes one direct `mongoose.connect()` call in `backend/app.js`; the server awaits it before listening.
- **Reason:** Keep connection setup visible and avoid a separate connection manager.
- **Environment:** Configure `MONGODB_URI` in the ignored `backend/.env`; never place its value in documentation.
- **Retained database modules:** Mongoose models, controllers, routes, database availability middleware, and application CRUD tests remain. The dedicated Atlas acceptance harness and its test-only configuration were removed.

### Backend-Only Intent Scoring
- **Decision:** Calculate intent scores only in backend services.
- **Reason:** The project convention requires server-controlled scoring.
- **Alternatives:** Frontend calculation or a separate analytics service.
- **Trade-offs:** Backend calculation protects the rules but requires activity events to reach the API.

### Socket.IO for Notifications
- **Decision:** Use Socket.IO for real-time notifications in JWT-authenticated user rooms.
- **Reason:** The notification milestone requires live delivery and the backend can join sockets to user IDs.
- **Alternatives:** HTTP polling or server-sent events.
- **Trade-offs:** Socket.IO adds connection management and deployment complexity but provides real-time delivery.
