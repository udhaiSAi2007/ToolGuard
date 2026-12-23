# Local authentication

The full launcher uses Better Auth, PostgreSQL and Mailpit. The demo launcher exposes a temporary, isolated sandbox and disables account actions. A sandbox cookie does not establish a verified user session.

## Try a local account

1. Run `npm run dev` from `D:\ToolGuard\app` with the existing local database configured. Open [Sign up](http://127.0.0.1:3000/signup).
2. Use a unique synthetic address under `example.test`, a full name and a new 12–128 character password. Review both version 1.0 drafts before selecting the Terms and Privacy boxes.
3. Open [Mailpit](http://127.0.0.1:8025) on this machine. It captures test mail locally. No real inbox is involved. Anyone with access to this inbox can read the test codes.
4. Paste the six digits into the verification boxes. Codes expire after five minutes. Resends are limited to one per minute. Five failed attempts exhaust a challenge. Verified accounts still require a separate sign-in.
5. [Sign in](http://127.0.0.1:3000/login). Select **Remember me** to retain the session across browser restarts. Use **Verify an existing email** to resume a pending verification.
6. Under **Settings → Security**, inspect sessions and login history, revoke a session, change your password or enroll an authenticator. Enter the setup key into the authenticator, save the recovery codes privately, then verify the first code. Sign-in accepts a time-based code or one unused backup code.
7. **Forgot password?** requests a separate reset code. Resetting the password ends existing sessions. **Settings → Privacy** exports data and offers account deletion with the current password and confirmation. Local backups and Mailpit messages have separate retention.

## Server controls

- `apps/web/app/api/auth/[...all]/route.ts` validates host, origin, method, allowed routes and input. Account changes use same-origin JSON requests with a bounded body and database-backed rate limits. Login errors use a shared message.
- `apps/web/auth.ts` configures Better Auth password handling, one-time codes protected with a server key, optional TOTP and encrypted provider tokens. Session cookies are HTTP-only, with SameSite Lax. Secure cookies are enabled for HTTPS. HTTP is limited to local development. Session lifetime is seven days with a one-day update window and a ten-minute fresh-session window.
- Protected operations reload the session from the server and check a verified email, active user and owner membership. Session management exposes opaque revocation references. Passwords, codes and tokens must stay out of logs, links, source control and browser storage APIs.
- The existing database migration creates the owner's workspace and legal consent records. Account deletion clears private uploads and cascades through owned workspace records.
- Two-step verification, reset, sign-up and verification are states of the account form. Session management and authenticator enrollment live in Settings.

## Configuration

Keep the generated local `.env` private. Use the same loopback origin for all browser actions. Leave `SMTP_HOST=127.0.0.1`, `SMTP_PORT=1025` and `SMTP_ALLOW_EXTERNAL=false` for development. Mailpit requires no credentials.

For a future approved SMTP connection, enter the authorized sender in `SMTP_FROM` and set the provider's host, port, user and password locally. Do not enable `SMTP_ALLOW_EXTERNAL=true` without permission for real delivery. The transport uses TLS on port 465 or requests STARTTLS on other external ports. Restart services after changes. External delivery has not been verified.

Google is optional. Register the exact redirect URI `http://127.0.0.1:3000/api/auth/callback/google` in an approved development OAuth client and enter `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` privately. Restart the server. Registration requires consent, and automatic provider registration from the login screen is disabled. Do not use a personal account for testing. OAuth is unverified until a provider is configured.

## Verification

The API integration suite in `tests/auth.integration.test.ts` uses `toolguard_test` and Mailpit. The Playwright account flow in `tests/account.spec.ts` requires the isolated build on port 3002. It checks the local database and mail guard before creating a random synthetic account, verifying the OTP, signing in and deleting the account. Recording is disabled in that test. Run `npm run build` before `npm run test:e2e`. Consult PROGRESS.md for the latest actual results.


## Free provider configuration and release checks

The current setup uses local Mailpit. Keep the existing private configuration on D. All account variables are server-only. Never paste values into chat, test fixtures or screenshots. The test and demo modes disable network delivery and social sign-in.

- **Sign-in only.** After approval, use a dedicated Google web client for the test application, with the exact loopback callback above and an approved test identity. Keep the client secret outside the UI. The provider requests only openid, email and profile, disables implicit signup, and does not combine previous permissions. The route checks the state, PKCE challenge, destination, scopes and callback before redirecting. The Google callback is handled by Better Auth. See [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect) and [Better Auth configuration](https://better-auth.com/docs/authentication/google).
- **Account mail.** The implemented external option is the [Brevo Free plan](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan), currently limited to 300 sends per day across the account. Do not enroll in billing, paid add-ons or overages. Before enabling delivery, confirm an authorized sender can be verified for free. Stop at Mailpit if verification would incur costs. Only use the [SMTP relay](https://help.brevo.com/hc/en-us/articles/7924908994450-Send-transactional-emails-using-Brevo-SMTP) at `smtp-relay.brevo.com`, port 587 with required STARTTLS or 465 with TLS, a verified plain address in SMTP_FROM, the relay login in SMTP_USER and an SMTP key in SMTP_PASSWORD. Keep SMTP_ALLOW_EXTERNAL false until the owner explicitly authorizes a real message. Mail transport is separate from the simulated agent Gmail tool.
- **Pending live checks.** With permission, test the consent screen, denial, registration with both agreements, verified return to the private workspace, sign-out and sign-in. Confirm delivery to one designated test recipient, expiration, resend and password recovery. Disable external delivery and restore the Mailpit settings afterward. This project has no approved external account.

