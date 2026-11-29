# Spectra CC update notes

This update preserves the existing public brand system and CMS data model, while improving page feedback and admin usability.

## Included
- Public and admin route loading boundaries with lightweight loading states.
- Lazy image decoding/loading on public and admin image previews.
- Subtle page-entry and hover motion, with `prefers-reduced-motion` support.
- WordPress-inspired admin workspace: left sidebar, top bar, responsive navigation, and normal document scrolling.
- CRUD save/publish/delete/reorder feedback; content edits update client state without unnecessary full route refreshes.
- Password recovery via Resend transactional email. Reset links are one-time, expire after 15 minutes, and require a fresh 6-digit TOTP code. Successful reset revokes all sessions.

## Required deployment configuration
1. Verify the sending domain in Resend and configure its DNS records.
2. Add `RESEND_API_KEY` using `npx wrangler secret put RESEND_API_KEY`.
3. Set `EMAIL_FROM` to a sender address on that verified domain and set `SITE_URL` to the production HTTPS URL in `wrangler.jsonc`.
4. Apply the D1 migration: `npx wrangler d1 migrations apply spectracc --remote`.
5. Deploy: `npm run cf:deploy`.

Resend Free currently includes 3,000 transactional emails per month and a daily limit of 100 emails. See https://resend.com/pricing.

## Validation
The TypeScript/TSX files passed a syntax transpilation check. A full Next.js/Cloudflare build and browser acceptance test were not run in this environment because dependencies could not be installed during the session. Complete those checks in the project environment before production deployment.
