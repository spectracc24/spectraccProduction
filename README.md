# Spectra CC website (Next.js on Cloudflare Workers and D1) - New version

Rebuild of the static vanilla-JS site as a full-stack app with an admin panel. The design is the original design (same CSS, same markup, same interactions); what changed is how content is stored, edited and delivered.

- Public site: Home, About (with Our Team), Case Studies, Projects, Publications, Courses (visitors can rate 1-5 stars and comment after verifying their email with a 6-digit code), Contact, Find us. Case studies, projects, publications and courses have their own pages.
- Admin (`/admin`): password + authenticator code (2FA) + Turnstile. Manages team, disciplines, case studies, projects, publications, courses, and site settings. Draft/published, ordering, images and PDFs by public URL (Google Drive or direct links), content blocks.
- English only, as before. The Interactive Map is not part of this project (owner decision).

Folders: `app/` pages and API routes, `components/`, `lib/` (data, auth, validation), `migrations/` D1 schema, `seed/` starting data and the migration report, `scripts/` (data import, admin creation), `tests/`, `docs/`.

Start here: `docs/DEPLOY.md` (put it online), `docs/AUTH.md` (how sign-in works), `docs/REVIEWS.md` (course ratings and comments, visitor sign-in by emailed code), `docs/ACCEPTANCE-AUDIT.md` (what is proven and what is not), `docs/test-log.md`, `seed/migration-report.md`.

Media: the admin accepts public Google Drive share URLs or direct image/file URLs. No R2 or upload endpoint is used. Drive files must be shared with anyone who has the link.

Local development: copy `.dev.vars.example` to `.dev.vars`, `npm install`, apply migrations and seed to the local database (`npx wrangler d1 migrations apply spectracc --local`, then `wrangler d1 execute spectracc --local --file=seed/seed.sql`), `npm run cf:preview`.
Tests: `npm run test:unit`; the integration suites in `tests/` need the Worker running plus `tests/mock-turnstile.mjs` (see the header of each file).
