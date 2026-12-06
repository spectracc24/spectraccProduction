# Course ratings and comments

Visitors can rate a course (1–5 stars) and leave a comment. There is no registration: they type their email address
(Gmail, Outlook/Microsoft, Yahoo, any provider), we email a one-time 6-digit code, and a correct code signs them in for 7 days.

## How it works
1. **Course page → "Sign in to rate or comment"**: email + Turnstile check → `POST /api/reviews/otp/request`. A 6-digit code is emailed through Resend (same setup as admin password recovery; sender is `EMAIL_FROM`).
2. They type the code → `POST /api/reviews/otp/verify`. The code is valid 10 minutes and works once. A correct code creates a `reviewers` row (if new) and sets the `__Host-scc_reviewer` cookie (HttpOnly, Secure, SameSite=Lax, 7 days). Only a SHA-256 of the cookie token is stored.
3. Signed in, they pick 1–5 stars, a display name (shown publicly) and an optional comment (max 1000 characters) → `POST /api/courses/<slug>/review`. One review per person per course; posting again edits it. They can delete their own review or sign out.
4. The course page shows the average, a 5-to-1 breakdown and the latest 50 comments. The course catalog cards show the average and count. Email addresses are never public.

## Safeguards
| Risk | Defence |
|---|---|
| Using the form to spam inboxes | Turnstile verified on the server; 8 codes per IP per hour; 3 codes per address per 15 minutes |
| Guessing the 6 digits | 5 wrong tries kill the code (counted atomically in one SQL statement); a fresh code is needed; also 10 checks per address and 20 per IP per 15 minutes |
| Reading codes from a database copy | Only `SHA-256(email + code + AUTH_SECRET)` is stored; codes are generated without modulo bias |
| Reuse of a code | Deleted on first correct use |
| Cross-site requests | Every POST/DELETE must be same-origin JSON |
| XSS in names/comments | Stored as plain text, rendered by React (escaped); control and bidi-override characters are stripped |
| Floods of reviews | 10 posts per person per hour |
| Abuse | Admin → **Reviews**: hide/show or delete a review; **Block** signs the person out, stops them posting and hides all their reviews. A blocked address gets the normal reply but no email |

Editing a review keeps its moderation status, so a hidden review stays hidden after the author edits it (the author still sees it with a note).

## Deploying (order matters)
1. **Apply the migration first**, then deploy the code: `npx wrangler d1 migrations apply spectracc --remote` (adds `0004_course_reviews.sql`). The course pages query the new tables, so deploying code before the migration breaks `/courses`.
2. `npm run cf:deploy`.
3. No new secrets or variables: it reuses `AUTH_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `TURNSTILE_SECRET`, `TURNSTILE_SITE_KEY`. Make sure the Turnstile widget allows the public hostname (it already does if admin login works on that host).
4. Try it with a real mailbox: open a course, request a code, check the email arrives (also look in spam), post a review, then hide/delete it from `/admin/reviews`.

`RESEND_API_URL` exists only so tests can point the mailer at `tests/mock-resend.mjs`. Never set it in production.

## Tests
- `npm run test:unit` includes `tests/reviews.unit.test.ts` (email normalising, code generation/hash, text cleaning).
- `tests/reviews.integration.test.ts`: full flow against the running Worker (see the header of the file for the setup: Worker on :8810, `tests/mock-turnstile.mjs`, `tests/mock-resend.mjs`, `.dev.vars` with the test values, an admin created with `scripts/create-admin.ts --dev --json /tmp/admin-secrets.json`, and a published course `rv-test-course`). Requires Node 22+ (`node:sqlite`).

## Not included (possible later)
- "Sign in with Google / Microsoft" buttons (OAuth). They need a Google Cloud / Microsoft Entra app (client ID and secret) and add little over the email code, since a code sent to a Gmail or Outlook address already proves ownership of that account.
- Pagination beyond the latest 50 comments; "helpful" votes; replies from the team.
