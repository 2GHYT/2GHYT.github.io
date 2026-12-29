# Verification — The Moonlit Route, Rounds 3 + 4

**Verified:** 2026-12-29 (local run 14:34–14:40 UTC; live smoke after deployment — see `Deployment verification` at the end).
**Build under test:** globe-first zoom entry (Round 4) + world-based portfolio pages with owner-directed YouTube media and the quiet score (Round 3).
**Live site:** <https://2ghyt.github.io/> · **Repo:** <https://github.com/2GHYT/2GHYT.github.io>

## Result at a glance

| Suite | Registered | Passed | Skipped | Failed | Flaky |
| --- | ---: | ---: | ---: | ---: | ---: |
| Static contracts (`npm run test:static`) — 15 checks | 15 | **15** | 0 | 0 | — |
| Playwright **desktop** (1440×900) | 22 | **21** | 1 (mobile-only layout test) | 0 | 0 |
| Playwright **mobile** (390×844, touch emulation) | 22 | **22** | 0 | 0 | 0 |
| **Total Playwright** (`npm run test:e2e`) | **44** | **43** | **1** | **0** | **0** |

Full run: 2026-12-29 14:34:48 UTC → 14:40:32 UTC (343 s), default reporters (list + HTML + JSON). `_pipeline/test-results/results.json` reports `expected: 43, skipped: 1, unexpected: 0, flaky: 0`. The single skip is the mobile-only entry-layout test excluded from the desktop project by design.

**Environment.** Windows 11; Node `v24.22.3`; Playwright `1.66.1` with installed Microsoft Edge in headless mode (no bundled Chromium download); local static server `_pipeline/serve.mjs` on `http://127.0.0.1:4173` for HTTP tests and `file://` for offline tests. Mobile is emulated (390×844, DPR 1, touch); no physical phone, Safari or Firefox was part of this run. All checks were run headless.

## What the user asked for, and where it is proven

| Requirement | Implementation | Evidence |
| --- | --- | --- |
| Burundi video: `youtube.com/watch?v=G_MzoSPMi08` | `assets/video/burundi-hero.mp4` — 13.32 s, 1280×720, silent, letterbox cropped; source window 81.64–94.96 s | Hero credit on [worlds/burundi.html](worlds/burundi.html) shows creator, title, `YouTube · G_MzoSPMi08`; static check asserts the ID and that the old Rumonge reference is gone; `worlds` test loads the hero video; [video credits](assets/video/CREDITS.md) |
| Entry music: `youtube.com/watch?v=fJXvN0RL7qw` | `iwacu.mp3` — **Iwacu** by Poyo Niko; entry (`moon`) and Burundi themes share the file; −18.04 LUFS master; volume 0.28, engine cap 0.27 | `tracks.js` + static check; `home` score test: first touch starts Iwacu, Burundi keeps the same recording without restart; `worlds` checks Iwacu credit on Burundi |
| India music: `youtube.com/watch?v=CnVKrQdCzNc` | `india-classical.mp3` — Divine Rhythms Ai3; 100 s; volume 0.26 | `tracks.js` + static check; `worlds` India test checks artist credit, theme, volume ≤0.28; [music credits](assets/audio/CREDITS.md) |
| India video: `youtube.com/watch?v=35npVaFGHMY` | `assets/video/india-hero.mp4` — 14.24 s, 1600×900, silent; source window 166.96–181.20 s chosen without title cards/watermark; poster is a credited Wikimedia photo | Hero credit shows `YouTube · 35npVaFGHMY`; static + `worlds` tests; India domain test; [video credits](assets/video/CREDITS.md) |
| Ethiopia music: `youtube.com/watch?v=CaBHVdhZ9ng` | `ethiopia-beset.mp3` — Derash Commission Agent; 90 s; volume 0.28 | `tracks.js` + static check; `worlds` Ethiopia test verifies artist credit, theme and volume; credits doc |
| UAE / UK music “look for good music” | `uae-oud.mp3` — Vagrant Verse Licensing, published as Emirati oud; `uk-countryside.mp3` — NOAVRATONE, *British Countryside*; 120 s / 90 s; volumes 0.28 / 0.26 | `tracks.js`, static check, `worlds` UAE/UK tests; caveats about provenance and the unverified “No Copyright” claim in all three credits/docs |
| Background music must be quiet | −18 LUFS masters; per-theme 0.26–0.28; hard 0.27 cap in `js/music.js`; no foreground player or mute control | `static-checks` asserts cap ≤0.27, five files/two themes sharing `iwacu`, no mute UI; Playwright measures live state volume ≤0.28 in entry, Burundi, India, UAE, Ethiopia, UK and hidden-tab test; entry hint says “sound starts on first touch” |
| Order: **Burundi → India → UAE → Ethiopia → UK** (UK last, where Jose lives now) | `ATLAS.regionOrder`, dock, pins, home cards, menu, rail, pager, footer | Static check “country order … everywhere”; `home` test asserts dock names `["Burundi","India","UAE","Ethiopia","UK"]`; world pages default to UK’s “based in London now” copy and Unit 4004; screenshots |
| Burundi world = About me + CV; others = projects | [Burundi](worlds/burundi.html): About, principles, CV sheet (print), Nyanza-Lac, selected builds; [India](worlds/india.html): ultrasonic traffic light + pinout + flow + code + 4 prototypes; [UAE](worlds/dubai.html): self-balancing cup-carrier concept with TBDs; [Ethiopia](worlds/ethiopia.html): Python CLI + Godot 2D study; [UK](worlds/london.html): Unit 4004 with BOM, plates and live capsule sim | `worlds` suite (one test per world, all passing); `static-checks` “projects live inside … old project chapters are folded in”; `offline` CV print from `file://`; previews |
| Remove standalone About and project pages | `about-burundi.html` and all `projects/*.html` deleted; old CSS/JS/data removed; content folded into the five worlds | `static-checks` “required portfolio pages exist and the old standalone About/project pages are gone”; git status shows the deletions; all local links resolve check |
| No new separate country mascot intros | Entry opens directly on the globe → shore → zoom → world; worlds start with their hero and portfolio content | `home` + `quality` entry-structure tests; static check “no moon/fisher/rod/overture/cast hooks”; no mascot markup in new pages |
| Round 4 reference `youtube.com/watch?v=PeY9pWJ2Mbk` for entering the portfolio | “Earth Zoom In Realistic Clouds With Alpha Matte” treated as **inspiration only**; no frames/matte/audio used; original cloud/land/star transition built for the site | Documented in [README](README.md) and [ASSETS](ASSETS.md); no asset or download from that video in the repository; transition verified by `home` phases + screenshots entry-globe / entry-clouds / entry-land |
| Remove moon / fisher / rod / line / cast / overture entirely | Markup, hooks and reachable code paths removed; `index.html` now has `[data-odyssey]` entry, `[data-entry-zoom]` overlay, portal, ledger — no `[data-overture]`, `[data-cast]`, `[data-line]`, `.odyssey__moon`, no “Enter the night” | `home` test 1 asserts absence of every old hook and old copy; `static-checks` entry check; static no “Gitega”; old dead functions remain in `odyssey.js`/`home.css` but are unreachable (documented limitation) |
| Main globe in the centre; Google-Earth-like | Real WebGL globe, stage 558×558, radius 189.72, centred; auto-rotation; drag inertia; cursor-anchored wheel/pinch zoom 0.70–5.0× desktop / 0.70–4.2× compact; +/−; Shift/right-drag pan; double-click ×2.1 dive; arrows, +/−, Home/0; reset; Canvas 2D fallback | `home` test 1 (desktop & mobile) exercises auto-rotate, hover pause, drag, wheel zoom beyond 1.25×, + button, reset, double-click, Shift+drag pan, arrow keys, Home; `quality` asserts zoomRange and renderer; builder’s independent engine suite 278/278 Edge checks (local `.local/globe-dev/REPORT.md`, not committed) |
| Cool zoom-in into communities/counties | 1,500 ms `flyToRegion` flight to the chosen country at zoom 2.95 desktop / 2.8 mobile, then clouds (500 ms) → land reveal (1,220 ms) → portal (2,280 ms); Cancel/Escape restores the globe; reduced motion skips the overlay | `home` test 2 records phases `dive → clouds → land`, maxZoom >2.4, portal + URL + music theme; `quality` focus test; reduced-motion test; preview frames. Scope note: descends to country/world level, not street-level or county polygons — see honest limits |
| “Maybe use the Google map…” | Deliberately **not** Google Maps/Earth: no Google code, tiles, API key or network; our local WebGL globe with embedded NASA Blue Marble + procedural clouds + Natural Earth geometry; fully offline | `static-checks` “no runtime third-party resources … no remote map fetch” and local-URLs resolve; `offline` file:// journey with zero external requests; docs explain the choice |
| Photo/video/audio credits and rights | 29 Wikimedia photos, 6 videos (2 owner-directed YouTube), 5 recordings (all owner-directed YouTube); three CREDITS files + in-page credit blocks | `static-checks` photo counts/credits, video IDs/credits, audio sources/caveat; `worlds` checks in-page credits/artists; [photo](assets/images/worlds/CREDITS.md) · [video](assets/video/CREDITS.md) · [audio](assets/audio/CREDITS.md) |

## Static contract checks — 15/15

Command: `node _pipeline/tests/static-checks.mjs` (also `npm run test:static`). Result: **15 passed, 0 failed** (re-run after documentation was finalized; see `Deployment verification`).

The 15 checks cover: exactly six pages and removal of the old About/project pages; classic deferred scripts only and no runtime third-party resources/fetch; globe engine (orbit/zoom extension, 4096×2048 embedded texture + cloud map, 5 story outlines, baked land data); all local href/src/CSS URLs resolve; globe-first entry without old hooks plus zoom overlay; world order everywhere; Burundi = About + CV, Nyanza-Lac home, no Gitega; projects folded into the four other worlds; 29 photographs used and credited; 6 video loops with the two YouTube heroes credited; 5 recordings/6 themes with quiet cap, sources and rights caveat; always-on score UX without mute; embedded music proxy + deep-link scrolling + CAPTURE print wiring; bio verbatim on six pages, CV placeholders and docs anchors.

## Playwright journeys — 43 passed, 1 skipped

Run headless from `_pipeline`: `npm run test:e2e` (default reporters; ~5.7 minutes; `workers: 1`). Per-spec detail is in [_pipeline/tests/README.md](_pipeline/tests/README.md).

- **`home.spec.mjs` — 8 tests:** globe entry controls and gestures; shore → fly-in phases → portal → Back; Start/keyboard/pin/Escape cancel + focus; project ledger filters and all navigation paths (project card, palette result, CV result, world card) through the zoom to deep sections; typing safety in palette; mobile 390 px layout; reduced motion; quiet score (Iwacu, Burundi alias, no mute control, hidden tab continues).
- **`worlds.spec.mjs` — 5 tests:** Burundi CV/print/no Gitega/gallery/video/Iwacu; India pinout, code tabs + copy, prototypes, hero + Hawa video; UAE architecture, TBD honesty, slot placeholder, skyline video, Oud; Ethiopia Python + Godot code, coffee video, Beset; UK “based here now”, capsule sim (good/reset/auto→5), BOM, plates, gallery, Thames video, British countryside.
- **`offline.spec.mjs` — 5 tests:** all six pages from `file://` with zero external requests and zero console errors; full `file://` entry → India → zoom → portal → code/copy → pager UAE → Back → Back → globe (URL, map reset, score, zero network); `file://` project-card deep link to `#work`; direct `file://` India world; `file://` Burundi CV print.
- **`quality.spec.mjs` — 4 tests:** accessibility audit on six pages; keyboard/focus including Cancel focus, portal modality, h1 focus and focus return; entry structure/labels; performance budget including zero idle redraws and hidden-tab music.

### Performance — measured in the final passing run

`_pipeline/tests/quality.spec.mjs` writes `_pipeline/test-results/performance-desktop.json` and `performance-mobile.json` on success (ignored artifacts). Values from the final 14:34–14:40 UTC run:

| Metric (entry page) | Desktop 1440×900 | Mobile 390×844 |
| --- | ---: | ---: |
| Renderer | WebGL | WebGL |
| Zoom range | 0.70–5.0 | 0.70–4.2 |
| DOM nodes | 661 | 661 |
| Resource entries | 28 | 27 |
| Decoded bytes | 3,606,174 (≈3.6 MB) | 3,599,136 (≈3.6 MB) |
| Navigation duration | 599 ms | 561 ms |
| Auto-rotation frame rate | 100 fps | 100 fps |
| Frame gap p95 / worst | 10.2 / 10.3 ms | 10.2 / 10.3 ms |
| Auto-rotation engine renders/s | 104.5 | 102.3 |
| Engine CPU avg / max per frame | 0.772 / 6 ms | 0.16 / 5.7 ms |
| Initial map renders | 241 | 242 |
| Idle redraws after pausing spin | **0** | **0** |
| Load long tasks | 184, 76, 85, 91 ms (none >2 s) | 73, 82, 74 ms |

**Reading these numbers honestly.** ≈3.6 MB decoded is made up of **1,921,473 B (≈1.88 MB) opening track** (preloaded so the first touch starts instantly), **842,091 B embedded globe script** (4K Blue Marble + cloud map as data URLs; 629 KB of WebP in base64), fonts ≈0.43 MB, and code/CSS/plates. The performance assertion was raised from 3 MB to **4 MB** this round because the intentional audio preload and the richer embedded globe texture exceed the old budget; it still catches accidental extra media preloads or a runtime texture fetch. WebGL in this headless environment runs on software GL; the globe builder’s independent run (local report, 278/278 checks) measured 100 fps at 1× and 4× and ~0.67–0.73 ms engine CPU, consistent with the numbers above. Cold compile times can vary. The measured rAF cadence at ~100 Hz is environment-specific; tests assert relative behaviour (fps >30, p95 <40 ms, worst <180 ms, renders >20/s).

## Offline & privacy

- Every page, the globe texture, clouds, map data, fonts, photos, videos and audio are local. No Google Fonts, CDN, analytics, map tile server or API key.
- The final `file://` test proves the complete entry → zoom → portal → pager → Back journey, code copy, lazy gallery loading and CV print work with **zero external requests**.
- External links (YouTube sources, Wikimedia credits, GitHub) are ordinary links; they are not fetched at runtime.

## Bugs, gaps and false assumptions found during this round (and what was done)

1. **Globe measured 379 px instead of 558 px.** The entry arrival keyframes used `scale(0.68)`; the engine initialised while the stage was scaled, so the WebGL radius/canvas were wrong. Removed scale from the arrival animation (opacity/blur/translate only) → stage 558×558, radius 189.72, and the preview screenshots confirm the intended size.
2. **Fly-in zoom was too deep for the new engine.** Initial target of 4.2× pushed the country off-centre during the cloud phase. Retuned to absolute zoom 2.95 (desktop) / 2.8 (mobile) for 1,500 ms; lengthened phases to clouds 500 ms / land 1,220 ms / portal 2,280 ms and set cloud-phase shade 0.55 so the copy stays legible.
3. **Mobile dock overflowed its first viewport.** The initial mobile grid became a one-row horizontal scroller; the full-suite run then caught the dock’s bottom at 852.3 px on an 844 px viewport. Reduced the globe bottom margin and entry bottom padding; measured dock bottom is now **832.3 px** at 390×844 and the mobile layout test passes.
4. **Programmatic heading focus drew a text-box outline** inside portals/deep links. Added `[tabindex="-1"]:focus { outline: none !important; }` in `story.css` (normal keyboard focus rings are untouched); `quality` checks h1 focus on portal open.
5. **Keyboard users could lose the zoom Cancel target.** Focus now moves to the labelled Cancel button when the zoom overlay opens; Escape cancels and focus returns to the trigger (verified in `quality`).
6. **Redundant music nudge on the entry.** Hidden on `body.home-page`; the entry hint itself says “sound starts on first touch”. Direct world visits still show the nudge when autoplay is blocked.
7. **Visible hero credits omitted YouTube video IDs.** Added `YouTube · G_MzoSPMi08` and `YouTube · 35npVaFGHMY` to the hero credits; the world tests now assert them.
8. **Simulator auto-run status raced the count** (“Auto-run 5 / 5” vs “Auto-run complete — 5 simulated capsules”). Replaced the immediate assertion with a poll matching either finished label; desktop and mobile London tests pass.
9. **Test harness assumptions, not app faults:** (a) Playwright is permitted to autoplay, so “music must be blocked initially” assertions were wrong — tests now require either already-playing or visible nudge + gesture start; (b) lazy gallery images in the portal need scrolling into view before checking `naturalWidth`; (c) Back triggers an eased `resetView()`, so the test polls for zoom <1.06 instead of reading mid-animation; (d) the home geometry test used hard-coded desktop centre coordinates and the world video-playing check applied desktop behaviour on mobile where video is intentionally paused — both made viewport/project-aware; (e) the UK status assertion above.

No test was deleted or weakened to make the suite pass; the single skip is the intentional mobile-only layout test. No retries (`retries: 0`) and zero flaky results.

## Media & visual QA

- **Frames:** the Burundi and India hero windows were selected by inspecting contact sheets and full-resolution frames; the India window avoids title cards/watermarks; the Burundi window was letterbox-cropped to 16:9. The 29 photos were previously reviewed at full resolution; no generative edits.
- **Audio:** all five excerpts were measured (duration, codec, loudness ≈ −18 LUFS, fade treatment) and listened to **not by ear** in this environment. Track provenance, edit ranges and loop recipes are in [assets/audio/CREDITS.md](assets/audio/CREDITS.md).
- **README previews:** 15 committed previews regenerated from the current build by `node _pipeline/capture-screenshots.mjs` (22 evidence shots total in ignored `_pipeline/screenshots/` + manifest). The cloud and land previews are captured through CDP at fixed 1.0 s / 1.7 s marks so the timing-sensitive frames are real and sharp; stale Round 2 previews were removed automatically by the script. Preview visuals reviewed: entry, cloud rush, land reveal, mobile entry, CV, India code viewer and world heroes.
- **Scopes of claims:** the “land” stage of the zoom is the world’s credited hero photograph under an original cloud/land overlay, not live satellite descent; the globe engine does not render streets or counties.

## Honest limits and residual risks

- **YouTube media are not open-licence assets.** Burundi/India hero films and all five recordings are used from YouTube at the owner’s direction; rights remain with the creators/uploaders. The UK track title’s “No Copyright” claim was not verified. Confirm reuse/distribution permission before redistributing. See the three CREDITS files and README.
- **Audio/music character:** tracks were chosen from metadata and measured, not auditioned by ear. India is a modern fusion piece; UAE oud provenance rests on the uploader’s description; Burundi’s video is a Burundi lakeshore, **not verified as Nyanza-Lac itself**.
- **No Google Maps/Earth data or API.** “Google-Earth-like” describes local gestures, not Google imagery. No street-level or live satellite detail; no county boundaries.
- **Dead legacy code remains in `js/odyssey.js` and `css/home.css`.** It is unreachable after the markup removal; static checks confirm no old hooks or visible opening text. A future cleanup should prune it.
- **Browser coverage:** automated tests ran only on Edge/Chromium (headless, Windows 11). Firefox and Safari were not exercised by the suite; mobile is emulation, not a physical device. WebGL fallback exists (Canvas 2D) but the visual transition was not exhaustively screenshot-tested in fallback mode in this suite.
- **Cold autoplay:** normal browsers require the first gesture to start audio; the entry hint and world nudge cover it. Playwright’s autoplay permission means tests accept both pre-playing and gesture-started states.
- **CV is a draft:** school/date/grade placeholders remain visible and labeled; there is no hosted CV PDF, email address or 3D model. Printing uses the browser print dialog (A4 CV-only print styles verified via print-media tests; an earlier PDF render was produced from the same print CSS).
- **Projects are concepts/studies:** no measured performance is claimed; UAE has explicit TBDs and an empty marked 3D slot; Ethiopia’s repository/playable links are marked in progress/planned; London simulator is labeled not lab data. Ethiopia has no fabricated project.
- **External links** may block automated clients; they are not part of the runtime or the tests.

## Evidence artifacts

| Artifact | Location | Committed? |
| --- | --- | --- |
| Full Playwright run results | `_pipeline/test-results/results.json` (ignored), HTML report `_pipeline/playwright-report/` (ignored) | no |
| Per-project entry performance | `_pipeline/test-results/performance-desktop.json`, `performance-mobile.json` | no |
| Full evidence screenshots + manifest | `_pipeline/screenshots/` (22 JPEGs) | no |
| README previews | [assets/images/preview/](assets/images/preview) (15 JPEGs) | **yes** |
| Static checks | `_pipeline/tests/static-checks.mjs` | **yes** |
| Playwright specs & config | `_pipeline/tests/`, `_pipeline/playwright.config.mjs` | **yes** |
| Globe engine independent suite | `.local/globe-dev/REPORT.md`, `verify-results.json` (278/278), `perf.json`, screenshots | no |
| Media research/edits | `.local/round3-media/`, `.local/globe-dev/raw/`, `.local/round3-build/` | no |

## Deployment verification

**Status: deployed and live-verified.** Core site commit **`d171ab9`** (“Round 3–4: fold CV and projects into country pages, quiet YouTube score and a globe-first cloud-zoom entry”) was pushed to `origin/main` at 2026-12-29 ~14:42 UTC. GitHub Pages serves the site from `main` (no CI workflow in the repo). This documentation update is a separate commit; the deployed site code is `d171ab9`.

### Deployment detected

Polled `https://2ghyt.github.io/?cb=<timestamp>` headlessly every 5 s. The new build was detected on attempt 10 (≈50 s after push): HTTP 200, 37,408 bytes, containing `class="entry"`, `data-entry-zoom` and the five-shore markup, with no old `data-overture` hooks. Live check timestamp: 2026-12-29T14:43:13Z.

### Live HTTP checks

| Check | Result |
| --- | --- |
| Six pages: `/index.html`, `/worlds/burundi.html`, `/worlds/india.html`, `/worlds/dubai.html`, `/worlds/ethiopia.html`, `/worlds/london.html` | **all 200**, correct titles; each page’s key markers present (entry + zoom overlay; Burundi `G_MzoSPMi08` + Poyo Niko + CV + Nyanza-Lac; India `35npVaFGHMY` + Divine Rhythms Ai3 + pinout; UAE `gvrbMN6aifM` + Vagrant Verse Licensing; Ethiopia `CaBHVdhZ9ng` + Derash Commission Agent; UK `9ZKb3DyOICI` + NOAVRATONE + Unit 4004) |
| Removed legacy URLs: `/about-burundi.html`, `/projects/india-chapter.html`, `/projects/london-chapter.html`, `/js/app.js`, `/css/base.css` | **all 404** (removed from the deployment) |
| Media: 5 MP3s, 6 MP4s | **all 206 Partial Content** with correct MIME types and full byte totals: `iwacu.mp3` 1,921,473 B; `india-classical.mp3` 1,601,813 B; `uae-oud.mp3` 1,921,583 B; `ethiopia-beset.mp3` 1,441,624 B; `uk-countryside.mp3` 1,441,658 B; `burundi-hero.mp4` 3,941,945 B; `india-hero.mp4` 3,306,477 B; `dubai-hero.mp4` 2,666,334 B; `ethiopia-coffee.mp4` 1,368,188 B; `india-hawa.mp4` 2,200,073 B; `london-waves.mp4` 3,166,015 B |
| Code/data: `map.js` 115,130 B; `earth-textures.js` 842,091 B; `odyssey.js` 68,351 B; `music.js` 13,520 B; `portfolio.js` 4,302 B; `entry.css` 20,493 B; `portfolio.css` 31,480 B; `world-data.js` 56,168 B; `tracks.js` 5,082 B | **all 206 Partial Content**, correct content types and byte totals |
| Images sampled: `preview/entry-globe.jpg` 104,911 B; `worlds/india-delhi-hero.webp` 223,798 B | **both 206**, correct image MIME types |

GitHub Pages answered Range requests correctly for every media sample (needed for `<audio>` seeking/looping and video playback).

### Live headless journey — desktop 1440×900 and mobile 390×844

Run with installed Edge headless against `https://2ghyt.github.io/index.html?cb=…` (same build as above). No local server was involved.

| Step | Desktop | Mobile |
| --- | --- | --- |
| Entry load | WebGL renderer; zoom range `[0.7, 5]`; stage 558×558 at x=441; dock bottom 871 < 900; no horizontal overflow; 5 shores in order Burundi, India, UAE, Ethiopia, UK; **0** old opening hooks | WebGL; zoom range `[0.7, 4.2]`; stage 328×328 at x=31; dock bottom **832 < 844**; no horizontal overflow; same five shores in order; **0** old hooks |
| Click/tap **India** | Zoom sequence completes; portal opens at `https://2ghyt.github.io/worlds/india.html`; iframe `h1` “Signals that read the room.”; hero photo `india-delhi-hero.webp`; score playing, theme `india`, volume **0.26**; hero video playing | Same portal URL and `h1`; same hero photo; score playing, theme `india`, volume **0.26**; hero video **paused** by design on phones (poster shown) |
| Browser Back | Returns to entry (`portalOpen: false`), URL back to `/index.html?cb=…`, globe zoom **1**, `h1` “The Moonlit Route.” | Same: portal closed, globe zoom **1**, entry `h1` restored |
| Errors | **0** page errors, **0** console errors, **0** HTTP responses ≥400, **0** failed requests | **0** page errors, **0** console errors, **0** HTTP responses ≥400, **0** failed requests |

Screenshots from the live run: `.local/live-desktop-entry.png`, `.local/live-desktop-portal.png`, `.local/live-mobile-entry.png`, `.local/live-mobile-portal.png` (local review artifacts, not committed). The live entry visually matches the committed previews: 4K Earth with clouds, glowing story highlights, five numbered pins, the one-row dock and the “sound starts on first touch” hint.

**Live caveats.** As in the local suite, Playwright’s browser is allowed to autoplay audio; in the live run clicking the shore started/continued the score (volume 0.26, theme India). A normal cold visit still relies on the first touch/hint or the one-tap nudge if the browser blocks autoplay. The live smoke exercised the entry → India portal → Back journey on both viewports, not every page interaction (the full 43-test suite ran locally against the identical commit contents); live media/audio were checked for delivery and state, not re-auditioned by ear.

### Final status

- Core deployment: commit `d171ab9`, live at <https://2ghyt.github.io/>, new build detected and smoke-tested as above.
- Static contracts after documentation finalization: **15 / 15 passed** (`node _pipeline/tests/static-checks.mjs`, re-run immediately before the docs commit).
- Local Playwright: **43 passed, 1 skipped, 0 failed** (44 registered; results.json timestamp 14:34:48–14:40:32 UTC).
- No open blockers. Remaining limits are those listed above (YouTube rights, no Google tiles, dead legacy functions left in place, browser coverage, draft CV placeholders, concepts not measured products).

