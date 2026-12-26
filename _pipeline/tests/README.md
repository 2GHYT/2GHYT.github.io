# Verification harness — The Moonlit Route

This folder is the real, executable check suite for the round-2 experience: cloud cinema, 3D globe, real photo/video worlds, the always-on recorded score, the world portal, and the preserved field notebooks. It covers static contracts and browser journeys on **HTTP** and **file://**, at **desktop 1440×900** and **mobile 390×844**.

## Prerequisites

- Node.js 20+ (tested on Node 26.13, Windows 11).
- `npm install` inside `_pipeline` (installs `@playwright/test` 1.66.x).
- A Chromium browser. The config auto-detects installed **Microsoft Edge** or **Google Chrome**; override with `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/to/chrome`. Otherwise run `npx playwright install chromium`.
- No network is needed for the tests; external links are not fetched.

## Commands

From the workspace root:

```bash
cd _pipeline
npm install
npm run test:static        # 24 static contract checks (Node only, ~1s)
npm run test:e2e           # 54 Playwright tests across desktop + mobile; 53 pass, 1 mobile-only skipped on desktop
npm run test               # both
npm run screenshots        # regenerate _pipeline/screenshots + assets/images/preview (needs Edge/Chrome; starts server)
```

Single spec/project:

```bash
node node_modules/@playwright/test/cli.js test tests/home.spec.mjs --project=desktop --reporter=line
```

The config starts `node serve.mjs` on `http://127.0.0.1:4173` if it is not already running. `serve.mjs` is a zero-dependency static server rooted at the workspace. `workers: 1`, `fullyParallel: false`; per-test timeout 60 s.

## Files

| File | What it checks |
| --- | --- |
| `static-checks.mjs` | **24 checks:** required pages; no modules/CDN/runtime fetch; baked map counts (121 land · 5 story · 171 passive · 51 labels); local href/src/CSS targets; fonts; cloud cinema + single Enter + portal hooks; **no optional-sound UI** (no toggle/quiet choice/"Hear this world"); six real tracks with metadata/licence/source/MP3; every world has hero + 2 place + 4+ gallery photos, a real video, credits; 37 photos/5 videos/5+ loops counts; Nyanza-Lac home and Gitega removed; embedded NASA texture + WebGL orthographic engine + portal/embedded bridge wiring; opening copy/hooks; bio verbatim; world chrome; CV/Ethiopia; flagships; sources. |
| `home.spec.mjs` | 9 tests: full cloud → rod-take → cast → five-country tour → Burundi timeline (records CSS classes + selected sequence); Skip intro + Cast → portal with score continuing; pin click → India → pager Dubai → Back → India → Back → home with URL/title/music; real 3D globe auto-rotate, hover pause, drag, wheel, zoom buttons, reset, arrow/Home; filters + palette + project navigation; keyboard 1–5 / C / typing safety; mobile 390 fit/no overflow; always-on score/non-interactive indicator; reduced motion (no tour/spin, still Enter + Cast). |
| `worlds.spec.mjs` | 5 tests, one per world: real hero photo loaded; credit/licence/track full credit; gallery photo load (36 images coverage); real hero/gallery video plays in view on desktop; Burundi Nyanza-Lac default + Bujumbura/ingoma/hero video/CV link/no Gitega; India Delhi↔Jaipur hero switch, block-print 28 cells, gallery video; Dubai gahwa three-cup cycle; London downpour/clear/drizzle, 5 gallery frames incl. rain, Greenwich switch, capsule links; Ethiopia buna Abol/Tona/Baraka, coffee video, 4 culture cards, no fabricated project. |
| `fieldnotes.spec.mjs` | About/CV print + exact bio + **Nyanza-Lac home** + five worlds; all project chapters load/back-links/no mobile overflow; India code tabs/copy + prototype shelf; London capsule demo Good/Reset/Auto→5; starter theme chips. |
| `offline.spec.mjs` | All 12 pages load from **file://** with zero external requests and zero console/page errors; full file:// portal journey (score → Cast India → Jaipur photo + print → pager Dubai → Back → home, history `#world/<id>`); file:// direct India world with music/photos/print; CV print. |
| `quality.spec.mjs` | Accessibility name/label/alt/unique-id/h1/labelled-video audit on 9 pages; one-Enter overture focus trap, Skip focus restore, skip link first Tab; ARIA tabs arrow/Home; **portal modal** (aria-modal, inert header/main/footer, focus to world h1, focus restored to Cast on Back); performance: DOM ≤3200, requests <45, decoded bytes <2.6 MB, auto-spin fps>30, p95 frame gap <40 ms, worst <180 ms, 0 idle redraws after pausing spin, no catastrophic >2 s load task, music still playing in hidden tab; writes `performance-*.json`. |
| `helpers.mjs` | Error tracking, file URL helper, map-ready / home helpers, cast → portal helper, score nudge helper, overflow assertion, reveal/scroll helpers. |

Projects: `desktop` (1440×900) and `mobile` (390×844, touch/mobile emulation, DPR 1). One test is mobile-only and is skipped in the desktop project: **54 tests registered → 53 passed, 1 skipped** (27/27 on mobile, 26 pass + 1 skip on desktop).

## What the portal tests cover that earlier suites could not

- **Music continuity:** the parent owns the one audio engine; embedded worlds (`?embed=1`) proxy to it; selecting a shore / entering a world / pager switching never drops `playing` to false, and Back never leaves the score silent. A hidden-tab check proves the recorded track keeps playing.
- **History correctness on HTTP:** real paths via `pushState` (`/worlds/india.html`); pager pushes another path; Back steps India → home; iframe child navigation uses `location.replace` so it adds no competing history entries.
- **file:// history:** `#world/<id>` hashes, same switch/Back behaviour, verified with zero network requests.
- **Focus + inert:** portal is a role=dialog/aria-modal, top page inert, focus moves to the embedded world h1, and Back returns focus to `Cast to …` (which is also re-enabled after the cast lock).
- **Media truthfulness:** hero images must actually be `complete` with natural width; gallery images must all load after reveal; desktop video must be `!paused && readyState >= 2`.

## Artifacts

- `_pipeline/test-results/results.json` — raw Playwright JSON (overwritten each run).
- `_pipeline/test-results/performance-desktop.json`, `…-mobile.json` — measured numbers written by the performance spec (DOM, decoded bytes, fps, frame gap p95/max, avg engine render ms, load long tasks, resources).
- `_pipeline/playwright-report/` — HTML report.
- `_pipeline/screenshots/` — 23 curated final screenshots + manifest (generated by the capture script).
- `assets/images/preview/` — 20 committed README previews (JPEG q82, copied from the capture script).
- `VERIFICATION.md` at the workspace root — run summary, PASS/FAIL, sizes, fixed bugs, honest caveats.

Capture previews/screenshots after tests:

```bash
node _pipeline/capture-screenshots.mjs      # from the workspace root
```

## Deliberately not asserted

- No pixel-perfect visual diff (no baseline images / snapshot maintenance). Screenshots are reviewed manually and kept as evidence.
- No audible-output check; headless browsers have no speakers. The suite asserts the real media engine's state (`playing`, theme, `currentTime` advancing) and the user-visible nudge/indicator, not sound quality.
- **Audio is not auditioned by ear** at build time; tracks were selected by metadata, licence and spectrogram/loudness checks. This limitation is repeated in the credits and README.
- External further-reading links are not crawled for 200s (publishers block bots; the page intentionally makes no runtime request). Source blocks are statically validated as https.
- Performance budgets are generous sanity floors, not a substitute for profiling on low-end phones. Headless Edge uses software WebGL; steady-state pacing is asserted, but earlier cold-start compile long tasks (0.8–1.4 s) were observed and are disclosed rather than hidden. The final measured run's load long tasks were 58+92 ms desktop / 61+70 ms mobile.
- Safari/iOS/Firefox were not automated; the implementation uses widely supported WebGL/Canvas 2D, CSS variables, classic ES2017 JS, Audio and Web Animations/IntersectionObserver. Fallback and reduced-motion paths are covered in Chromium.
- Mobile is emulated (390×844 touch), not a physical device. Videos are intentionally skipped on ≤760 px; desktop playback is asserted.
