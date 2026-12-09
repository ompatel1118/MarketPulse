# Security and Reliability Assessment — 2026-12-09

## Final hardening status (2026-12-09)

The earlier findings below describe the pre-hardening inspection state. Current code and focused tests supersede those recommendations as follows:

- **SEC-01 resolved in code:** `backend/config/runtimeEnvironment.js` enforces explicit runtime modes; `npm start` requires production and `npm run dev` selects development. Production validation runs before database connection. Focused mode/config tests pass.
- **SEC-02 already protected:** `backend/controllers/authController.js` disconnects the user's sockets on logout. Existing socket integration coverage verifies logout revocation; no duplicate implementation was needed.
- **SEC-03 resolved in code:** admin bootstrap rejects the template password and passwords shorter than 12 characters, without replacing an existing admin password. Focused credential tests pass.
- **SEC-04 compatibility retained:** login and registration still return bearer tokens and set HttpOnly cookies; auth routes now set `Cache-Control: no-store`. The client contract remains a documented design decision.
- **SEC-05 remains a configuration trust consideration:** optional `EMAIL_API_URL` remains supported for compatibility and production validation requires HTTPS. Configure only an approved trusted endpoint because the bearer key is sent there.
- **SEC-06/07 remain lower-priority review items:** existing admin email logging and informational security-header choices were not changed in this hardening pass.
- **REL-01 improved:** Axios requests time out after 15 seconds and the email provider call after 8 seconds; error handling is covered by regressions.
- **REL-02 resolved in code:** SIGINT/SIGTERM trigger bounded HTTP/Socket.IO/timer/database cleanup. The isolated startup check logged graceful shutdown completion.
- **REL-03/04 remain operational decisions:** no shared rate-limit store or external process supervisor was added; deployment topology and restart policy must be selected with the eventual host.
- **REL-05 remains unimplemented:** the stored email notification preference still has no delivery effect; current notifications are in-app/socket based.
- **REL-06 resolved in code:** Vite production builds reject missing, local, non-HTTPS, credentialed, or non-origin API URLs.

Current focused verification: backend 51/51 and frontend 22/22 tests passed; frontend lint and production build passed. Fresh online dependency audits reported zero vulnerabilities (backend 147 entries; frontend 220). These results do not replace staging or a complete browser acceptance run. Production configuration still fails validation due to missing `ACTIVITY_INGESTION_KEY`, `CORS_ORIGIN`, `FRONTEND_URL`, `EMAIL_API_KEY`, and a JWT secret below 32 characters.

## Scope and limits

This is a source/configuration review, not a penetration test or production-readiness approval. The original findings below describe the pre-hardening review and are superseded where the final status above says they were addressed. Regression tests and isolated database cleanup were run afterward; no production/staging database access or deployment was performed. Secret values were not displayed.

## Security findings

### SEC-01 — High: production-only controls fail open when `NODE_ENV` is missing or misspelled

- **Evidence:** `backend/server.js:12-13` calls `validateProductionEnvironment()` only when `NODE_ENV === 'production'`. `backend/utils/authSession.js:4-12` sets the cookie's `Secure` flag from the same exact comparison. `backend/controllers/authController.js:136-138` exposes a reset URL and suppresses production delivery warnings whenever the value is anything other than `production`.
- **Root cause:** runtime mode is an optional string check rather than a required/validated deployment mode. The backend can start without production validation, can issue a non-Secure cookie, and can return a development reset URL if the deployment environment is absent or mistyped.
- **Impact:** deployment misconfiguration can weaken session transport and expose one-time reset links in API responses; required production CORS, key-length, and email checks are also skipped.
- **Recommendation:** validate `NODE_ENV` against explicit supported values and fail closed for deployment builds/hosts; derive cookie and reset behavior from one validated mode. Add startup/config regression coverage.
- **Before deployment:** Yes. This is a release gate.

### SEC-02 — Medium: logout revokes HTTP tokens but leaves an established notification socket connected

- **Evidence:** `backend/controllers/authController.js:77-83` increments `tokenVersion` on logout but does not call `disconnectUserSockets`. `backend/services/socketServer.js:12-18` validates token version only during the handshake; after connection it schedules only the JWT-expiry disconnect (`:23-42`). Password change/reset and admin user updates do call the socket revocation helper.
- **Root cause:** logout's HTTP revocation path is not wired to the existing Socket.IO disconnect path.
- **Impact:** a socket opened before logout can continue receiving that user's notifications until token expiry, including on a shared workstation after sign-out.
- **Recommendation:** disconnect the user's sockets when logout increments token version, consistent with password reset/change and admin revocation. Add a focused regression that logs out with an open socket and confirms it cannot receive subsequent notifications.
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

### SEC-05 — Low: configurable email endpoint can receive the provider bearer key

- **Evidence:** `backend/services/emailService.js:2-9` sends `Authorization: Bearer <EMAIL_API_KEY>` to `EMAIL_API_URL`; `backend/config/validateProductionEnvironment.js:36-37` checks HTTPS but does not restrict the hostname.
- **Root cause:** a configurable endpoint is trusted based on scheme alone.
- **Impact:** an erroneous or malicious secret-store value can send the email API key to an arbitrary HTTPS host.
- **Recommendation:** if only Resend is supported, remove the override or validate against its host; if custom providers are intentional, document the trust boundary and validate an approved host allowlist.
- **Before deployment:** Yes if the endpoint override is set; otherwise ensure it remains the known provider endpoint.

### SEC-06 — Low: bootstrap logs include administrator email addresses

- **Evidence:** `backend/utils/seedAdmin.js:30,40` prints the normalized admin email on success.
- **Root cause:** operational messages include an account identifier that is not required to confirm success.
- **Impact:** email addresses may be copied to shared or long-retention logs. No password or token is logged by these statements.
- **Recommendation:** log a generic success message or use a controlled, privacy-aware audit log.
- **Before deployment:** Recommended before production log retention is enabled.

### SEC-07 — Informational: API/security response headers are not configured in the backend

- **Evidence:** `backend/app.js` configures CORS, JSON parsing, routing, and errors but no explicit security-header middleware or CSP policy is present; no upload handling was found.
- **Root cause:** browser security headers are left to the static frontend host or reverse proxy.
- **Impact:** if the deployment edge does not set appropriate headers, browsers may receive weaker framing/content-type/referrer protections. CSP belongs on the served frontend and must be tested against the app's scripts/styles.
- **Recommendation:** define required headers at the selected edge or through an approved middleware change; add a compatible CSP for the frontend after the build/deployment path is known.
- **Before deployment:** Confirm an owner for these headers; a CSP is recommended, not a prerequisite for the JSON API alone.

## Existing protections observed

- Public registration explicitly creates `sales_rep`; passwords are bcrypt-hashed with cost 12 and removed from normal user responses (`backend/controllers/authController.js:37-59`).
- JWTs carry an expiry (12 hours or seven days), and middleware checks user activity and token version (`backend/utils/generateToken.js:3-7`, `backend/middleware/authMiddleware.js:8-38`). Session cookies are HttpOnly and SameSite Strict; `Secure` depends on production mode (`backend/utils/authSession.js:4-12`).
- Reset tokens are random, hashed at rest, expire, and are invalidated on use. Auth routes have per-IP registration/login/reset throttles (`backend/routes/authRoutes.js:17-29`).
- Protected module routes use authentication and role middleware. Activity ingestion checks a shared key with timing-safe comparison, validates its payload, limits request size/rate, and writes related records transactionally (`backend/controllers/activityController.js:15-20`, `backend/app.js:28-39`).
- CORS uses explicit configured origins with credentials, and unsafe methods have an additional origin check (`backend/app.js:19-41`). Proxy trust is disabled unless exact IP/CIDR values are configured.
- `.env` is ignored by Git (`.gitignore:2`); the template contains placeholders. No file-upload route or multipart handler was found.

## Reliability findings

### REL-01 — Medium: browser API and email requests have no explicit deadline

- **Evidence:** `frontend/src/services/api.js:3-7` creates Axios without a timeout. `backend/services/emailService.js:8-19` calls `fetch` without an abort signal/deadline.
- **Root cause:** application requests rely on browser, Node, proxy, and provider defaults rather than an explicit service budget.
- **Impact:** a stalled backend/provider can leave page loading states or password-reset requests pending for an extended time.
- **Recommendation:** define request budgets based on observed endpoint needs; handle timeout errors through existing retry/error UI. Give provider calls a bounded timeout and avoid retrying one-time email sends without an idempotency strategy.
- **Before deployment:** Recommended before broad production use; email reset needs a bounded provider call before enabling delivery.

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

### REL-05 — Low: notification email preference is stored but has no sending behavior

- **Evidence:** `backend/controllers/userController.js:43-64` accepts `emailNotifications`; notification delivery in `backend/services/notificationService.js:12-35` checks only `inAppNotifications` and Socket.IO.
- **Root cause:** the preference schema/UI anticipates an email channel that is not implemented.
- **Impact:** users may believe they will receive emails when only in-app notifications work.
- **Recommendation:** label the preference as unavailable or implement a separately approved email notification feature.
- **Before deployment:** Fix the product wording before exposing the preference to customers; no email transport is required for current in-app notifications.

### REL-06 — Medium: the production frontend silently defaults its API base URL to localhost

- **Evidence:** `frontend/src/services/api.js:3-6` falls back to `http://localhost:5000` if `VITE_API_URL` is unset. Vite embeds the value at build time.
- **Root cause:** production API configuration is optional in frontend code and not validated at build time.
- **Impact:** a hosted frontend built without the variable sends API requests to each visitor's own machine and appears disconnected.
- **Recommendation:** make CI/release build configuration explicitly supply the HTTPS API origin and add a production-build check that rejects the development fallback.
- **Before deployment:** Yes. Set and verify the production API URL for every build.

## Dependency and configuration status

- Backend and frontend manifests/lockfiles resolve their declared top-level dependency trees (`npm ls --depth=0` completed successfully for both packages). Backend direct packages are bcryptjs, cors, dotenv, express, jsonwebtoken, mongoose, socket.io, and dev-only nodemon. Frontend direct packages are @tailwindcss/vite, axios, react, react-dom, react-router-dom, recharts, socket.io-client, tailwindcss, @testing-library/react, @testing-library/user-event, @types/react, @types/react-dom, @vitejs/plugin-react, jsdom, oxlint, and vite. Lockfiles contain 147 backend and 220 frontend package entries; these include transitive packages. No unused direct dependency was confirmed by this inspection.
- Registry-backed outdated-package comparison was not possible, so freshness is also unverified. No automatic upgrade or audit fix was run.
- Online `npm audit` could not retrieve registry advisories. Current offline cached audits reported zero findings (backend 147, frontend 220), but this cannot establish current vulnerability status. The last full registry-backed zero-finding audit is historical (2026-12-07); current vulnerability status is **UNVERIFIED**.
- A previous local production-config validation recorded missing activity key, CORS origin, frontend origin, and email key plus a JWT secret below the 32-character threshold. The `.env` file was not read in this assessment. Production requires an approved secret-store setup and successful validation before deployment.
- No provider-specific application configuration, dependency, lockfile entry, deployment script, or database setting remains in the project. Deployment is target-neutral; no staging target/access was supplied.

## Recommended order

1. Fix SEC-01 and SEC-02, then align the admin bootstrap password policy (SEC-03).
2. Decide the browser/API token response contract (SEC-04) and constrain trusted email endpoint configuration (SEC-05).
3. Set and verify the production frontend API URL; add graceful shutdown and bounded HTTP/provider request behavior; define one-instance versus shared rate-limit deployment.
4. Clarify the inactive email-notification preference and reduce unnecessary email-address logging.
5. Restore npm registry access, rerun online audits, then perform approved security regression checks and staging verification.

No code changes or test runs were made as part of this assessment. It does not certify production readiness.
