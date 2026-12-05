# Test log

## Step 3: shell, Projects, Case Studies (local Worker, wrangler dev, D1 local, temporary test rows)

| Check | Result |
|---|---|
| `tsc --noEmit` | pass |
| OpenNext build | pass; Worker 4,975 KiB raw / 1,050 KiB gzip (free plan limit: 3 MB compressed) |
| GET /projects lists the published test project | pass |
| Draft project does not appear in list HTML or in the page data payload | pass |
| GET /projects/<published slug> | 200, correct <h1>, <title>, partner shown |
| Text containing "<b>" is rendered as text, not HTML | pass |
| GET /projects/<draft slug> | 404 |
| GET /projects/<unknown slug> | 404 |
| GET /case-studies and /case-studies/<slug> | 200; Context, Approach steps, Outcome rendered |
| GET /media/<missing key> | 404 |
| Brand icon sprite present in HTML | pass |

Not yet tested: visual comparison against the old site in a browser (canvas figures, compare slider, dark theme, loader).
Test rows were inserted only into the local D1 and are not part of seed/seed.sql.

## Step 4: Publications and Courses (local Worker, temporary test rows)

| Check | Result |
|---|---|
| `tsc --noEmit`, OpenNext build | pass; Worker 1,050 KiB gzip |
| /publications while page_status = soon (seed default) | "Coming soon" view, no items |
| /publications after setting status = live | published item listed; draft title and draft summary absent from HTML |
| /publications/<slug> | 200; title, "Cite as" block, table, references rendered; `<title>` correct |
| /publications/<draft slug> | 404 |
| /courses | published free and paid courses listed; draft absent; counters shown as "12 visitors" / "7 buyers" |
| /courses/<free, no access_url> | "Enrollment information is not currently available" shown instead of a dead button |
| /courses/<paid, with access_url> | "Access / Purchase course" opens the external URL in a new tab with rel=noopener noreferrer |
| Counter note on course detail | "entered manually ... not measured automatically" present |
| /courses/<draft> and /courses/<unknown> | 404 with the original "Course not found" message (fixed: it was 200 before) |

Not yet tested: visual comparison against the old site in a browser.

## Step 5: Home, About + Team, Contact, Find Us, legacy hash redirects (local Worker, temporary test rows)

| Check | Result |
|---|---|
| `tsc --noEmit`, OpenNext build | pass; Worker about 1,072 KiB gzip (limit 3 MB) |
| GET /, /about, /contact | 200 |
| GET /team | 307 to /about#team-section (Team lives inside About, as on the old site; no duplicate content) |
| GET /find-us | 307 to /contact#find-us |
| Home: hero canvas + coordinate readout, five-stage pathway tabs, CTA links | present in HTML |
| About: published management member and published expert listed; draft expert (name and bio) absent | pass |
| About: discipline network rendered with all 8 disciplines; "Associated Experts" group shown | pass |
| Contact: email, "Write an email", "Copy address", region row, 5 social cards from D1 | pass |
| Contact: Address row hidden because the setting is empty (same as old site) | pass |
| Legacy hash mapper (Node, simulated location): #projects, #course-detail/<id>, #team, #find-us forwarded; #unknown, #toString, in-page anchors ignored | pass |
| Legacy-hash script present in the served home page | pass |

Not yet tested in a browser: profile modal open/close and focus handling, network node click filtering, hero animation, copy-to-clipboard, theme toggle. These are ported from the old code, but only server-rendered HTML was checked.

## Step 6: admin authentication

Unit tests (`node --experimental-strip-types --no-warnings tests/unit.test.ts`): 23 passed, 0 failed.
Covers RFC 6238 test vectors (SHA-1, T=59 and T=1111111109), base32 (RFC 4648), TOTP window/replay/garbage input, PBKDF2 hash format, wrong password, wrong pepper, the 100,000-iteration ceiling, random salts, AES-GCM round trip, wrong key, tampered ciphertext, recovery-code format and normalisation.

Integration tests (`tests/integration.test.ts`, Worker on wrangler dev with local D1 and a mock Turnstile server): 48 passed, 0 failed, plus one manual check.
Covers: unauthenticated /admin redirect and /api/admin/me 401; noindex/no-store/security headers; admin pages without public chrome; foreign Origin, missing Origin and form content-type rejected (403); Turnstile missing/invalid = 400 and the Worker sends secret + token + client IP to siteverify; wrong password and unknown email give identical 401; account limit (5) and IP limit (10) return 429 before hashing; 7 successful logins are not rate limited; pending (password-only) session cannot reach /admin or /api/admin/me; cookie flags (HttpOnly, Secure, SameSite=Strict, Path=/, no Domain); 5 wrong 2FA codes lock the sign-in and even the right code is then refused; correct TOTP signs in; forged cookie refused; DB stores the SHA-256 of the token, not the token; TOTP replay refused and next step accepted; recovery code works once; expired session refused; logout kills the session; audit log has all key events and no password.
Manual: with the Turnstile verifier stopped, login returns 400 (fails closed).

Bug found by these tests and fixed: successful logins were counted toward the 5-per-account limit and could lock out the real admin. A correct password now clears the account counter; only wrong guesses count.

Not tested here (needs a deployed environment or a browser): real Cloudflare Turnstile siteverify, the Turnstile widget rendering in the login form, and the real CPU time of a password check on the Workers Free plan (workerd locally does not enforce the 10 ms limit).

## Step 7: CMS for Team, Disciplines and media upload

`tests/cms-team.test.ts`: 86 passed, 0 failed (Worker on wrangler dev, local D1 + legacy R2 storage, mock Turnstile). Regression: auth integration 48/48 and unit 23/23 still pass.

Covered:
- Access: all 12 admin endpoints return 401 without a session; admin pages redirect; foreign/missing Origin and non-JSON writes = 403.
- Disciplines: create, rename, duplicate name (case-insensitive) = 409, empty name = 400, unknown id = 404, list, delete removes the discipline from members (cascade).
- Validation (server side): empty/too-long name, bad group, bad publish state, javascript:/data:/ftp:/garbage links, bad email, non-text/too-long bio, too many list items, unknown and non-integer discipline ids (SQL-injection-shaped input), path-traversal photo key, photo key that was never uploaded, invalid JSON, array body, non-numeric and unknown ids.
- Publishing: new profile is a draft and absent from the public About page; publish makes it appear with both discipline chips and in the network; unpublish removes it; invalid state = 400.
- Security: a name containing a script tag is HTML-escaped on the public page.
- Reorder: new order is visible on the public page; stale/incomplete list and ids from another group = 400.
- Media: PNG and WebP upload (random key under img/team/), HTML disguised as PNG = 400 (signature check), text/html and SVG = 415, missing type = 415, bad scope = 400, over 1.5 MB = 413, empty = 400, foreign Origin = 403; served with the right content-type, nosniff, sandbox CSP and immutable cache; bytes identical; unknown paths = 404; row recorded in D1; photo shows on the public page after it is attached.
- Delete (and delete again = 404); deleted profiles gone from the public page; admin pages render; audit log has all content actions.

Not tested (needs a browser): the form interactions themselves (typing, add/remove list items, arrow buttons, confirm dialogs, in-browser image shrinking to WebP). Their server side is covered above; the pages render without error.

## Step 8: CMS for Courses

`tests/cms-courses.test.ts`: 51 passed, 0 failed. Regression: `tests/cms-team.test.ts` 86/86 still passes.
(One failure in the first run was a mistake in the test, not the app: a second published course deliberately had the same title, so the title legitimately stayed in the catalog; the assertion now checks for the unpublished course's link.)

Covered:
- 401 on all 6 course endpoints without a session; foreign Origin = 403.
- Validation: missing title/category, invalid access type, `javascript:` and schemeless access links, negative / fractional / text / huge counters, over-long summary, too many outcomes, invalid slug, image that was never uploaded; the text "12" is accepted as 12.
- Draft course is absent from the catalog and its page is 404; publishing shows it with the Free badge.
- Detail page: paragraphs, outcomes and audience; with no access link it shows "Enrollment information is not currently available" and no dead button; the counter is labelled "entered manually"; free = Visitors, paid = Buyers.
- External link is rendered exactly (query string escaped), opens in a new tab with rel="noopener noreferrer"; paid course shows the price, "Access / Purchase course" and the manual buyer count; catalog shows the Paid badge and "7 buyers".
- Markup in title/summary is escaped on the detail page and the catalog.
- Slugs: generated from the title, unique suffix (-2), explicit duplicate = 409, rename works (new address 200, old address 404).
- Reorder persists (stale list = 400); an uploaded image appears on the detail page; unpublish = 404 publicly; delete (and delete again = 404); the catalog shows its empty state when nothing is published; admin pages render; audit log has all course actions.

## Step 9: block editor and CMS for Projects

`tests/cms-projects.test.ts`: 77 passed, 0 failed. Regression: courses 51/51 and team 86/86 still pass.

Bugs found by these tests and fixed:
1. An image block (and the cover image) accepted an uploaded PDF, because the media check only asked "was it uploaded?". It now checks the kind too: image blocks need an uploaded image, downloads need an uploaded PDF.
2. (test side) React puts `<!-- -->` between adjacent text nodes in server HTML, which split a sentence the test searched for; the helper now ignores those markers.

Also changed: items marked "Coming soon" no longer have a reachable detail page (404), matching the old site where they never opened. This applies to projects, case studies and publications.

Covered:
- 401 on all 6 endpoints, foreign Origin 403.
- Fields: title/pillar required; figure type `compare` rejected for projects; unknown type; seed 0, 100, 1.5; `javascript:` links; link without address; `javascript:` file link; file key with a bad pattern, never uploaded, or pointing at an image; file without label; bad display status; non-boolean sample flag; invalid slug; cover image never uploaded or a PDF.
- Blocks: unknown type, heading level 4, empty/non-text paragraph, empty list, list items not a list, image never uploaded, PDF as image, 13-image gallery, empty gallery, table row not a list, empty table, empty references, 101 blocks, content over 200 KB, block not an object, blocks not a list.
- A full project with every block type, three downloads (uploaded PDF, external link, none) and an external link: draft = 404 and not listed; stored JSON round-trips.
- Published page: headings 2/3, ordered list, quote with source, image with alt and caption, gallery, table, references; paragraph text with HTML is escaped; PDF link served from /media with the download attribute; external download opens in a new tab with rel noopener; a download with no file is a disabled "Coming soon"; external link is escaped.
- PDF served as application/pdf with identical bytes.
- Figure: shown when visible and no image; a real cover image replaces it; switched off draws nothing.
- Sample entries show "Sample entry"; "Coming soon" items are listed with the badge, not clickable, no detail page.
- Unique slug (-2), duplicate explicit slug 409, XSS in a title escaped in the list, reorder persists (stale list 400), unpublish = 404, delete (again = 404), empty state, admin pages render, audit log has all project actions.

Not tested (needs a browser): the block editor interactions (adding/moving/deleting blocks, table editing, gallery, PDF/image pickers) and the live figure preview.

## Step 10: CMS for Case Studies

`tests/cms-cases.test.ts`: 55 passed, 0 failed (first full run). Regression: projects 77/77 still passes.

Change to the public site: the old Case Studies list uses the "story" layout (context, steps and outcome shown inline, cards not clickable). To make the new dedicated pages reachable, each story card now has an "Open case study" link. Nothing else about the layout changed.

Covered:
- 401 on all 6 endpoints, foreign Origin 403.
- The three-part structure is mandatory: missing title, pillar, context, outcome; no approach steps; only blank steps; 21 steps; a step over 500 characters; approach not a list; context over 3,000 characters; period too long.
- Compare slider settings: three labels, label too long, one label, unknown figure type, seed out of range. Stored figure keeps kind, seed and both period labels; steps keep their order.
- Shared rules: `javascript:` link, an image used as a download, a PDF used as an image block, image never uploaded, bad display status, invalid slug.
- Draft is private (detail 404, not in the list).
- Story list shows context, all steps and outcome inline and links to each case page; detail page shows Context, Approach (steps in order) and Outcome in that order, then extra blocks (HTML escaped), the comparison figure, the PDF and an escaped external link.
- A real image replaces the generated figure; switching the figure off draws nothing.
- Sample entries are labelled; "Coming soon" cases show the badge with no link and no detail page.
- Unique slug (-2), duplicate explicit slug 409, XSS in title/context escaped, reorder persists (stale list 400), unpublish = 404, delete (again 404), empty state, admin pages render, audit log has all case actions.

Not tested (needs a browser): the comparison slider interaction itself (dragging, keyboard) and the live preview; the saved period labels are verified in the database, not on screen.

## Step 11: CMS for Publications, and a metadata leak fixed

`tests/cms-publications.test.ts`: 59 passed, 0 failed. New `tests/page-status.test.ts`: 21 passed, 0 failed.
Full regression after the change: unit 23/23, auth 48/48, team 86/86, courses 51/51, projects 77/77, case studies 55/55.

Security bug found by the publications test and fixed:
- When a page's status was "soon" or "hidden", the item pages hid their body but `generateMetadata` still wrote the item's title, description and image into `<head>` (visible in the page source and to search engines). All four detail routes (projects, case studies, publications, courses) now return generic, noindex metadata unless the page is live. `tests/page-status.test.ts` checks this for all four modules, at the list and at a detail URL, for "soon" (shows "Coming soon", 200) and "hidden" (307), searching the whole HTML including `<head>`.

Publications covered:
- 401 on all 6 endpoints, foreign Origin 403.
- Validation: missing title/type; over-long citation/authors; nine bad dates (2026-02-30, month 13, month 00, two-digit year, unpadded month, text, 1899, trailing junk, slashes); accepted: 2026, 2026-02, a real leap day (2024-02-29); date is optional; featured not a boolean; figure type compare rejected; `javascript:` link; image used as a download; PDF used as an image block; cover image never uploaded; invalid slug.
- Draft is private. Published page: title, type, formatted date ("Mar 2026"), authors; blocks with escaped text; "Cite as" box; PDF download, disabled download, escaped external link; cover image. With no blocks the summary is shown; with no citation there is no "Cite as" box.
- List: filter buttons for each type and "All", search box, sorted by date newest first, page size 8 ("Showing 8 of 10 publications", oldest hidden, "Show more").
- Sample label; "Coming soon" publication has no link and no detail page; page status soon/hidden behaviour (see above); unique slug, duplicate slug 409, XSS in title escaped; unpublish 404; delete; empty state; admin pages; audit log.

Not tested (needs a browser): clicking "Show more", the type filter buttons and search (client-side behaviour; the first server-rendered state is verified).

## Step 12: CMS Settings

`tests/cms-settings.test.ts`: 76 passed, 0 failed. Full regression afterwards: unit 23, auth 48, team 86, courses 51, projects 77, case studies 55, publications 59, page status 21, all passed.

Test-harness note: the first settings run stopped with "fetch failed / other side closed". The Worker was healthy (every request it received returned 200/201); the test's HTTP client reused a keep-alive connection that the dev server had closed while the suite spent ~20 s restoring the database through many `wrangler` calls. A request on a closed socket never reaches the server, so the helper now retries once. The aborted run had left the local social links empty, so the config tables were re-seeded from `seed/seed.sql` before the re-run.

Changes to the app in this step: the home page title/description and the default metadata come from Settings (with defaults), the footer region comes from Settings, `getSite()` is cached per request.

Covered:
- 401 on all 5 endpoints, foreign Origin 403, the admin Settings page renders.
- Contact and site: invalid email, phone with letters, `javascript:` website, over-long address/region/title/description are rejected. Saved values appear on Contact (email, phone, address, website, region, mailto link), in the footer region, and as the home `<title>` and meta description. Markup in address and description is escaped in the body and in `<head>`. Empty email = "being set up"; empty address hides the row; empty title/description fall back to defaults; other pages keep their own titles.
- Social links: unknown platform, missing label, `javascript:` address, long handle, 21 links, not a list, and one bad item among good ones are rejected; a rejected save changes nothing (atomic). Saved links show on Find us (only those with an address, in order), the featured one is highlighted, external links carry rel noopener, the footer icons follow, a link without an address stays in the database; an empty list removes the Find us section and footer icons.
- Page visibility: the Interactive Map, unknown pages, bad statuses, empty and non-object bodies are rejected, and one bad entry rejects the whole change. Hidden = removed from header and footer and the page redirects home; soon = "Soon" badge in the menu and a "Coming soon" page; back to live restores both.
- List display: unknown module, technical options that are deliberately not exposed (image ratio), unknown keys, invalid layout, columns 0/5, page size 51, invalid sort, over-long note, empty change, wrong types, team columns 7 are rejected. Saving merges, so options not shown in the admin (image ratio, which fields show) are preserved. Effects verified on the public pages: projects in 2 columns with the note above the list; case studies switch from story to grid; filters and search can be switched off; team filter buttons off with the network still on and 3 per row; team network off.
- Audit log has all settings actions; the original settings were restored through the API and verified.

Not tested (needs a browser): the settings forms themselves (typing, the social-link list editor, saving feedback).

## Step 13: SEO, media domain, final regression and audit

Historical R2-media test results are not applicable to the URL-media version; the old upload endpoint and `/media` route were removed. Current URL normalization unit test: 10 passed, 0 failed.
- robots.txt keeps /admin and /api/ out and announces the sitemap. The sitemap lists only what a visitor can open: live pages, published items, never drafts or "Coming soon" items, nothing from a soon/hidden section, no redirects, admin or API paths; unpublishing removes an entry at once; entries carry a last-modified date. An unknown address gives a real 404 with a site-styled page and a link home.
- URL-media version: Admin image fields accept Google Drive share links or direct public image URLs; PDF/document fields accept public links. Drive image share links are converted to thumbnail URLs. R2 upload endpoints and the `/media` proxy route are removed.

Static checks: the only three uses of dangerouslySetInnerHTML are constant code strings (theme script, legacy-hash script, SVG icon sprite), none with user data; no innerHTML/eval/document.write anywhere; an empty database accepts migrations 0001 and 0002 and the seed with no foreign-key errors and 0 published rows; the project tree contains no secrets (`.dev.vars` and `seed/admin.sql` are excluded from the package).

Final regression on the final build (Worker 1,234 KiB gzip): unit 23 + 14, auth 48, team 86, courses 51, projects 77, case studies 55, publications 59, page status 21, settings 76, seo 14, media base 6 = 530 checks, 0 failed.
Harness note: twice the local servers were stopped by the sandbox between commands (the Worker log ends cleanly, no error); they were restarted and the affected suites re-run, all passing.

Source of the cost claims in docs/DEPLOY.md (checked against Cloudflare's documentation): requests to static assets are free and unlimited; requests that run the Worker count toward the free 100,000/day, and past it Cloudflare returns error 1027; CPU time does not include time spent waiting on network or database calls.
