# Acceptance audit: the 38 criteria

How to read the status column:

- **PROVEN**: checked by an automated test that ran against the built Worker (details in `docs/test-log.md`).
- **PROVEN (server side)**: the server-rendered HTML or the API is tested; the behaviour in a browser is not.
- **BROWSER**: built and ported from the old code, but nobody has looked at it in a browser. Not proven.
- **DEPLOY**: can only be confirmed on Cloudflare itself.
- **OWNER**: not done, by the owner's instruction (real content is to be re-entered by the owner; Section J, the Interactive Map, is ignored).

| # | Criterion | Status | Evidence / what is missing |
|---|---|---|---|
| 1 | Existing public pages still exist | PROVEN | Home, About, Case Studies, Projects, Publications, Courses, Contact return 200. `/team` and `/find-us` redirect into About and Contact (as the old `#team` and `#find-us` did). The Interactive Map page does not exist (OWNER, Section J). |
| 2 | Existing visual identity is preserved | BROWSER | `style.css` is copied unchanged and the old markup was converted mechanically, so it should match. It has not been compared side by side in a browser. A few small additions exist (detail pages, admin); they use the existing colours and fonts. |
| 3 | Existing navigation works | PROVEN (server side) | Menu shows/hides/badges pages from settings (tested). Old `#hash` links are forwarded (tested in Node with a simulated location). Real clicking, the mobile menu and the submenus are BROWSER. |
| 4 | Team Management is migrated | OWNER | Not migrated: the owner said existing real content will be re-entered. The structure, editor and public section exist and are tested with test data. |
| 5 | Experts are migrated | OWNER | Same. The 5 placeholder experts are in the database as drafts; the one real expert was skipped. |
| 6 | Expert disciplines are preserved | PROVEN | All 8 disciplines migrated with their descriptions (2 had none in the old data). Editable in the admin. |
| 7 | Team discipline filters work | PROVEN (server side) | Filter buttons render; clicking is BROWSER. |
| 8 | Team network visualization works | PROVEN (server side) | The diagram renders with every discipline; click/keyboard behaviour is BROWSER. |
| 9 | Projects are migrated | OWNER | The real project was skipped; the 5 sample projects are drafts. |
| 10 | Case Studies are migrated | OWNER | Real case skipped; 2 samples are drafts. |
| 11 | Publications are migrated | OWNER | The old site had no real publications; 6 samples are drafts and the page starts as "Coming soon". |
| 12 | Courses are migrated | OWNER | Both real courses skipped. |
| 13 | Course detail structure is preserved | PROVEN (server side) | Sections, information panel, outcomes, audience, provider, button, external-platform notice are rendered and tested. Pixel match is BROWSER. |
| 14 | Course free/paid functionality | PROVEN | Free/paid badge, price, Visitors vs Buyers, button text, catalog filter inputs. (Filter dropdown behaviour: BROWSER.) |
| 15 | Course external links work | PROVEN | Rendered exactly, new tab, `rel="noopener noreferrer"`; only http(s) accepted. A course without a link shows "not currently available". |
| 16 | Counters clearly labelled as manual | PROVEN | Detail page says the figure is entered manually; the admin form says the same. |
| 17 | Showcase has dedicated detail pages | PROVEN | `/projects/<slug>` and `/case-studies/<slug>` with their own title/description metadata; the Case Studies list links to them. |
| 18 | Publications have dedicated detail pages | PROVEN | `/publications/<slug>`, with "Cite as", authors, date, downloads. |
| 19 | Rich-text / block editor works | PROVEN (server side) | Eight block types validated and rendered (text always escaped). The editor screen itself (adding, moving, deleting blocks, table editing, pickers) is BROWSER. It is a block editor, not free-form rich text: no bold/italic inside a paragraph. |
| 20 | Existing images are migrated | OWNER | Not migrated (they belong to the skipped real content). URL-based media fields are implemented; add public image URLs in Admin. |
| 21 | Existing files / download links preserved | OWNER | The old site had no real files (the folder was empty). PDF upload, download links and disabled "Coming soon" downloads are tested. |
| 22 | Generated visualization components preserved | BROWSER | Land cover, carbon and grid figures are ported to a React component; the container and the on/off rule are tested. Drawing happens in the browser. |
| 23 | Case Study comparison slider preserved | BROWSER | Ported; settings (labels, seed) are saved and validated. Dragging the slider is untested. |
| 24 | Interactive Map code and assets preserved | OWNER | Section J ignored. Nothing was deleted from the original repository; the map is simply not part of the new project. |
| 25 | Map stays hidden unless changed | OWNER | There is no map page in the new site, and the admin cannot switch one on. |
| 26 | Illustrative map data not shown as real | OWNER | No map data is included. |
| 27 | Site settings are migrated | PROVEN | Contact, region, page statuses and list display settings are in the seed (checked on an empty database). The old "site version" number is not carried over. |
| 28 | Social links are migrated | PROVEN | 5 links in the seed; editable in the admin. |
| 29 | Contact information is migrated | PROVEN | The email migrated; address, phone and website were empty in the old data and stay empty. |
| 30 | Draft content is not publicly accessible | PROVEN | For every module: absent from lists, detail URL = 404, absent from the sitemap and from page data, and no metadata leak when a page is soon/hidden (a leak was found and fixed). One caveat: uploaded files have random unguessable addresses but are not secret; a draft's image can be opened by someone who already knows its address. |
| 31 | Publishing works | PROVEN | Every module. |
| 32 | Unpublishing works | PROVEN | Every module. |
| 33 | Admin authentication works | PROVEN (against a mock Turnstile) | 48 tests: password check, pending session, cookies, expiry, logout, forged cookie, rate limits. The real sign-in on Cloudflare is DEPLOY. |
| 34 | 2FA works | PROVEN (unit + integration) | RFC 6238 test vectors, drift window, replay blocked, lockout after 5 tries, recovery codes work once. A real authenticator app is DEPLOY. |
| 35 | Turnstile validated server-side | PROVEN (mock) / DEPLOY | The Worker sends the secret, the token and the client IP to the verifier and fails closed when it is unreachable. Cloudflare's real siteverify and the widget on the login form are DEPLOY. |
| 36 | Admin APIs are protected | PROVEN | Every admin endpoint returns 401 without a session; every write rejects a foreign or missing Origin and non-JSON bodies (403). Admin pages redirect to login. |
| 37 | Production build succeeds | PROVEN (build) / DEPLOY | Next.js 16 + OpenNext build passes; `wrangler deploy --dry-run` reports 1,234 KiB gzip against the 3 MB limit. An actual deployment has not been done. |
| 38 | Tests executed and documented | PROVEN | 530 checks, all passing, in `docs/test-log.md`. |

## Totals (each of the 38 counted once)
- **15 fully proven by tests:** 1, 6, 14, 15, 16, 17, 18, 27, 28, 29, 30, 31, 32, 36, 38.
- **5 proven on the server, browser half still open:** 3, 7, 8, 13, 19.
- **4 proven against test doubles or a dry run, final step needs Cloudflare:** 33, 34, 35, 37.
- **3 built but not seen in a browser at all:** 2, 22, 23.
- **11 not done by the owner's instruction:** 4, 5, 9, 10, 11, 12, 20, 21, 24, 25, 26.

So 15 of 38 are complete and proven; 12 more are built and either partly proven (9) or not yet seen at all (3), and need a browser or a deployment to finish; 11 are deliberately not done.

## Things I want you to know that are not criteria
1. **The CPU limit may bite the login** (docs/AUTH.md). Check it right after deploying.
2. **The 100,000 Worker requests per day** limit applies to dynamic requests. Images and PDFs are linked from Google Drive or other public hosts and are not routed through the Worker. Static files are served through Workers static assets.
3. **No browser testing was possible here.** That is the largest remaining risk, and it concerns exactly the parts you care most about visually (Case Study slider, Team network, figures, the loading screen, the mobile menu). Open the preview and click through before launch.
4. **Not built:** Indonesian localization (optional in the brief; the site is English only, as before); password change or 2FA reset screens in the admin (the script does it); cleaning up unused uploaded files; a Content-Security-Policy header; accessibility and performance audits (Lighthouse/axe were not run); the Home and About page text is still static in the code, not editable in the admin.
5. **Home and About copy** came straight from the old site. Re-check it before launch.
