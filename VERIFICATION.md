# Verification — The Moonlit Route (round 2)

**Build date:** 2026-12-26 · **Branch:** `main` · **Live:** <https://2ghyt.github.io/> · **Repo:** <https://github.com/2GHYT/2GHYT.github.io>

This round is a ground-up response to review feedback on the first build: a cloudy cinematic opening that actually shows the fisher taking the rod, pulling back, casting and pointing at countries; a real draggable 3D globe; real photography and video inside every world; real recorded music that never stops when a world opens; Burundi reframed around **Nyanza-Lac** as home; and all projects kept inside the worlds. The earlier flat map, generative scores, “enter quietly” choice, sound toggles and Gitega framing are gone.

## What was run

```bash
# from the workspace root, server on http://127.0.0.1:4173 (node _pipeline/serve.mjs)
cd _pipeline
node tests/static-checks.mjs                         # 24 passed, 0 failed
node node_modules/@playwright/test/cli.js test --reporter=list
#   54 tests registered · 53 passed · 1 skipped · 5.7 min
```

- **54 tests registered** across the `desktop` (1440×900, DPR 1) and `mobile` (390×844, touch, DPR 1) projects.
- **53 passed, 1 skipped** — the one skip is intentional: a mobile-only five-shore layout test in the desktop project.
- **27/27 mobile passed**; **26/27 desktop passed** (1 skip).
- **24/24 static contract checks passed.**
- Zero browser console errors or page errors in any passing test (asserted per test).
- **file:// coverage:** 8 tests (12 pages, full portal journey, direct world, CV print) × 2 viewports.
- Servers/browsers: Node 26.13 on Windows 11; Microsoft Edge 159 (Chromium) headless; Playwright 1.66.1. HTTP tests use the committed zero-dependency `_pipeline/serve.mjs`; file tests use `file://`.

Final raw log for the 54-test run: `.local/test-final-r2.log` (ignored scratch). Performance evidence from the same run: `_pipeline/test-results/performance-desktop.json` and `performance-mobile.json` (ignored). Screenshots: `_pipeline/screenshots/` (23 JPEGs, ignored) and the 20 committed README previews in `assets/images/preview/`.

## Suite results

| Spec | Tests | Desktop | Mobile | Covers |
| --- | ---: | --- | --- | --- |
| `static-checks.mjs` | 24 | 24 pass | — | New hooks, forced-score contract, six tracks, real media counts, Gitega removal, texture/globe/portal wiring, local refs, bio/CV/sources |
| `fieldnotes.spec.mjs` | 8 | 4 pass | 4 pass | About/CV, Nyanza-Lac home line, 5 projects, India code tabs, London sim Auto→5, starter chips |
| `home.spec.mjs` | 18 | 8 pass + 1 skip | 9 pass | Full opening timeline, skip intro, portal switch/back, real globe interactions, filters/palette, shortcuts, mobile fit, forced score, reduced motion |
| `worlds.spec.mjs` | 10 | 5 pass | 5 pass | All five worlds' real photos/videos, place switching, playable rituals, credits, navigation |
| `offline.spec.mjs` | 8 | 4 pass | 4 pass | `file://` all 12 pages, file portal history, direct world media, CV print, zero external requests |
| `quality.spec.mjs` | 10 | 5 pass | 5 pass | A11y audit 9 pages, single-Enter focus trap, ARIA tabs, portal modal/focus restore, performance + hidden-tab music |
| **Total** | **54** | **26 pass + 1 skip** | **27 pass** | **53 pass, 1 skip** |

Static detail: 12 required pages; 5 story countries / 121 land shapes / 171 passive countries / 51 labels; all local href/src/CSS targets resolve; 10 self-hosted font files; 22 homepage hooks + 5 shores + 5 globe pins; no optional-sound UI; 6 tracks with title/artist/licence/source/MP3; **5 hero + 10 place + 21 gallery = 36 photographic slots (37 WebP files incl. India's second hero)** and 5 MP4 loops; Nyanza-Lac primary + Gitega absent from site code; earth texture loads before map; 29 further-reading links; bio verbatim on 7 pages.

(Counts reconcile: the world totals are Burundi 7, India 8, Dubai 7, London 8, Ethiopia 7 = **37 photographs**; India contributes two heroes and London five gallery frames.)

## Feedback → delivered → evidence

| Feedback | What shipped | Evidence |
| --- | --- | --- |
| Opening should start with huge clouds moving/parting to reveal the moon and a fisher on it; then animate taking the rod, pulling back, casting toward Earth; then point at visited countries | New cloud-curtain overture. Single **Enter the night** starts audio, parts two SVG cloud banks (feathered inner edges), reveals the moon/fisher/globe, adds `is-taking` → `is-casting` (line to Burundi), ripple, then a five-country pointing tour (Burundi → India → Dubai → London → Ethiopia) and ends on Burundi/Nyanza-Lac. Skip/Escape exits at any time. | `home.spec.mjs` records classes `is-taking`, `is-casting`, `is-touring` and the exact selection order; `opening-*.jpg` evidence; previews `overture.jpg`, `opening-rod.jpg`, `moon-home.jpg`. Measured timeline without screenshot overhead: overture hidden ≈1.2 s, cast line lands ≈3.7 s, tour steps at ≈4.3 / 5.7 / 6.9 / 8.3 / 9.5 s, finish ≈10.8 s. |
| Music too bland; must never stop halfway; always on, built in, not an option; play on entering worlds | Six real recorded scores (30.5 MB) replace the generative bed. Single **Enter** gesture starts the moon track; selecting/entering crossfades to the world track inside a **portal iframe** while the parent owns the only audio element. No mute/sound toggle anywhere; non-interactive "Score on" indicator. Direct cold world links get a one-tap nudge (browser autoplay rule). | `home.spec.mjs` portal/pin/skip tests assert `playing` true before/after portal, after pager switch, after Back; `quality.spec.mjs` proves score keeps playing in a hidden tab; static check forbids quiet/with-sound toggles; six-track licence/source check; `music.js` embedded proxy + `world.js` `initEmbedBridge`. |
| Flat map-in-a-circle doesn't look nice; need real 3D rotating globe, draggable, more animated | `js/map.js` rebuilt as an orthographic **WebGL sphere** with NASA Blue Marble 2002 texture embedded as data URL, Natural Earth borders/countries, glow, arcs, five pins; auto-rotates, drags, wheel/pinch, +/−, reset, arrow keys, shortest-path focus flights; Canvas 2D fallback; pauses on hover/offscreen/hidden/reduced-motion. | `home.spec.mjs` asserts `renderer === "webgl"`, auto-rotation changes longitude, pointer pauses spin, drag moves lon/lat, wheel/zoom/reset/keyboard work, 0 idle redraws after pause; builder report `.local/globe-dev/REPORT.md`: 211/211 checks, 300 frames/3 s (~99.9 fps), p95 10.2 ms, engine 0.51 ms avg; preview `moon-home.jpg`. |
| Use real photos/backgrounds/videos of the places inside the worlds | 37 licensed Wikimedia Commons photographs: hero, two place panels and 4–5 gallery frames per world, with captions/credit links. Five muted real video loops: Burundi lake hero, Dubai skyline hero, India Hawa Mahal drone, London Thames waves, Ethiopia coffee roast. QA replaced four weak/duplicated/signboard images and added a real London rain frame. | `worlds.spec.mjs` asserts hero `complete/naturalWidth`, gallery images loaded after reveal, desktop hero/gallery video `!paused && readyState>=2`; `static-checks` verifies files and credits; photo/video credits docs; 23 screenshots. |
| Keep the rod-cast entry, no country mascot intros (explicit rejection of Burundi drums/India elephant presenter idea) | No separate motion mascots or video-presenter intros added. The entry remains the rod-cast and was made more fluid: cloud reveal → rod take/release → cast → globe flight → tour → selected Nyanza-Lac world. | Opening timeline test + screenshots; no new mascot markup/assets. |
| Burundi: from Nyanza-Lac, not Gitega; show Bujumbura too; mainly Nyanza-Lac and the lake | Burundi pin moved to Nyanza-Lac coords (4.34° S, 29.60° E); first place tab is `nyanza-lac` "The lake I call home", with a real Mvugo/Nyanza-Lac photo and first-person home copy; Bujumbura second as "The city on the water". Hero/lead rewritten. Gitega removed from all site UI/copy; about/CV adds a Home line. | `static-checks` (no Gitega in site; tabs exactly `nyanza-lac,bujumbura`; Nyanza-Lac · Bujumbura labels on all five worlds); `worlds.spec.mjs` Burundi test; `fieldnotes.spec.mjs` about assertion; hero screenshot. |
| Keep projects inside the worlds | All field notebooks, work links, ritual play cards, sources and CV link remain; Ethiopia still honestly has no fabricated project. | `worlds.spec.mjs` work links and concept/demo notes; `fieldnotes.spec.mjs` all project chapters + London demo + India prototypes; `home.spec.mjs` project filters/palette. |

## Performance evidence (final run)

`quality.spec.mjs` opens the home page cold at `?intro=0`, waits for the map, samples 90 animation frames while the globe auto-rotates, pauses spin, checks redraws, starts the score (one click), then simulates a hidden tab. Final JSON:

| Metric | Desktop | Mobile (emulated 390×844) |
| --- | ---: | ---: |
| Renderer | `webgl` | `webgl` |
| DOM nodes | 923 | 923 |
| Resource requests / decoded bytes at first snapshot | 26 / 1,058,957 B (≈1.06 MB) | 25 / 1,052,008 B (≈1.05 MB) |
| Navigation duration | 492 ms | 480 ms |
| rAF sample | 100 fps; p95 gap 10.1 ms; worst 10.2 ms | 100 fps; p95 gap 10.1 ms; worst 10.3 ms |
| Auto-rotation render rate | 104.5 renders/s | 103.4 renders/s |
| Map engine avg / max render time | 0.62 ms / 4.1 ms | 0.19 ms / 6.5 ms |
| Idle map redraws after `setAutoRotate(false)` | **0** | **0** |
| Load long tasks (PerformanceObserver) | 58 + 92 ms | 61 + 70 ms |
| Music while `document.hidden` (500 ms) | playing, currentTime advances | playing, currentTime advances |

**Caveat, stated plainly:** this Windows headless Edge runs WebGL on software GL. On several earlier cold browser starts the same page produced a single 0.8–1.4 s long task during initial WebGL shader/texture setup (e.g. 995 ms, 866 ms, 1455 ms in separate runs), while the next load was fast. Steady-state pacing after startup was consistently ~100 fps with 0.2–0.6 ms engine work. The suite records the measured load long tasks and fails only a catastrophic >2 s task; the smoothness budget is asserted on 90 live spinning frames. Do not read the final run's 58–92 ms as a guarantee on every cold start. No real low-end phone or hardware GPU was profiled.

## Accessibility & interaction checks

- A11y audit across 9 pages (home `?intro=0`, 5 worlds, about, London + India chapters): exactly one h1, unique ids, every button/link named, every image has alt, every field labelled, every non-hidden video has an aria-label, `lang`, non-empty title — **0 issues**.
- Overture is a focus-trapped modal with **one** focusable choice; Tab/Shift+Tab stay on it; Enter starts the score; Skip moves focus to the Cast button and un-inerts the page; skip link is the first Tab stop on the normal page.
- Portal is `role="dialog" aria-modal="true"`; header, main and footer are inert; focus moves into the embedded world's h1; Back closes the portal and returns focus to `Cast to …` (and re-enables the control lock).
- Place tabs implement WAI-ARIA arrow/Home/End behaviour and switch the visible hero photo.
- Reduced motion: clouds/overture transition ends immediately, no auto-spin, no pointing tour, no hero/gallery video; Enter still starts music and Cast still opens the world.
- Every form of moving content (globe, stars, video, opening, tour) has a reduced-motion path; music is intentionally exempt because the product contract is “always on”.

## Media QA & licence audit

- **Photography:** 37/37 used images are from Wikimedia Commons with CC0 / CC BY / CC BY-SA / public-domain licences; every file is listed in [assets/images/worlds/CREDITS.md](assets/images/worlds/CREDITS.md) with original title, creator, licence link and file page, and repeated in page captions. QA replacements: India Delhi hero (Vinitsharma98), London Observatory (Jakub Hałun), London rain frame (Sebastiandoe5), Burundi gallery (Ntahonsigaye *À Mvugo*), Ethiopia hero (Thomas Fuhrmann). No visible watermarks/logos/timestamps in shipped heroes or galleries. No generative imagery.
- **Video:** five clips, all CC0 / CC BY-SA 4.0 with creator/licence/source and edit notes in [assets/video/CREDITS.md](assets/video/CREDITS.md), plus gallery captions and hero credit. Rejected: ZDF/Terra X Lalibela (watermark/graphics), Greenwich time-ball (focus, unused), ICC crowd (low-res). Burundi clip is Rumonge on the same lake, not Nyanza-Lac — disclosed.
- **Music:** six real recordings with full title/performers/licence/source in [assets/audio/CREDITS.md](assets/audio/CREDITS.md) and `assets/data/tracks.js`. Caveats: Burundi = cithara (not ingoma); Dubai = Levantine/Egyptian Hijaz medley (not Emirati-specific); London = Holst / US Air National Guard public-domain recording; tracks were selected by metadata, licence and spectrogram/loudness checks and **not auditioned by ear**. Loop edits under CC BY-SA remain under the same licence.
- **Globe:** NASA Blue Marble 2002 public domain (source and caveat in `js/earth-textures.js`, ASSETS and SOURCES); Natural Earth public domain.
- Local markdown link audit: all internal links in README, ASSETS and the three CREDITS files resolve; 29 external further-reading URLs are https-validated and are not loaded at runtime.

## Bugs found & fixed during the round

1. **Cloud seam:** two oversized cloud banks met at a hard vertical clip line on the first screenshots. Added feathered CSS masks to their inner edges; re-screenshotted desktop + mobile — seamless.
2. **Music stopped on world entry:** full page navigation lost the player and autoplay was blocked. Replaced with the iframe world portal; parent keeps the one audio engine, embedded pages proxy music, crossfades continue, Back/URL restored.
3. **Iframe history fought Back:** changing `iframe.src` created child session-history entries; Back moved the iframe without the parent. Switched child navigation to `contentWindow.location.replace`; Back now steps correctly (India → Dubai → India → home) on HTTP and file hash.
4. **Cast stayed disabled after returning:** `lockControls()` disabled Cast for the old full navigation and nothing unlocked it on portal close; focus could not return. Added `unlockControls()` in portal close; focus now returns to Cast and is asserted.
5. **Videos silent and paused:** an earlier string-replace halved `$$` into `$` in `world.js` so `initMedia` returned early. Fixed selector; hero and gallery loops now play in view on desktop and pause when hidden/mobile/reduced.
6. **Missing space in world h1 text:** `<br><em>` produced textContent like “Where the desertkeeps time.” Added whitespace after heading breaks across pages.
7. **Favicon 404 after pushState:** browser re-resolved relative favicon against `/worlds/…`; link now set to an absolute resolved URL at init.
8. **Photo QA:** replaced timestamped/soft India hero, signboard London gallery frame, Burundi duplicate, soft Ethiopia hero; added London rain frame and a fifth gallery slot; updated real captions/credits everywhere.
9. **Nyanza-Lac content:** corrected pin/coords, hero lead, place tabs and menus; removed last Gitega references from index aria-label and docs; added home line to about/CV.
10. **Long-task budget honesty:** initial perf assertion failed on cold software-WebGL compile spikes; suite now records load long tasks transparently and asserts steady-state frame pacing + zero idle redraws instead of claiming an unguaranteed cold-start budget.
11. **Mobile nudge overlap** (earlier in round): nudge moved to bottom on small screens so it no longer covers the hero eyebrow.
12. **Globe shader:** builder fixed `atan2`→`atan` and verified WebGL render; 211 checks passed (builder evidence).

## Screenshots & review set

- `_pipeline/screenshots/` (23 JPEGs, ignored): cloud overture, rod-take, tour-India, home globe, project index, about, all five heroes, both India heroes, block print, India/London/Ethiopia galleries with video frames, Burundi gallery, London weather, buna, mobile clouds/home/Burundi/Ethiopia.
- Committed previews used in README (20): `assets/images/preview/{overture, opening-rod, moon-home, world-burundi, world-india-delhi, world-india-jaipur, world-dubai, world-london, world-ethiopia, gallery-london, gallery-india, gallery-ethiopia, play-block-print, play-buna, play-weather, project-index, mobile-overture, mobile-home, mobile-burundi, mobile-ethiopia}.jpg`.
- Manually inspected: cloud seam before/after, rod-take/cast/tour/end frames, new India/Ethiopia heroes, London 5-frame gallery, legal-size gallery/video cards, mobile cloud curtain and mobile globe/console. No text clipping or horizontal overflow was found in those frames; automated overflow checks cover every page at both viewports.

## Honest limits (not hidden by the pass count)

- **Cold direct links need one tap** for sound (browser autoplay rule); the Enter gesture → portal path never needs a second tap. Supplementary field notebooks are silent.
- **Music is a curated interpretation**, not a claim of representative national music; see the specific Burundi/Dubai/London caveats above. Not auditioned by ear.
- **Burundi video is Rumonge**, same lake ~30 km north, not Nyanza-Lac itself; no open-licensed Nyanza-Lac clip was found.
- India and Ethiopia video loops are vertical phone/drone footage displayed as intentional portrait motion cards; no Delhi hero video was available under a clean licence.
- **No measured performance claim** for the builds; London schematic is labelled “not lab data”, Dubai concept has TBDs, CV has school/date placeholders, Ethiopia has no pinned project.
- Mobile is Chromium emulation (390×844 touch) — no physical iOS/Android/Safari/Firefox run. The globe has a Canvas 2D fallback but is only asserted under WebGL here; fallback was separately verified by the globe builder.
- Headless software-WebGL cold-start long-task variance described above; no real low-end phone profiling.
- External links not crawled; some publishers block bots. Old hidden SVG hero scenes remain in world HTML as non-displayed fallback, adding some page weight (India largest at 79.7 KB); they are not visible and not loaded as images.
- Previews/screenshots were manually reviewed at the listed viewports, not every breakpoint between them; 320 px and very large displays were not re-audited this round.

## Deployment

## Deployment & live smoke (2026-12-26)

- **Commit:** `6b3563e` — *Round 2: cloud-to-cast opening, real 3D globe, real media and always-on scores* (parent `bf193ea`), pushed to `origin/main` (<https://github.com/2GHYT/2GHYT.github.io>). GitHub API confirmed `main` at `6b3563e`; a cache-busted poll of <https://2ghyt.github.io/> showed the new page after **≈36 s** (7 polls × 5 s).
- **Environment:** Playwright 1.66.1 + Edge 159 headless against the real `https://2ghyt.github.io/` over HTTPS (no local server, no route interception).
- **Live desktop journey (1440×900, fresh context):**
  1. Default `/` opens on the cloud curtain: one `[data-enter]` labelled *Enter the night*, 2 cloud banks; click → `MoonlitMusic` `playing: true`, theme `moon`, duration 300.7 s; Skip appears; click Skip.
  2. Home: globe renderer `webgl`, `data-map-ready="true"`, 5 pins, selected Burundi, music now theme `burundi` and still playing, no overflow.
  3. Shore India → Cast: **portal opens**, parent URL becomes `https://2ghyt.github.io/worlds/india.html`, title updates, `portalOpen:true`, music `playing:true` / theme `india` and `currentTime` 3.43 s — the same track started before opening the portal, not a restart. Frame h1 "Every street is a doorway.", hero image `complete`, Jaipur tab switches hero to `india-jaipur-hero.webp`.
  4. India gallery: 4/4 images loaded; Hawa Mahal video `!paused`, `readyState 4`, 720×1280, served from `/assets/video/india-hawa.mp4`.
  5. Pager → Dubai: URL `/worlds/dubai.html`, h1 "Where the desert keeps time.", music `playing:true` theme `dubai`; Dubai hero video `!paused`, `readyState 4`.
  6. History back ×2 → URL `https://2ghyt.github.io/`, portal hidden, selected India, music still `playing:true` theme `india`, Cast re-enabled.
  7. 0 page errors, 0 console errors, 0 HTTP ≥400. Only `net::ERR_ABORTED` entries for the previous video/iframe document when switching worlds (expected from navigation).
- **Live mobile journey (390×844 touch, fresh context):** `/?intro=0` → WebGL globe, 5 shores, 5 visible pins, no horizontal overflow. Nudge tap → music playing. Tap already-selected **Burundi** shore (same-shore tap = Cast) → portal to `/worlds/burundi.html`, h1 "Where every hill has a name.", theme `burundi` playing, default place `nyanza-lac`, hero photo loaded, gallery 4/4 loaded, overflow 0. History back → `/?intro=0`, portal closed, music still playing, Cast enabled. 0 errors / 0 bad responses. No video request is made at this width, by design.
- **Live crawl:** all **12/12** pages returned HTTP 200 with exactly one `h1` and zero console errors or bad responses (`index.html?intro=0`, five worlds, about/CV, five project chapters).
- Local live-smoke artifacts (ignored): `.local/live-01-overture.png`, `live-02-globe.png`, `live-03-world-dubai.png`, `live-04-mobile-home.png`, `live-05-mobile-burundi.png`.

### Live limits at this timestamp

- The live smoke was a single desktop + single mobile Chromium context on this Windows machine; it is not a load test or cross-browser matrix. The last full suite ran locally before push against the same commit; the live smoke re-checked deployment-specific concerns (paths, range media, real fonts, actual Pages routing) and all passed.
- GitHub Pages can lag a few seconds after a later docs-only commit; this deployment section is itself docs-only after the verified app commit.
