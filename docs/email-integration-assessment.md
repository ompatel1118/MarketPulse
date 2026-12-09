# Email Integration Assessment — 2026-12-09

## Scope and outcome

MarketPulse has one server-side provider integration: password-reset email through the Resend-compatible HTTP API. No provider was configured for this verification and no email was sent. The provider call now has an 8-second timeout. There is no welcome-email workflow, campaign email sender, or notification email sender.

## Workflow inventory

| Feature | Exists and connected? | Essential? | External provider? | Effect if email is disabled | Recommendation |
|---|---|---|---|---|---|
| Password reset | Yes. `POST /api/auth/forgot-password` creates a random one-hour token, stores its SHA-256 hash, and calls `sendPasswordResetEmail` (`backend/controllers/authController.js:122-143`, `backend/services/emailService.js:1-29`). The response is generic; in non-production mode it also returns a development reset URL. | Self-service recovery is useful, but not required for normal sign-in or CRM operation. | Yes. The service sends a bearer-authenticated JSON request; default endpoint is `https://api.resend.com/emails`. | Users cannot receive the reset link and need another account recovery process. In production the config validator currently requires email settings, so missing settings stop startup; if that validator is bypassed, the API returns the generic response and logs that delivery failed. | Retain the code; configure and verify later. Before sending, supply the provider key, provider-verified `EMAIL_FROM`, production frontend HTTPS origin, and designated test inbox. Test with explicit send approval. |
| Welcome emails | No. Registration creates the account and session (`backend/controllers/authController.js:37-59`) and does not call the email service. | No; current registration is usable without one. | No. | None. | Do not add or imply a welcome-email capability until requested. |
| Campaign emails | No. Campaign creation/launch manages target-account records and in-app notifications. The launch response explicitly says no message or external campaign was sent (`backend/controllers/campaignController.js:190-219`). | Sending is not part of the implemented campaign workflow. | No. | Campaign/account management continues to work; no marketing message is sent to contacts. | Retain the current honest, non-sending behavior. Treat sending as a separate future feature with consent, unsubscribe, provider, and delivery requirements. |
| Notification emails | No. Notifications are persisted and optionally emitted to the recipient's Socket.IO room (`backend/services/notificationService.js:12-35`). The `emailNotifications` preference is stored by user settings (`backend/controllers/userController.js:43-64`) but is not consumed by a sender. | In-app/real-time notifications are the implemented feature; email delivery is not essential to them. | No for current notifications. | In-app notifications and Socket.IO continue; the stored email preference currently has no delivery effect. | Keep in-app notifications. Before exposing the email preference as functional, either label it as not yet active or implement notification email delivery in a separately approved change. |
| Contact/lead email actions | The UI renders `mailto:` links for stored email addresses; there is no server-side send workflow. | No server email integration. | The user's local mail client may open; MarketPulse does not send. | CRM records remain available; the mail-client shortcut is absent or unusable if no client is configured. | Keep separate from provider delivery; do not describe it as an integrated email sender. |

## Provider configuration and handling

- `EMAIL_API_KEY` and `EMAIL_FROM` are read by `backend/services/emailService.js`. Missing either returns `not_configured` without calling the provider.
- `EMAIL_API_URL` optionally overrides the endpoint and defaults to Resend. Production validation requires HTTPS (`backend/config/validateProductionEnvironment.js:36-37`), but does not restrict the host to Resend. Only use a trusted endpoint because the service sends its bearer key to the configured host.
- The provider request includes a recipient, subject, and HTML reset link (`backend/services/emailService.js`). It has an 8-second abort timeout; timeout and network failures return generic failure results without logging credentials or reset tokens. Mocked timeout coverage passes. No live provider request was made.
- The reset token is 32 random bytes, stored as a SHA-256 hash, expires in one hour, and is cleared after reset (`backend/controllers/authController.js:129-160`). The public response message does not disclose whether an account exists.
- The production validator requires `EMAIL_API_KEY` and `EMAIL_FROM` even though the rest of the application can run without email in development. A previous local validator check recorded missing production email configuration; no secret values were read for this assessment.
- The current email template is inline HTML rather than a separate template file. No queue, retry policy, delivery webhook, bounce processing, or provider status persistence was found.

## Recommendation

Retain the password-reset integration and configure it through the approved secret store when deployment is selected. Create a provider API key and verify the sender domain/address with the provider; set `EMAIL_API_KEY`, verified `EMAIL_FROM`, and production `FRONTEND_URL`. The default provider endpoint is already configured in code. Keep campaign and notification email marked as unimplemented. No email was sent during cleanup.
