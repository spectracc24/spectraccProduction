# Admin authentication

Sign-in = password + Turnstile (step 1), then a 6-digit authenticator code or a one-time recovery code (step 2). There is no sign-up and no way to get in without 2FA.

## Set-up (once, production)
1. Create the Turnstile widget in the Cloudflare dashboard (free). Keep the site key and the secret.
2. Set the Worker secrets (never commit them):
   `wrangler secret put AUTH_SECRET`, `wrangler secret put AUTH_PEPPER` (each: `openssl rand -base64 48`), `wrangler secret put TURNSTILE_SECRET`.
   Put the public site key in `wrangler.jsonc` under `"vars": { "TURNSTILE_SITE_KEY": "..." }`.
   Do not set `TURNSTILE_VERIFY_URL` in production (it exists only so tests can use a mock server).
3. Apply migrations: `wrangler d1 migrations apply spectracc --remote`.
4. Create the admin (same AUTH_SECRET / AUTH_PEPPER values in your shell):
   `node --experimental-strip-types --no-warnings scripts/create-admin.ts --email you@example.org`
   Scan/enter the setup key in an authenticator app, store the recovery codes offline, then run the printed `wrangler d1 execute ... --file=seed/admin.sql`, and delete `seed/admin.sql`.
5. Lost phone: use a recovery code, or re-run step 4 (this replaces the password, the 2FA secret and the recovery codes, and signs out all sessions).

## What protects what
| Threat | Defence |
|---|---|
| Bots / credential stuffing | Turnstile verified on the server (fails closed), 10 attempts per IP and 5 wrong passwords per account per 15 min, checked before any password hashing |
| Stolen database | Passwords are PBKDF2-SHA256 (100,000 iterations, the Workers maximum) mixed with a secret pepper that is not in the database; TOTP secrets are AES-GCM encrypted with a Worker secret; sessions store only a SHA-256 of the token |
| Guessing the 2FA code | 5 tries per sign-in, then the pending session is destroyed; each 30-second step works once (replay blocked) |
| Cross-site requests | Cookies are `__Host-`, HttpOnly, Secure, SameSite=Strict; every POST must be same-origin JSON |
| Session theft by script | Token is HttpOnly; admin pages are `no-store` and `noindex` |
| Unknown vs wrong account | Same message, same hashing work |
| Forensics | `audit_log` records sign-ins, failures, lockouts, recovery-code use and sign-outs (no passwords or codes) |

## Free-plan caveat (CPU)
Workers Free allows 10 ms CPU per request. A 100,000-iteration PBKDF2 check costs more than that (reports range from tens of ms). Cloudflare tolerates occasional overage, and only two requests per sign-in hash a password path (one), so a single admin will rarely notice, but it is not guaranteed. After deploying, sign in a few times and watch the Worker's CPU time / errors in the dashboard (`wrangler tail`). If you see "Exceeded CPU Limit" (error 1102): put Cloudflare Access in front of /admin (free for small teams) or move to Workers Paid. Do not lower the iteration count.


## Email password recovery

Password recovery uses Resend transactional email. Configure `RESEND_API_KEY` as a Cloudflare Worker secret, and set the public `EMAIL_FROM` and `SITE_URL` vars. The sender domain must be verified in Resend. The request endpoint returns a generic response to avoid account enumeration, stores only a SHA-256 token hash, and limits reset links to 15 minutes and one use. Completion requires both the emailed link and a fresh 6-digit TOTP code. A successful reset updates the password, consumes the TOTP step, and revokes all active sessions.
