# Public site behaviour parity + admin scrolling: what was wrong and what changed

Reference: the original static site, https://github.com/spectracc24/spectracc (same content in both, compared in Chromium).
Everything below was **measured**, before and after.

## 1. Findings (before)

| # | Problem | Evidence |
|---|---|---|
| 1 | **Admin pages could not be scrolled at all** | `<html>` carried `class="booting"` (CSS: `overflow:hidden`) on every page. Only the public loading screen removed it, and the admin has no loading screen. A 1,639 px form in a 680 px window: mouse wheel left `scrollY` at 0, the Publish button sat at y=1523. |
| 2 | Images stuck as empty grey boxes | An image that finished loading before React attached `onLoad` never fired it again, so the placeholder stayed forever (project cover, team photos). Reproduced 4 of 4 loads. |
| 3 | A flash of "Loading page..." on page changes and a blank screen of 430-520 ms | `app/(site)/loading.tsx` plus a 0.55 s `site-enter` animation on every `<main>`. The original page is never blank (<= 17 ms). |
| 4 | Dizzy scrolling | `html{scroll-behavior:smooth}` (as in the original CSS) made Next animate the jump to the top across the whole old page, and for "Our Team"/"Find us" it did that and then glided again: up to 3,962 px of scrolling for one click. |
| 5 | Page reload (and the loading screen again) when clicking the logo | The logo was a plain `<a href="/">`. |
| 6 | The motion system of the original was missing | `route-enter`, scroll reveal (`motion-item`), `tap-feedback` and the thin top progress bar exist in the original `script.js`; only their CSS had been copied. |
| 7 | Hover differs | Added global rules lifted every `.btn` by 2 px (original: 1 px) and every `.card` (original: none). |
| 8 | Course detail lacked the "Course Library" header the original shows above it (300 px) | Page heights 2048 vs 1748. |
| 9 | Small: tab titles said "Spectra CC" (original: "Spectra Citra Cendekia"); two `viewport` meta tags | |

## 2. What changed (files)

Changed: `app/layout.tsx`, `app/(site)/layout.tsx`, `app/(site)/courses/page.tsx`, `app/(site)/courses/[slug]/page.tsx`, `app/(site)/courses/[slug]/not-found.tsx`,
`app/globals.css`, `components/Boot.tsx`, `components/Logo.tsx`, `components/SiteHeader.tsx`, `components/SmartImg.tsx`,
`components/admin/{ProjectForm,CaseForm,PublicationForm,CourseForm,MemberForm}.tsx`, `components/admin/api.ts`, `cloudflare-env.d.ts`.
New: `components/SiteBehavior.tsx`, `components/CourseHead.tsx`, `tests/e2e/*`.
Removed: `app/(site)/loading.tsx`.

- **#1** `<html>` no longer has the lock class; the public layout adds it with an inline script only while the loading screen is up, so the admin is never locked.
  Admin shell: `.adm-body` used `overflow-x:auto` (which also stops `position:sticky` from working); it is now `overflow-x:clip`, sizes use `dvh`, the sidebar scrolls on short screens, and
  after a failed save the form scrolls to the first field with an error (`revealFirstError`).
- **#2** `SmartImg` also checks `img.complete` after mount.
- **#3** `loading.tsx` and the `site-enter` / hover / `.site-loading` CSS added by the update are removed. The old page stays on screen until the new one is ready, then fades in (`route-enter`, 0.48 s, the original CSS).
- **#4/#6** `components/SiteBehavior.tsx` ports the original behaviour: top progress bar, `route-enter`, scroll reveal (same selector list and stagger), `tap-feedback`, and scrolling rules:
  every page change jumps to the top at once (`<html data-scroll-behavior="smooth">` + `behavior:'instant'`); only "Our Team" and "Find us" glide to their section afterwards, as in the original;
  back/forward keep the browser's restored position; reduced-motion users get no animation and nothing hidden-until-scrolled. `Boot.tsx` now follows the original timing (min 700 ms from navigation start, waits for fonts and load, original stage texts).
- **#5/#6** `Logo` is a `Link`. The header links go straight to `/about#team-section` and `/contact#find-us` (no server redirect hop) and the active menu item follows the section.
- **#7** the extra hover rules are removed; the original CSS rules apply again.
- **#8/#9** `CourseHead` is shared by the list, the detail and the not-found page; title template is `%s | Spectra Citra Cendekia`; one `viewport` export.
- `cloudflare-env.d.ts`: `RESEND_API_KEY` and `EMAIL_FROM` were declared outside `interface CloudflareEnv` (the cause of the TS2339 errors that stopped the Cloudflare build). **If you already fixed this yourself, keep your version.**
- Not touched on purpose: password recovery / email (you fixed it), the Interactive Map, the CMS API, the database.

## 3. Results (after)

Same pages, same content, static vs next:
- Desktop page heights (1440 px wide) are identical on 9 of 10 pages (home, about, team, projects, publications, courses, course detail, contact, find-us); Case Studies is +54 px (the "Open case study" link on each card, needed because the cards of that layout are not clickable). On a phone, Case Studies is +79 px and Course detail +44 px (the counter note wraps onto more lines).
- 20 interactive states pixel-compared (dark mode on 4 pages, dropdown, profile modal, network filter, project filter and search, course filter, stage tabs, mobile menu, 7 mobile pages):
  10 are identical (0.00%: profile modal, network filter, filters, search, mobile menu, mobile home/projects/contact/dark home...); 8 differ by 0.01-0.56%, which is animation timing (the same state alternates between 1.4% and 0.0% from run to run)
  or 1 px in the position of the course image placeholder; 2 differ because of the two intentional additions below (mobile Case Studies +79 px, mobile Course detail +44 px).
- Hover: 0 of 25 elements differ.
- Navigation, original vs now: blank time 0-17 ms vs 15-75 ms; fade-in 349-565 ms vs 341-490 ms; progress bar on every page change; scroll only for the two shortcuts; no page reloads (1 document load across 9 navigations, logo included).
- Images stuck: 4 of 4 loads before, 0 of 12 after (also with the CPU slowed 4x and 8x).
- Admin: 7 pages x 4 screen sizes (1366x680, 1280x600, 1024x700, 390x844): all scroll, Save/Publish always reachable, bar stays in view while scrolling, error field scrolled into view.
- Edge cases: direct visit to `/about#team-section` and `/contact#find-us` end exactly on the section with no back-and-forth; Back restores the scroll position; reduced motion; JavaScript off; no console errors during navigation.

## 4. Known differences from the original (kept on purpose)
- "Open case study" link on Case Studies cards; the counter note on Course detail.
- A page change always jumps to the top instantly. The original animated that jump (smooth scroll), which is what made long pages dizzy.
- In the original, "Our Team" only glides to the team section when the About page was already loaded; on the first visit a race left it at the top. Here it always glides.
- "Food Security" is capitalised differently in the original data than in the discipline list; that comes from the content, not from the code.
