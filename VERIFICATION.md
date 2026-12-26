# Verification — The Moonlit Route

**Run date:** 2026-12-26 (Europe/London) · **Build:** rebuilt five-world experience in `D:\ENGINEERING PROJECTS\.GITHUB WEBSITE` · **Live:** <https://2ghyt.github.io/> (GitHub Pages, `main`)

> **Verdict: PASS** on every executed automated check. **44 Playwright tests** across desktop + mobile (desktop: 21 passed + 1 mobile-only skip; mobile: 22 passed; total **43 passed, 1 skipped, 0 failed**), plus **18/18 static contract checks**. This replaces the earlier build's unrun verification.

## Deployment — live on GitHub Pages

- **Pushed:** commit `33175d0` (“Rebuild portfolio as The Moonlit Route: five immersive worlds”) to `main` on <https://github.com/2GHYT/2GHYT.github.io> with history from the initial commit preserved (no force push). `git ls-remote origin main` returned the new SHA.
- **Pages rebuild:** the new title and `data-odyssey` marker appeared at <https://2ghyt.github.io/> within **31 s** of the push.
- **Live smoke test (Playwright, Edge headless, 1440×900):** title *The Moonlit Route — Jose Bapfinda Fleury*; overture Enter quietly → map ready; select India → *Cast to India* → URL `https://2ghyt.github.io/worlds/india.html`; h1 “Every street is a doorway.”; Jaipur tab sets `data-place=jaipur` + `data-scene-place=jaipur`; Ethiopia h1 “Thirteen months of light.”; About h1 “Begin where the route begins.” and exact bio present. **0 console errors, 0 page errors, 0 HTTP ≥400, 0 failed requests.**
- **Live HTTP 200 checks:** all 12 HTML pages, `world-data.js`, `map.js`, `soundscape.js`, `fonts.css`, preview image, test README, README, VERIFICATION.md and `.nojekyll` returned **200**.
- The raw Playwright JSON from the reporting run: **expected 43, skipped 1, unexpected 0, flaky 0**, start `2026-12-26T19:23:58Z`, duration `240.0 s`.

## Environment & commands

- Windows 11, Node **v26.13.0**, Playwright **1.66.1**, Chromium via installed **Microsoft Edge 159** (headless for automation), local server `_pipeline/serve.mjs` at `http://127.0.0.1:4173`, and `file://` URLs for the offline suite.
- Project: `desktop` = 1440×900 DPR 1; `mobile` = 390×844 DPR 1, `isMobile` + `hasTouch`.
- The harness is committed in [_pipeline/tests](_pipeline/tests/README.md); config in [_pipeline/playwright.config.mjs](_pipeline/playwright.config.mjs).

```bash
cd _pipeline
npm install
npm run test:static     # 18/18 PASS
npx playwright test     # 43 passed, 1 skipped, 0 failed (4.0 min)
```

Evidence files (local build workspace; test output is intentionally gitignored):
`_pipeline/test-results/results.json`, `playwright-report/`, `performance-desktop.json`, `performance-mobile.json`, `final-line-run.log`, and `_pipeline/screenshots/` (17 PNGs + manifest).

## Requirement → result

| # | Requirement / check | Desktop 1440×900 (HTTP) | Mobile 390×844 (HTTP) | `file://` (both projects) |
| --- | --- | --- | --- | --- |
| 1 | All 12 pages load; zero console/page errors | **PASS** | **PASS** | **PASS** — all 12, zero external requests |
| 2 | Overture → Enter with sound / Enter quietly; modal focus trap; background inert; audio opt-in | **PASS** | **PASS** | **PASS** (overture + sound; cast flow) |
| 3 | Moon scene + circular map paint real data; non-blank Canvas; 5 story pins + 171 passive borders | **PASS** | **PASS** | **PASS** |
| 4 | Map drag + inertia, wheel zoom, + / −, reset, keyboard pan, no accidental cast | **PASS** | **PASS** | — (shared engine; map ready verified) |
| 5 | Clicking a story country on the earth casts and navigates (India pin → India world) | **PASS** | **PASS** | — (shared engine verified through dock cast on disk) |
| 6 | Five-shore console: select → line re-aims → audio theme changes → cast → world | **PASS** | **PASS** | **PASS** — India cast |
| 7 | Keyboard 1–5 + C; shortcuts disabled while typing in search | **PASS** | **PASS** | — |
| 8 | Project filter counts (all 4 / mechatronics 3 / embedded 2 / systems 1 / software 2); local plates | **PASS** | **PASS** | — |
| 9 | Quick-jump: open, search, arrows, Enter, Esc with text closes, ranking (Unit 4004 project) | **PASS** | **PASS** | — |
| 10 | Five worlds: bespoke hero, place tabs (mouse + arrows), shared header/menu/pager/rail, sources, exact bio | **PASS** | **PASS** | **PASS** — all worlds load; Jaipur switch |
| 11 | Burundi: ingoma pads + 12-pulse pattern + stop; world menu; CV link; audio | **PASS** | **PASS** | — |
| 12 | India: Delhi ↔ Jaipur hero switch; 28-cell block print, ink swatches, rotate, clear, random | **PASS** | **PASS** | **PASS** — Jaipur + stamp |
| 13 | Dubai: three-cup gahwa pour, reset, Al Fahidi place, concept notebook link | **PASS** | **PASS** | — |
| 14 | London: drizzle/downpour/clearing changes hero rain + copy; Greenwich; capsule notebook/demo links; pager → Ethiopia | **PASS** | **PASS** | — |
| 15 | Ethiopia: abol/tona/baraka pour cycle; Lalibela; four culture cards; **no fabricated project** | **PASS** | **PASS** | **PASS** (load) |
| 16 | Audio: per-world theme at load; enable/mute round trip; hidden tab pauses and resumes; no autoplay | **PASS** — 6 themes | **PASS** | — |
| 17 | `prefers-reduced-motion`: class, toggle state, cast still navigates | **PASS** | **PASS** | — |
| 18 | About & CV: exact bio, 5-world route, CV lived line includes Ethiopia, `window.print()` CTA, copy/TODOs visible | **PASS** | **PASS** | **PASS** — print CTA from disk |
| 19 | All project chapters: load, back-to-map, 5-world mini-route, pager, no horizontal overflow; India tabs/copy; London schematic Good/Reset/Auto→5; starter chips | **PASS** | **PASS** | **PASS** — load all |
| 20 | Mobile: all five shore buttons fit, Earth fits viewport, no horizontal overflow on worlds/home/chapters | **PASS** | **PASS** | — |
| 21 | Accessibility: one h1, named buttons/links, alt text, labelled inputs, no duplicate ids across 9 pages; skip link; ARIA tabs; focus trap | **PASS** | **PASS** | — |
| 22 | Static contracts: classic scripts, no modules/CDN/runtime fetch, local refs/anchors/fonts, baked data counts, hooks, bio, sources | **PASS** — 18/18 | **PASS** — same | **PASS** — file test separately confirms no external requests |
| 23 | Performance sanity: DOM ≤2200, requests ≤35, decoded <1.5 MB, no idle map redraw, no long task >250 ms, audio sleeps hidden | **PASS** — see below | **PASS** — see below | — |

The only skipped test is the mobile-only layout assertion when the desktop project runs (by design). The test count is therefore 44 with 43 executed passes. `file://` coverage is intentionally focused on the critical offline contract: all pages load, no network requests, full overture→sound→cast→India flow, Jaipur + block print, and CV print; HTTP covers every interactive control in both viewports. A dash means “not separately asserted in that mode”, not a failure.

## Measured budget (home page, first load + 2.6 s idle)

| Metric | Desktop 1440×900 | Mobile 390×844 |
| --- | ---: | ---: |
| DOM nodes | 812 | 812 |
| Requests | 22 | 21 |
| Decoded bytes (no compression on local server) | 698 KB | 692 KB |
| Navigation duration | 426 ms | 374 ms |
| Map renders during initial state | 3 | 3 |
| Map renders during 1 s idle (must be 0) | **0** | **0** |
| Long tasks >50 ms during load (ms) | 54, 91 | 56, 77 |
| Long tasks >250 ms | **0** | **0** |
| Audio loop while tab hidden | **stopped** | **stopped** |
| Audio loop after return | **resumed** | **resumed** |

Caveats: local server = uncompressed; Edge headless on a desktop CPU; mobile is DevTools emulation (not a low-end physical phone). Numbers are sanity budgets, not a benchmark against all devices. The map runs one cheap starfield at ~30 fps (paused offscreen/hidden); the Canvas earth repaints only on input/camera motion. The 3 initial map renders cover initial fit, active-region highlight, and post-layout fit.

### On-disk asset sizes

| Group | Files | Total | Notes |
| --- | ---: | ---: | --- |
| HTML (12 pages) | 12 | 471.5 KB | inline SVG scenes + copy; India is 92.8 KB |
| CSS | 9 | 235.9 KB | base/regions support old notebooks; story/home/worlds drive new pages |
| Classic JS | 10 | 222.8 KB | map 51.2, odyssey 40.2, app 33.2, soundscape 27.1 … |
| Baked map data | 1 | 54.9 KB | minified; replaced earlier 233.7 KB pretty file |
| Fonts | 10 | 416.3 KB | only used subsets per page download; 4 accent fonts are 2–5 KB |
| Editorial plates + favicon | 9 | 49.9 KB | old notebook plates; favicon 0.5 KB |
| Original audio files | 0 | 0 KB | all Web Audio |
| Documentation preview JPGs | 14 | 726 KB | only loaded by Markdown/documentation, never by the site |

No remote images, fonts, scripts, audio or map data. Self-hosted fonts replaced the old Google Fonts links in the legacy chapter pages.

## Screenshots

17 final PNGs at 1440×900 / 390×844 live in `_pipeline/screenshots/` (gitignored), listed in `_pipeline/screenshots/manifest.json`. Optimized copies for repository docs are in [assets/images/preview](assets/images/preview):

| Preview | What it shows |
| --- | --- |
| [overture.jpg](assets/images/preview/overture.jpg) | Opening title card |
| [moon-home.jpg](assets/images/preview/moon-home.jpg) | Moon, fisher, circular earth, shore console |
| [world-burundi.jpg](assets/images/preview/world-burundi.jpg) · [world-dubai.jpg](assets/images/preview/world-dubai.jpg) · [world-london.jpg](assets/images/preview/world-london.jpg) | Three world heroes |
| [world-india-delhi.jpg](assets/images/preview/world-india-delhi.jpg) · [world-india-jaipur.jpg](assets/images/preview/world-india-jaipur.jpg) | India’s Delhi → Jaipur scene switch |
| [world-ethiopia.jpg](assets/images/preview/world-ethiopia.jpg) | Ethiopia hero |
| [play-block-print.jpg](assets/images/preview/play-block-print.jpg) · [play-buna.jpg](assets/images/preview/play-buna.jpg) | Two playable rituals |
| [project-index.jpg](assets/images/preview/project-index.jpg) | Filterable project ledger |
| [mobile-home.jpg](assets/images/preview/mobile-home.jpg) · [mobile-burundi.jpg](assets/images/preview/mobile-burundi.jpg) · [mobile-ethiopia.jpg](assets/images/preview/mobile-ethiopia.jpg) | Mobile layouts |

(A few more full-res frames — work/weather/India mobile — are in the local manifest and screenshot folder.)

## Bugs found & fixed

### Rebuild-phase fixes (pre-existing issues carried in from the previous attempt)

- **ES modules + runtime fetch of map JSON/CDN broke `file://`.** All pages now load classic deferred scripts; `window.WORLD_ATLAS_DATA` is a local script; zero runtime map fetch (proved by file:// test).
- **Map had only four countries and no global borders.** Added Ethiopia 50m outline + 171 passive 110m country borders; baked 55 KB minified; five story countries are highlighted and clickable.
- **External Google Fonts in legacy chapters** broke the “0 remote requests” promise. Replaced with self-hosted OFL fonts on every page; static check now enforces no remote font/CDN.
- **Old mobile overflow**: legacy chapter tables and grid expanded to 600 px; the mini-route never hid because of CSS order; the draft pill covered text. Fixed with `minmax(0,1fr)`, `min-width:0`, media-ordered hide, and hidden mobile pill. All 12 pages now measure `scrollWidth == clientWidth` at 390.
- **GLB viewer correctness** (from the earlier audit): WebGL1 32-bit index support, wireframe edge pairs, normals, eye/view direction, wire blending, path rebasing; viewer remains inert until a real model exists.
- **Earlier race/state bugs** fixed: header height feedback loop; bfcache dead links; pending-focus race; cancelled fly-to navigating after wheel/key/drag; wheel `deltaMode` normalisation; inertia on `pointercancel`/stale velocity; Home key default scroll; GLB lazy path; chapter mobile-nav class.
- **CV/route copy was four-world** (“01 / 04”, four-stop route, lived-in line). Now five worlds with Ethiopia; original four-stop plate is explicitly labelled as the original plate, not silently passed off as current.

### Found during this build (and fixed)

- **Fishing line sat under the earth and mis-scaled on mobile.** Stage stacking was lowered and line coordinates were switched to the line SVG’s own pixel space; hook, ripple and target pin now line up on desktop and mobile.
- **Burundi label covered the mobile line/pin area.** Added responsive map-label offsets; mobile now places it to the right, line stays visible.
- **India’s marigold garlands crossed the mobile eyebrow/script text.** Garlands are hidden below 760 px while the Delhi/Jaipur scenes and copy remain.
- **Ethiopia ridges had a hard vertical cliff at x=650.** Ridges now run continuously from the left edge.
- **World menu caused 20 px horizontal overflow on mobile even while closed.** Closed `details` content was still laid out in Chromium; forced `display:none` when closed + `overflow-x: clip`.
- **Palette swallowed Escape when the search field had text** (native `type=search` cleared input instead of closing). Explicit Escape handler now closes; search also ranks label matches above keyword matches, so “unit 4004” returns the project before the London world.
- **Two `h1`s on home** (overture title + hero). Overture title is now an `h2`; accessibility audit passes.
- **Mobile shore label “Ethiopia” truncated**; fit all five columns with tighter padding/type.
- **Audio loop kept scheduling in hidden tabs.** `visibilitychange` now stops scheduling/ambience and resumes cleanly; verified by the perf test.
- **Old pages mobile header/mini-route clash** and tables: fixed as above; India/Dubai/London/software/starter are now checked for overflow and 404s.
- **Test-only issues fixed** (not product bugs): wrong h1 expectations, strict selector collisions in pager, missing `await` on a locator count, simulate auto-run needing >9 s, and a reveal helper racing CSS smooth scrolling on mobile.
- **Research guardrails**: no invented personal visits; Bujumbura/Gitega/Addis/Lalibela are labelled cultural waypoints unless a lived-in/visited fact is established (New Delhi, Jaipur, Dubai, London). Lalibela is presented as living worship; sacred objects are not used as decoration. Ethiopia intentionally has no fabricated project.

## Honest limitations

- **Only Chromium (Edge 159) was automated**, at 1440×900 and 390×844. Firefox and Safari/iOS were not available in the harness. The site avoids experimental APIs beyond widely supported Canvas 2D/CSS variables/Web Audio/Web Animations, but “any device” cannot be guaranteed from two emulated Chromium viewports; real-device testing is still recommended.
- **Audio was verified by state**, not by ear: the headless browser has no speakers. The score is original synthesis, not a recording, and volumes/balance should be tuned on real headphones if needed.
- **External further-reading links are not loaded at runtime.** Some (Britannica, UNESCO WHC) return 403 to automated clients while working in browsers; sources are for human reading. Facts were cross-checked against established references, not every URL was live-verified (browser research tooling was unavailable in this environment).
- **No project is pinned to Ethiopia.** That is explicit on the page and in the index. No photographs, real GLB, CV PDF or email exist; placeholders stay visible.
- **Performance numbers are lab numbers** on a desktop CPU; mobile is emulation. The budget is designed to be light (no framework, no WebGL, no idle canvas redraw, local assets), not a guarantee for every low-end handset.
- The cast animation is a 1.0–1.6 s choreography; reduced-motion skips it and navigates quickly. If a browser blocks audio, sound controls still reflect intent and the page remains fully usable.
- **GitHub Pages deployment** is verified above; the site is live at <https://2ghyt.github.io/>. A later documentation-only commit may follow this report; it does not change the tested page code.

## Files that make this evidence

- [_pipeline/tests/README.md](_pipeline/tests/README.md) — how to run and what each spec covers.
- [_pipeline/tests/static-checks.mjs](_pipeline/tests/static-checks.mjs) — 18 contract checks.
- [_pipeline/tests/home.spec.mjs](_pipeline/tests/home.spec.mjs), [worlds.spec.mjs](_pipeline/tests/worlds.spec.mjs), [fieldnotes.spec.mjs](_pipeline/tests/fieldnotes.spec.mjs), [offline.spec.mjs](_pipeline/tests/offline.spec.mjs), [quality.spec.mjs](_pipeline/tests/quality.spec.mjs), [helpers.mjs](_pipeline/tests/helpers.mjs).
- [_pipeline/capture-screenshots.mjs](_pipeline/capture-screenshots.mjs) — curated screenshots.
- [README.md](README.md) · [ASSETS.md](ASSETS.md) · [assets/data/SOURCES.md](assets/data/SOURCES.md).
