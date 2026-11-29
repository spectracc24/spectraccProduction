# Deploying Spectra CC on Cloudflare

Services used: Workers, D1, Turnstile. Media is linked from public Google Drive or other public URLs; no R2 is required. Run every command from the project folder.

**Read this first**
- This project no longer uses R2. Workers, D1 and Turnstile can be used on the free plan without adding R2 billing/card details.
- Media fields in Admin accept public Google Drive share links or direct image/PDF URLs. Set files to “Anyone with the link” as Viewer for public site content.
- Do not point your real domain at this yet. First deploy to the free `workers.dev` address, test it in a browser, and only then move the domain (step 9).

## 0. Once
```
node -v                 # must be 22 or newer
npm install             # (the package has no lock file, so not "npm ci")
npx wrangler login      # opens the browser to log in to Cloudflare
```

## 1. Database
```
npx wrangler d1 create spectracc
```
Copy the printed `database_id` into `wrangler.jsonc`, replacing `REPLACE_ME` in `d1_databases`.

## 2. Media (no R2)

Store images and PDFs in Google Drive or another host. In Drive, set public files to **Anyone with the link — Viewer**, then paste the share URL into the Admin media fields. Image share URLs are normalized to a thumbnail/embed URL for display. This is convenient for early-stage use, but Drive is not a dedicated CDN and may throttle or change link behavior.

## 3. Tables and starting data
```
npx wrangler d1 migrations apply spectracc --remote
npx wrangler d1 execute spectracc --remote --file=seed/seed.sql
```
The seed holds settings, the 8 disciplines, 5 social links, and sample/placeholder records as **drafts**. It publishes nothing. Publications starts as "Coming soon".

## 4. First deploy (to a free workers.dev address)
```
npm run cf:deploy
```
The first time, Wrangler asks you to choose a workers.dev subdomain. When it finishes it prints the address, for example `https://spectracc.YOURNAME.workers.dev`. Open it: the site loads, the lists are empty, and `/admin/login` shows "Turnstile is not configured" (that is correct for now).

## 5. Turnstile (bot check on the login), free
Dashboard -> Turnstile -> Add widget. Hostname: the workers.dev host from step 4 (without https://), for example `spectracc.YOURNAME.workers.dev`. Widget mode: Managed. Keep the **site key** and the **secret key**.

## 6. Settings and secrets
Generate two long random values (run twice) and keep them in your password manager, because the admin account depends on them:
```
openssl rand -base64 48
```
```
npx wrangler secret put AUTH_SECRET        # paste the first value
npx wrangler secret put AUTH_PEPPER        # paste the second value
npx wrangler secret put TURNSTILE_SECRET   # paste the Turnstile secret key
npx wrangler secret put RESEND_API_KEY      # paste the Resend API key (Free: 3,000 emails/month, 100/day)
```
In Resend, verify the sending domain and configure its DNS records. Create an API key. In `wrangler.jsonc`, under `vars`, fill in `TURNSTILE_SITE_KEY`, `SITE_URL` (the public HTTPS site URL), and `EMAIL_FROM` (a sender on the verified domain). `RESEND_API_KEY` stays a Worker secret; never put secrets in `vars`. Then deploy again:
```
npm run cf:deploy
```

## 7. Create the admin account (this also sets up 2FA)
Use the same two secret values in your shell:
```
export AUTH_SECRET='...the first value...' AUTH_PEPPER='...the second value...'
npm run admin:create -- --email you@example.org
```
It prints once: a generated password, an authenticator setup key (plus an `otpauth://` link) and 8 recovery codes. Add the setup key to an authenticator app, store the recovery codes offline, then load the account and delete the file:
```
npx wrangler d1 execute spectracc --remote --file=seed/admin.sql
rm seed/admin.sql
```
Forgot password: use `/admin/forgot-password`. The reset email link expires after 15 minutes and the reset requires the current 6-digit authenticator code. A successful reset revokes all existing sessions. If the authenticator is also unavailable, run this admin recovery step again for the same email. It replaces the password, the 2FA secret and the recovery codes, and signs everyone out.

## 8. Apply password recovery migration

After deploying the code, apply the new D1 migration:
```
npx wrangler d1 migrations apply spectracc --remote
```
Then test `/admin/forgot-password`: confirm the email arrives, the link expires after 15 minutes, an incorrect authenticator code is rejected, and a valid reset signs out existing sessions.

## 9. Test it in a browser (do not skip)
On the workers.dev address:
1. `/admin/login`: the Turnstile box appears; sign in with email, password and the 6-digit code.
2. **CPU check.** Sign in and out 3 or 4 times. In the dashboard (Workers -> spectracc -> Metrics / Logs) or with `npx wrangler tail`, look for "Exceeded CPU Limit" / error 1102. If it shows up, see docs/AUTH.md (Cloudflare Access in front of /admin, or Workers Paid). Do not lower the hash strength.
3. Admin -> Settings: contact, social links, region, site title/description.
4. Add one real item of each kind (a team member, a project, a case study, a publication, a course). Paste public image/PDF links, publish, open it on the public site, unpublish, confirm the public page is gone.
5. Click through the public site on a computer and on a phone and compare with the old site: menu and submenus, loading screen, light/dark switch, Team network and filters, Case Study slider, figures, Course search and filters, copy buttons on Contact. **This has never been checked in a browser.** Send what looks different.
6. `/robots.txt` and `/sitemap.xml` load.

## 10. Move your real domain (only after step 8 looks right)
1. Dashboard -> Workers & Pages -> spectracc -> Settings -> Domains & Routes -> add your domain.
2. Turnstile widget -> add the new hostname. Change `SITE_URL` in `wrangler.jsonc` to the new address and redeploy.
3. The old site used Cloudflare Pages (`wrangler.toml`). Remove its domain binding only after the new site is serving the domain. Old links like `/#projects` and `/#course-detail/<id>` are forwarded automatically.

## Limits to remember (free plan)
100,000 Worker requests a day (static files are free and unlimited); 10 ms CPU per request; 3 MB compressed Worker (now about 1.2 MB); D1 5 million row reads and 100,000 row writes a day (past that, queries fail rather than bill).

## Rolling back
Dashboard -> Workers -> spectracc -> Deployments: roll back to the previous version. For the database see D1 Time Travel in the Cloudflare docs and check the retention for your plan.
