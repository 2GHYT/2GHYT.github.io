# Verification harness — The Moonlit Route

This folder is the executable check suite for the **Round 3 + Round 4** site: the globe-first zoom entry, five portfolio worlds (Burundi = About + CV; India, UAE, Ethiopia, UK = projects), the owner-directed YouTube media, the quiet always-on score, the portal, and full offline operation. It covers static contracts and browser journeys on **HTTP** and **file://**, at **desktop 1440×900** and **mobile 390×844**.

## Prerequisites

- Node.js 20+ (tested on Node 24.22.3, Windows 11).
- `npm install` inside `_pipeline` (installs `@playwright/test` 1.66.x).
- A Chromium browser. The config auto-detects installed **Microsoft Edge** or **Google Chrome**; override with `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/to/chrome`. Otherwise run `npx playwright install chromium`.
- No network is needed for the tests; external links are not fetched.

## Commands

From the workspace root:

`	ext
cd _pipeline
npm install
npm run test:static        # 15 static contract checks (Node only, ~1 s)
npm run test:e2e           # 44 registered Playwright tests across desktop + mobile
npm run test               # both
npm run screenshots        # regenerate _pipeline/screenshots + committed assets/images/preview (needs Edge/Chrome; starts a server if needed)
`

Current expected result of `npm run test:e2e`: **44 tests registered → 43 pass, 1 skip** (desktop: 22 registered → 21 pass + 1 mobile-only skip; mobile: 22 pass). Static: **15 passed, 0 failed**.

Single spec/project:

`	ext
node node_modules/@playwright/test/cli.js test tests/home.spec.mjs --project=desktop --reporter=line
`

The config starts `node serve.mjs` on `http://127.0.0.1:4173` if it is not already running (or reuses a running server locally). `serve.mjs` is a zero-dependency static server rooted at the workspace. `workers: 1`, `fullyParallel: false`; per-test timeout 60 s; trace/screenshot retained only on failure. The default reporters write `test-results/results.json`, the HTML report in `playwright-report/` and the console list; `--reporter=line` is handy for logs.

## Files

| File | What it checks |
| --- | --- |
| `static-checks.mjs` | **15 checks:** exactly six pages (home + five worlds) and the old About/project pages gone; classic deferred scripts only and no runtime third-party resources or fetch; globe engine has orbit/zoom extension, embedded NASA texture, baked land/story data and five story outlines; every local href/src/CSS URL resolves; entry is globe-first with no moon/fisher/rod/overture/cast hooks and has the zoom overlay; Burundi → India → UAE → Ethiopia → UK in region data, dock, pins, menu, rail, pager, cards and footer; Burundi = About + CV with Nyanza-Lac home and no Gitega, CV placeholders and honesty text; projects folded into India (code/prototypes), UAE (architecture), Ethiopia (Python/Godot), UK (Unit 4004/BOM/sim); **29 photographs** (5 hero + 22 gallery + 2 posters) all used and credited; **6 MP4 loops** incl. two YouTube heroes + credits; **5 recordings / 6 themes**, quiet cap ≤0.27, user-directed sources and rights caveat; always-on score (no mute/quiet toggle, indicator plus cold-visit nudge only); embedded music proxy + deep-link scrolling + CAPTURE print wiring; bio verbatim on six pages, CV placeholders, docs and anchors present. |
| `home.spec.mjs` | **8 tests (7 desktop + 1 mobile-only, skipped on desktop):** entry structure — no old hooks, one `h1`, five shores, start button; central globe auto-rotates, hover pause, drag, wheel, +/− buttons, Shift+drag pan, double-click zoom, keyboard pan/zoom/reset; choose India → phases `dive → clouds → land`, maxZoom > 2.4, portal opens, URL `/worlds/india.html`, music theme India, Back restores globe; Start at home + keys 1–5 + pin click zoom; Escape cancels zoom, restores map view and focus; project-ledger filters and navigation via project card, palette result, CV result and world card into the right deep section; typing in the palette never triggers a shortcut; mobile 390 px entry fit + one-row dock + tap shore → Back; reduced motion skips overlay/spin and still opens worlds; quiet score — first touch starts Iwacu, Burundi keeps the same recording (alias, no restart), no mute control, hidden tab keeps playing. |
| `worlds.spec.mjs` | **5 tests, one per world:** shared hero photo loaded, one `h1`, no sound toggle, visible score indicator, hero photo credit, soundnote/artist, full credit block text, track credit and volume ≤0.28; Burundi About + CV — Nyanza-Lac home, bio, 3 principles, CV sheet with education placeholders and honesty, print button → `print` media (CV-only print view), 4 gallery frames, lake video, Iwacu; India — pinout table 6 rows, code tabs (3) with keyboard plus copy confirmation, 4 prototype cards, 5 gallery frames, hero + Hawa video; UAE — cup-carrier architecture table (5 rows), explicit TBDs, 3D slot placeholder, 4 gallery frames, skyline video, Oud; Ethiopia — Python CLI + Godot tracks, 2 code viewers, copy, 4 gallery frames, coffee video, in-progress link honesty; UK — "based in London now", capsule sim good/reset/auto→5, BOM 6 rows, 3 plates, 5 gallery frames, Thames video, British countryside score. Video checks pause/play in view on desktop, poster/photo and mobile pause. |
| `offline.spec.mjs` | **5 tests:** all six pages load from **file://** with zero external requests and zero console/page errors; full file:// entry journey — choose India → zoom → portal → code tab + copy → lazy gallery images loaded as scrolled → pager Dubai → Back → India → Back to globe; history uses `#world/<id>`, map resets, zero network; file:// project-card deep link zooms to `#work` inside India; file:// direct India page (photos, code tabs, video, score path) and Burundi CV print from disk. |
| `quality.spec.mjs` | **4 tests:** accessibility name/label/alt/unique-id/one-`h1`/labelled-video audit on six pages; keyboard and focus — skip link first, Enter zooms into Burundi, focus moves to the Cancel control during zoom, Escape restores the trigger; portal is modal with inert background, focuses the world `h1` and returns focus on Back; entry structure — one visible start control, labelled globe, live status, labelled zoom overlay with reachable Cancel, no old opening; performance budget on the entry — DOM nodes ≤2600, requests <45, decoded bytes <4 MB, renderer WebGL or Canvas 2D, zoom range ≥3.5, auto-spin fps >30, p95 frame gap <40 ms, worst <180 ms, auto-rotation renders >20/s while spinning, **0 idle redraws** once paused, no >2 s load task, first touch music playing at volume ≤0.28 and still advancing in a hidden tab. Writes `test-results/performance-<project>.json`. |
| `helpers.mjs` | Error tracking and assertions; file URL helper; entry waits with auto-rotation pause for deterministic tests; world/music helpers; zoom and Back helpers; score nudge/gesture helper; reveal/scroll helpers; no-horizontal-overflow. |

Projects: `desktop` (1440×900) and `mobile` (390×844, touch/mobile emulation, DPR 1). The mobile entry layout test is declared mobile-only and skipped in the desktop project: **44 registered → 43 passed, 1 skipped**.

## Notes for whoever runs this next

- **Autoplay differs between environments.** Playwright's test browser is permitted to autoplay audio, while ordinary cold browsing is usually blocked until a gesture. The suite therefore checks that music is *not blocked without a visible escape*: if `playing` is already true, fine; if not, the nudge must be visible and the first gesture must start it. Do not “fix” the app to make `playing` false initially.
- **The entry zooms before opening worlds.** Tests wait for `[data-map-stage][data-map-ready="true"]` and then for `window.Odyssey.getState().portalOpen` rather than expecting an instant navigation. Reduced-motion runs go straight to the page.
- **Lazy images and reveal animations.** Gallery images load as they enter the viewport; tests scroll each frame into view (or call `revealAll` + scroll helpers) before asserting `complete && naturalWidth > 100`.
- **Performance budget includes media preloads.** The measured entry first load is ≈3.6 MB decoded: 1.88 MB is the opening track, preloaded so first touch can start instantly; 0.82 MB is the embedded globe texture; the rest is code, CSS, fonts and favicon. The 4 MB assertion allows a margin while still catching a regression such as a non-embedded texture fetch or accidental extra track preload.
- **The suite writes evidence only on success where relevant.** `test-results/performance-*.json` is written by the performance test after its assertions pass; traces/screenshots are retained on failure. `_pipeline/screenshots/` is produced by the capture script, not by the tests.

## What the portal tests cover

- **Music continuity:** the parent owns the single audio engine; embedded worlds (`?embed=1`) proxy to it; choosing a shore or using the pager never drops `playing` to false, and Back never leaves the score silent. The entry and Burundi share `iwacu.mp3`, so switching between them updates the theme without restarting the recording.
- **History:** HTTP portals use real paths (`/worlds/<id>.html`) via `pushState`; file:// portals use `#world/<id>`. Back from the first world returns to the entry and resets the map view; Back from a second world returns to the first. Deep hashes (`#work`, `#cv`) scroll the embedded page and move focus to the section heading.
- **Focus and modality:** the zoom overlay is announced, optional to cancel and moves focus to Cancel; the portal sets header/main/footer inert, focuses the world `h1` and restores focus to the entry trigger on Back. Programmatic heading focus (`tabindex="-1"`) draws no outline box.
- **Reduced motion:** the entry has no auto-spin or arrival animation; choosing a shore skips the cloud/land overlay and flight, opens the page, and Back still works.

## Artifacts

| Path | Status | Notes |
| --- | --- | --- |
| `_pipeline/test-results/results.json` | ignored | Machine-readable results from the default reporters. |
| `_pipeline/test-results/performance-*.json` | ignored | Measured entry performance per project (written on pass). |
| `_pipeline/test-results/` traces/screenshots | ignored | Retained only for failed tests. |
| `_pipeline/playwright-report/` | ignored | HTML report. |
| `_pipeline/screenshots/` | ignored | Full evidence screenshot set + `manifest.json` from `capture-screenshots.mjs`. |
| `assets/images/preview/` | **committed** | The 15 README previews; regenerated by the same script, which also deletes stale previews. |

Static checks also verify that every documentation file exists and that the README keeps the required order, count and reference wording; update the docs when you change the site.
