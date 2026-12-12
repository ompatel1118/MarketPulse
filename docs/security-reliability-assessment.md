# Security and Reliability Assessment — 2026-12-09

## Final hardening status (2026-12-09)

The earlier findings below describe the pre-hardening inspection state. Current code and focused tests supersede those recommendations as follows:

- **SEC-01 resolved in code:** `backend/config/runtimeEnvironment.js` enforces explicit runtime modes; `npm start` requires production and `npm run dev` selects development. Production validation runs before database connection. Focused mode/config tests pass.
- **SEC-02 already protected:** `backend/controllers/authController.js` disconnects the user's sockets on logout. Existing socket integration coverage verifies logout revocation; no duplicate implementation was needed.
- **SEC-03 resolved in code:** admin bootstrap rejects the template password and passwords shorter than 12 characters, without replacing an existing admin password. Focused credential tests pass.
- **SEC-04 compatibility retained:** login and registration still return bearer tokens and set HttpOnly cookies; auth routes now set `Cache-Control: no-store`. The client contract remains a documented design decision.
- **SEC-07 remains a lower-priority review item:** informational security-header choices were not changed in this hardening pass.
- **REL-02 resolved in code:** SIGINT/SIGTERM trigger bounded HTTP/Socket.IO/timer/database cleanup. The isolated startup check logged graceful shutdown completion.
- **REL-03/04 remain operational decisions:** no shared rate-limit store or external process supervisor was added; deployment topology and restart policy must be selected with the eventual host.
- **REL-06 resolved in code:** Production frontend API calls use relative paths through Vercel rewrites, preserving the active page origin.


## Scope and limits

This is a source/configuration review, not a penetration test or production-readiness approval. The original findings below describe the pre-hardening review and are superseded where the final status above says they were addressed. Regression tests and isolated database cleanup were run afterward; no production/staging database access or deployment was performed. Secret values were not displayed.

## Security findings

### SEC-01 — High: production-only controls fail open when `NODE_ENV` is missing or misspelled

- **Recommendation:** validate `NODE_ENV` against explicit supported values and fail closed for deployment builds/hosts; derive cookie and reset behavior from one validated mode. Add startup/config regression coverage.
- **Before deployment:** Yes. This is a release gate.

### SEC-02 — Medium: logout revokes HTTP tokens but leaves an established notification socket connected

- **Root cause:** logout's HTTP revocation path is not wired to the existing Socket.IO disconnect path.
- **Impact:** a socket opened before logout can continue receiving that user's notifications until token expiry, including on a shared workstation after sign-out.
- **Before deployment:** Yes, before relying on logout as complete session revocation.

### SEC-03 — Medium: admin bootstrap accepts a six-character password

- **Evidence:** `backend/utils/seedAdmin.js:17-18` accepts passwords of six characters, while public auth validation requires 8–128 (`backend/controllers/authController.js:22-25`) and admin-created users require at least eight (`backend/controllers/userController.js:70-80`). The seed does hash the accepted password.
- **Root cause:** the separate bootstrap CLI retained a weaker minimum than the active account workflows.
- **Impact:** an operator can initialize or re-activate an administrator using a substantially weaker password than the rest of the application permits.
- **Recommendation:** align bootstrap validation with the account policy and require a unique, high-entropy bootstrap password. Review the existing-account role-promotion behavior before using the command in production.
- **Before deployment:** Yes, before using the bootstrap command with production credentials.

### SEC-04 — Medium: login and registration return the session JWT to JavaScript as well as setting an HttpOnly cookie

- **Evidence:** `backend/controllers/authController.js:56-57` and `:72-73` return `{ token, user }` after setting the cookie. `frontend/src/context/AuthContext.jsx:45-60` uses the returned user and cookie credentials but ignores the token.
- **Root cause:** bearer-token API compatibility is combined with cookie-based browser authentication without a documented consumer boundary.
- **Impact:** any script running in the page can read the response token, reducing the protection provided by the HttpOnly cookie if an XSS defect is present.
- **Recommendation:** decide and document the client contract. Prefer cookie-only browser responses if no browser consumer needs the JSON token; preserve bearer access only in an explicit API contract with separate threat analysis and regression coverage.
- **Before deployment:** Resolve before public launch; compatibility expectations should be reviewed before changing the response.

### SEC-07 — Informational: API/security response headers are not configured in the backend

- **Evidence:** `backend/app.js` configures CORS, JSON parsing, routing, and errors but no explicit security-header middleware or CSP policy is present; no upload handling was found.
- **Root cause:** browser security headers are left to the static frontend host or reverse proxy.
- **Impact:** if the deployment edge does not set appropriate headers, browsers may receive weaker framing/content-type/referrer protections. CSP belongs on the served frontend and must be tested against the app's scripts/styles.
- **Recommendation:** define required headers at the selected edge or through an approved middleware change; add a compatible CSP for the frontend after the build/deployment path is known.
- **Before deployment:** Confirm an owner for these headers; a CSP is recommended, not a prerequisite for the JSON API alone.

## Existing protections observed

- Public registration explicitly creates `sales_rep`; passwords are bcrypt-hashed with cost 12 and removed from normal user responses (`backend/controllers/authController.js:37-59`).
- JWTs carry an expiry (12 hours or seven days), and middleware checks user activity and token version (`backend/utils/generateToken.js:3-7`, `backend/middleware/authMiddleware.js:8-38`). Session cookies are HttpOnly and SameSite Strict; `Secure` depends on production mode (`backend/utils/authSession.js:4-12`).
- Protected module routes use authentication and role middleware. Activity ingestion checks a shared key with timing-safe comparison, validates its payload, limits request size/rate, and writes related records transactionally (`backend/controllers/activityController.js:15-20`, `backend/app.js:28-39`).
- CORS uses explicit configured origins with credentials, and unsafe methods have an additional origin check (`backend/app.js:19-41`). Proxy trust is disabled unless exact IP/CIDR values are configured.
- `.env` is ignored by Git (`.gitignore:2`); the template contains placeholders. No file-upload route or multipart handler was found.

## Reliability findings

### REL-01 — Medium: browser API and email requests have no explicit deadline

- **Root cause:** application requests rely on browser, Node, proxy, and provider defaults rather than an explicit service budget.

### REL-02 — Medium: no graceful HTTP/Socket.IO/database shutdown path

- **Evidence:** `backend/server.js:28-38` creates a local HTTP server and starts Socket.IO/timer work but installs no `SIGTERM`/`SIGINT` handler or coordinated close sequence.
- **Root cause:** startup is implemented, but termination/drain lifecycle is not.
- **Impact:** a host restart can cut off active HTTP requests or sockets and stop without orderly Mongoose disconnection.
- **Recommendation:** add an approved graceful shutdown path that stops scheduled work, closes HTTP and Socket.IO listeners, then closes Mongoose with a bounded deadline.
- **Before deployment:** Yes for hosts that restart/replace instances; validate against the chosen host's termination window.

### REL-03 — Medium: abuse limits are per-process memory only

- **Evidence:** `backend/middleware/authRateLimit.js:1-24` and `backend/middleware/activityIngestionGuard.js:1-25` each store buckets in an in-memory `Map`; root `README.md` documents that counters reset on restart and are not shared across instances.
- **Root cause:** no shared limiter store is configured.
- **Impact:** limits reset on restart, can be bypassed across replicas, and memory-cap eviction removes the oldest active bucket at capacity.
- **Recommendation:** keep one instance or add a shared store and monitor limiter eviction before horizontal scaling. Preserve explicit trusted-proxy configuration so IP keys cannot be spoofed.
- **Before deployment:** Yes before scaling beyond one backend instance; one instance has documented limits.

### REL-04 — Low: transient database startup failures rely on an external supervisor

- **Evidence:** `backend/server.js:15-43` waits for MongoDB and exits on connection failure/15-second timeout. `backend/app.js:79-88` uses one Mongoose connect call with a 10-second server-selection timeout; no application-level startup retry loop is configured.
- **Root cause:** startup intentionally fails closed and delegates restart/retry to the process manager.
- **Impact:** a temporary database outage prevents the process from serving until restarted, although it does not open a listener with an unavailable database.
- **Recommendation:** ensure the selected process manager restarts on failure with bounded backoff and alerting; only add in-process retries if operational requirements justify them.
- **Before deployment:** Yes, confirm supervisor restart policy and health checks.

### REL-06 — Medium: the production frontend silently defaults its API base URL to localhost

- **Evidence:** `frontend/src/services/api.js:3-6` uses relative `/api` requests in production; development uses `VITE_API_URL` or `http://localhost:5000`.
- **Root cause:** production API configuration is optional in frontend code and not validated at build time.
- **Impact:** a hosted frontend built without the variable sends API requests to each visitor's own machine and appears disconnected.
- **Recommendation:** keep production requests on the active frontend origin and validate the Vercel rewrite target.
- **Before deployment:** Yes. Set and verify the production API URL for every build.

## Dependency and configuration status

- Backend and frontend manifests/lockfiles resolve their declared top-level dependency trees (`npm ls --depth=0` completed successfully for both packages). Backend direct packages are bcryptjs, cors, dotenv, express, jsonwebtoken, mongoose, socket.io, and dev-only nodemon. Frontend direct packages are @tailwindcss/vite, axios, react, react-dom, react-router-dom, recharts, socket.io-client, tailwindcss, @testing-library/react, @testing-library/user-event, @types/react, @types/react-dom, @vitejs/plugin-react, jsdom, oxlint, and vite. Lockfiles contain 147 backend and 220 frontend package entries; these include transitive packages. No unused direct dependency was confirmed by this inspection.
- Registry-backed outdated-package comparison was not possible, so freshness is also unverified. No automatic upgrade or audit fix was run.
- Online `npm audit` could not retrieve registry advisories. Current offline cached audits reported zero findings (backend 147, frontend 220), but this cannot establish current vulnerability status. The last full registry-backed zero-finding audit is historical (2026-12-07); current vulnerability status is **UNVERIFIED**.
- No provider-specific application configuration, dependency, lockfile entry, deployment script, or database setting remains in the project. Deployment is target-neutral; no staging target/access was supplied.

## Recommended order

1. Confirm remaining browser/API security design decisions.
2. Set and verify the production frontend API URL; retain graceful shutdown and define one-instance versus shared rate-limit deployment.
3. Restore npm registry access, rerun online audits, then perform approved security regression checks and staging verification.

This assessment records prior security and reliability findings and does not certify production readiness.
