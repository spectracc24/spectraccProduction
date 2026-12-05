# Browser tests (Playwright, Python)

These are the scripts used to compare the Next.js site with the original static site (github.com/spectracc24/spectracc) in a real
browser, and to check the admin. They are **tooling, not a CI suite**: they expect this local setup and have `/tmp` paths in them.

Needs: `pip install playwright pillow` and `playwright install chromium`.

Setup they assume
- the original static site served at http://localhost:8000 (`python3 -m http.server 8000` inside a clone of the static repo);
- this app built and running at http://localhost:8810 (`npm run cf:preview` style: `opennextjs-cloudflare build` then `wrangler dev --local --port 8810`)
  with a local D1 that contains the same content as the static site (seed with `KEEP_REAL=1 node scripts/build-seed.mjs <path-to-static-repo>`, publish
  everything, and point image columns at reachable URLs);
- for the admin scripts: `tests/mock-turnstile.mjs` running on :8899, `.dev.vars` with `TURNSTILE_VERIFY_URL=http://127.0.0.1:8899/siteverify`,
  an admin created with `scripts/create-admin.ts --json /tmp/admin-secrets.json`. `uilogin.py` signs in through the real login form (the Turnstile
  script is replaced by a stub, because Cloudflare cannot be reached from a test machine).

What each script measures
| script | what it checks |
|---|---|
| `navigation_behavior.py` + `_report.py` | per frame, while clicking through the menu on both sites: blank time, fade time, progress bar, scroll distance |
| `hover_parity.py` | the hovered style (transform, shadow, colours) of 25 interactive elements, static vs next |
| `state_parity.py` | 20 states (dark mode, dropdown, profile modal, network filter, filters, tabs, mobile menu...) pixel-compared |
| `page_compare.py`, `page_text_diff.py`, `page_pixel_diff.py` | full-page screenshots, visible text and pixel difference of every page |
| `image_race.py` | images that finished loading before React attached its handler (regression for the grey-box bug) |
| `edge_cases.py`, `full_page_loads.py` | direct visit with #hash, back/forward, reduced motion, JavaScript off, console errors, page reloads |
| `admin_scroll.py`, `admin_form_scroll.py` | admin pages scroll on 4 screen sizes; Save/Publish bar stays reachable; first error field is scrolled into view |
