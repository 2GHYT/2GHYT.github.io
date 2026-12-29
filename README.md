# The Moonlit Route — Jose Bapfinda Fleury

**From orbit to the place you call home.** A globe-first portfolio: the site opens in space on a living, centred Earth. Revolve it, zoom into it like a map, and choose a shore — the camera flies down through cloud toward the country, the land opens underneath, and the page arrives. No moon, no fisher, no rod, no cast: that opening is gone.

Five worlds in one deliberate order: **Burundi → India → UAE → Ethiopia → UK**. **Burundi is About me + CV**; the other four worlds hold the projects. Everything is local static HTML, CSS and classic JavaScript — real photography, six muted films, five recorded scores for six themes, a real draggable 3D globe, no build step, no framework, no trackers, no API keys, no runtime third-party request.

- **Live site:** <https://2ghyt.github.io/> (GitHub Pages, `main` branch)
- **Repo:** <https://github.com/2GHYT/2GHYT.github.io>
- **Verification:** [VERIFICATION.md](VERIFICATION.md) — full desktop and mobile Playwright suite, static contracts, offline checks and live-deployment evidence.
- **Credits:** [photography](assets/images/worlds/CREDITS.md) · [music](assets/audio/CREDITS.md) · [video](assets/video/CREDITS.md)

## Preview

All previews below are regenerated from the current build by `node _pipeline/capture-screenshots.mjs`; see [assets/images/preview](assets/images/preview).

| The globe entry — live WebGL Earth | Zooming through the clouds | Land opens beneath |
| --- | --- | --- |
| ![The globe-first entry: a centred 3D Earth in space with five world shores below](assets/images/preview/entry-globe.jpg) | ![The zoom transition: a cloud layer rushing over the chosen country](assets/images/preview/entry-clouds.jpg) | ![The land-reveal stage: real land opening under the cloud overlay](assets/images/preview/entry-land.jpg) |

| Burundi — About + CV | The printable CV (draft placeholders visible) | India — Signals that read the room |
| --- | --- | --- |
| ![Burundi world hero: Lake Tanganyika shore at dusk](assets/images/preview/world-burundi.jpg) | ![Burundi CV sheet with print button and education placeholders](assets/images/preview/portfolio-cv.jpg) | ![India world hero: India Gate at sunset](assets/images/preview/world-india.jpg) |

| India — Pinmap before prose, code viewer | UAE — Systems before spectacle | Ethiopia — Small software, deliberately built |
| --- | --- | --- |
| ![India build flow with pinout table and tabbed code viewer](assets/images/preview/portfolio-india-code.jpg) | ![UAE world hero: Dubai skyline at dusk](assets/images/preview/world-dubai.jpg) | ![Ethiopia world hero: Bete Giyorgis at sunset, Lalibela](assets/images/preview/world-ethiopia.jpg) |

| UK — Quiet precision, moving parts | Unit 4004 — capsule-sorter simulator | Home — the route's project ledger |
| --- | --- | --- |
| ![UK world hero: London and the Thames](assets/images/preview/world-london.jpg) | ![The interactive capsule-sorter schematic demo labelled not lab data](assets/images/preview/portfolio-london-sim.jpg) | ![The filterable project ledger below the globe entry](assets/images/preview/home-ledger.jpg) |

| Mobile — the globe entry | Mobile — Burundi hero | Mobile — CV |
| --- | --- | --- |
| ![The globe entry on a 390 px phone with a one-row shore dock](assets/images/preview/mobile-entry.jpg) | ![Burundi hero on a 390 px phone](assets/images/preview/mobile-burundi.jpg) | ![The CV section on a 390 px phone](assets/images/preview/mobile-cv.jpg) |

More evidence, measured numbers and methodology: [VERIFICATION.md](VERIFICATION.md).

## The globe entry

- **Space, with Earth in the middle.** A starfield, a sun glow and a nebula sit behind **a real WebGL globe** centred on the page: a 4096×2048 NASA Blue Marble 2002 texture plus an original procedural cloud map embedded as data URLs, Natural Earth coastlines and borders baked locally, five glowing story-country highlights and five numbered pins. A Canvas 2D vector globe is the fallback if WebGL cannot start. There is no moon illustration, fisher avatar, fishing rod, line, cast button, cloud curtain or “Enter the night” gate any more.
- **Google-Earth-like movement, built locally.** Drag to revolve (with inertia), scroll or pinch to zoom around the cursor from **0.70× to 5.0×** (0.70–4.2 on small stages), use the +/− buttons, **double-click/tap** to fly ×2.1 to the clicked geography, **Shift+drag or right-drag** to pan, two-finger pinch to zoom and pan from the midpoint, and arrow keys when the globe has focus. Reset (↺) returns to 20°E, 12°N, zoom 1. The globe spins gently until touched or hovered, and on hover, offscreen, hidden or reduced motion it stops.
- **Choosing a place.** Five shore buttons in order — Burundi, India, UAE, Ethiopia, UK — sit below the globe, alongside the five pins. A click/tap on a shore, a pin or a highlighted country (or keys `1`–`5`, or “Start at home”) begins the descent. **Start at home** flies to Burundi.
- **The zoom-in.** The camera flies to the chosen country (1,500 ms). Over it, an original three-stage transition plays: **clouds** rush in, **land** opens beneath them (the real hero photograph fading up through a soft satellite-land overlay), then the world page takes over inside the portal. Desktop and phone both run the sequence; Escape or the **Cancel** button stops it and restores the globe. Under `prefers-reduced-motion` the overlay and flight are skipped and the page opens directly.
- **The portal.** The world opens in a full-viewport frame **without unloading the home page**: the single music engine keeps running and crossfades to that world's track, the URL becomes `/worlds/<id>.html` (plus any `#work`/`#cv` hash) over HTTP, and browser Back closes the portal and resets the globe. Deep links and home-page project cards fly through the same zoom; a card for `#work` lands on that section. From disk (`file://`) history uses `#world/<id>` with the same behaviour.
- **Reference, not footage.** The user pointed to [“Earth Zoom In Realistic Clouds With Alpha Matte”](https://www.youtube.com/watch?v=PeY9pWJ2Mbk) (iTouch Digital Media) as inspiration for the feeling of entering a portfolio from space. **No frames, alpha matte, music or other content from that video are used.** The cloud rush, land reveal and starfield are original CSS/Canvas/JS built for this site over our own credited photography.
- **No Google Maps or Google Earth code, tiles or API.** The brief said “maybe use the Google map”; the globe remains our own local WebGL engine so the site stays static, keyless, private and fully offline. It borrows familiar map gestures, not Google data or branding.

## The five worlds

Each world is a full portfolio page: real hero media and photography, its project or CV, a gallery with captions and licences, and a visible credit block. There are no separate country mascot intros. The old standalone `about-burundi.html` and the whole `projects/` folder were removed; their content lives inside the worlds.

| # | World | What lives there | Hero film | Recorded score | Gallery |
| --- | --- | --- | --- | --- | --- |
| 01 | **[Burundi](worlds/burundi.html)** — *Begin where the route begins.* | **About me + CV.** Nyanza-Lac home, the route in one breath, three working principles, a full printable CV (A4 print styles, draft placeholders shown), selected builds and next goal | `burundi-hero.mp4` — *Cinematic Travel Video - Burundi - Africa*, Jean-Baptiste Ponzo (YouTube, owner-directed) | **Iwacu** — Poyo Niko (YouTube, owner-directed); shared with the entry theme | 4 photographs + hero |
| 02 | **[India](worlds/india.html)** — *Signals that read the room.* | **Ultrasonic proximity traffic light:** 6-row pinout table, 4-step build flow, 3-tab code viewer with copy, and four prototypes (traffic light, joystick PWM LEDs, joystick servo, LCD millis timer) | `india-hero.mp4` — *Welcome to India ! [CINEMATIC TRAVEL FILM]*, Hugo Moussy (YouTube, owner-directed) | **No Lyric No Noise Just Peace — Indian Classical Instrumental Fusion, Part 28** — Divine Rhythms Ai3 (YouTube, owner-directed) | 5 photographs + hero; Hawa Mahal drone film |
| 03 | **[UAE](worlds/dubai.html)** — *Systems before spectacle.* | **Self-balancing cup-carrier concept:** the brief, three subsystems, mechanical/control/observability tables, explicit TBDs and a clearly marked slot awaiting the real 3D model | `dubai-hero.mp4` — Dubai skyline, Pradana Aumars (CC BY-SA 4.0) | **United Arab Emirates — Oud (Traditional Music)** — Vagrant Verse Licensing (YouTube, owner-directed) | 4 photographs + hero |
| 04 | **[Ethiopia](worlds/ethiopia.html)** — *Small software, deliberately built.* | **Software study in two tracks:** a Python CLI (commands, service, store, types) and a Godot 2D loop (idle, run, jump, fall), each with a tabbed code viewer; repository/playable links remain honestly marked in progress/planned | `ethiopia-coffee.mp4` — Ethiopian coffee ceremony (Wikimedia Commons) | **Best of Beset Ethiopian classical music** — Derash Commission Agent (YouTube, owner-directed) | 4 photographs + hero; coffee film |
| 05 | **[UK / London](worlds/london.html)** — *Quiet precision, moving parts.* | **“I'm based in London now.”** **Unit 4004 — AI-driven quality-control capsule sorter:** feed → scan → gate → bin, three plates, 6-row metric BOM, and an interactive capsule-simulator schematic demo (not lab data) | `london-waves.mp4` — waves on the Thames (Wikimedia Commons) | **British Countryside — Traditional UK Folk Instrumental Music for Relaxing** — NOAVRATONE (YouTube, owner-directed) | 5 photographs + hero; Thames film |

The route order is kept everywhere: region data, home shore dock, globe pins, world menu, pager, home world cards, project ledger and footer. **UK is last because that is where Jose lives now.**

The home page below the entry remains the route index: five world cards, the filterable project ledger (`#work`), about/method and credits. The project ledger links to the project sections now inside the worlds (India, UAE, Ethiopia, UK), not to deleted pages. There is no starter template.

## Media: what was chosen, and its rights

All media are downloaded, edited and shipped locally in `assets/`; no YouTube iframe, stream, remote image or runtime fetch is used.

### The quiet score — five recordings, six themes

| Theme | File | Recording | Source | Volume |
| --- | --- | --- | --- | --- |
| `moon` (entry) + `burundi` | `iwacu.mp3` | **Iwacu** — Poyo Niko, Burundi traditional instrumental | [YouTube fJXvN0RL7qw](https://www.youtube.com/watch?v=fJXvN0RL7qw) | 0.28 |
| `india` | `india-classical.mp3` | **No Lyric No Noise Just Peace — Indian Classical Instrumental Fusion, Part 28** — Divine Rhythms Ai3 | [YouTube CnVKrQdCzNc](https://www.youtube.com/watch?v=CnVKrQdCzNc) | 0.26 |
| `dubai` | `uae-oud.mp3` | **United Arab Emirates — Oud (Traditional Music)** — Vagrant Verse Licensing | [YouTube gvrbMN6aifM](https://www.youtube.com/watch?v=gvrbMN6aifM) | 0.28 |
| `ethiopia` | `ethiopia-beset.mp3` | **Best of Beset Ethiopian classical music** — Derash Commission Agent | [YouTube CaBHVdhZ9ng](https://www.youtube.com/watch?v=CaBHVdhZ9ng) | 0.28 |
| `london` | `uk-countryside.mp3` | **British Countryside — Traditional UK Folk Instrumental Music for Relaxing** — NOAVRATONE | [YouTube 9ZKb3DyOICI](https://www.youtube.com/watch?v=9ZKb3DyOICI) | 0.26 |

All five were supplied or chosen by the site owner from YouTube (the owner named the Burundi, entry, India, Ethiopia links and asked for suitable UAE/UK music; the UAE oud and British countryside tracks were selected for those worlds). They are edited to 90–120 s loop-ready MP3s: 44.1 kHz stereo, 128 kbps CBR, 2 s fade-in, 2.5 s fade-out, two-pass loudness-matched to ≈ −18 LUFS integrated. The old Round 2 open-licence tracks were removed.

**Quiet by design.** The selection and mastering were done specifically so the music sits under the page “like background music”: −18 LUFS masters, per-theme gain 0.26–0.28, and a hard **0.27 cap in `js/music.js`**. There is no mute or stop control — the score is part of the atmosphere and is always on once the browser permits audio. The entry hint says “sound starts on first touch”; a cold direct world visit shows a small one-tap nudge if autoplay is blocked.

**Rights caveat.** These recordings are **not open-licence assets**. They are used from YouTube at the owner's direction; copyright remains with each creator and uploader. The “No Copyright” wording in the UK uploader's title is the uploader's own claim and was not verified as a licence. Confirm reuse and redistribution permission with the rights holders before redistributing. Every track also carries its source, credit and this caveat in `assets/data/tracks.js` and the world credit blocks; full detail in [assets/audio/CREDITS.md](assets/audio/CREDITS.md).

**Honest limits.** Music was selected and checked by metadata, spectrograms and loudness measurements; it was **not auditioned by ear** in this environment. The UAE oud is used as an oud piece for the UAE world (the uploader presents it as Emirati traditional music; the exact performance/provenance was not independently verified). India's piece is a modern instrumental fusion track, not a classical recording proper, despite its title.

### Six silent films

| World | File | Source | Creator | Rights | Edit |
| --- | --- | --- | --- | --- | --- |
| Burundi | `burundi-hero.mp4` | [YouTube G_MzoSPMi08](https://www.youtube.com/watch?v=G_MzoSPMi08) | Jean-Baptiste Ponzo | Owner-directed YouTube, **not open licence** | 13.32 s from 81.64–94.96 s, 1280×720, letterbox cropped to 16:9, no audio |
| India | `india-hero.mp4` | [YouTube 35npVaFGHMY](https://www.youtube.com/watch?v=35npVaFGHMY) | Hugo Moussy | Owner-directed YouTube, **not open licence** | 14.24 s from 166.96–181.20 s, 1600×900, no audio |
| UAE | `dubai-hero.mp4` | [Wikimedia: Dubai skyline 2013](https://commons.wikimedia.org/wiki/File:Dubai_skyline_2013.webm) | Pradana Aumars | CC BY-SA 4.0 | 14.3 s, 1600×900, no audio |
| India gallery | `india-hawa.mp4` | [Wikimedia: Top view of Hawa Mahal Jaipur](https://commons.wikimedia.org/wiki/File:Top_view_of_Hawa_Mahal_Jaipur.webm) | Baap8969 | CC0 1.0 | 10 s vertical, 720×1280, no audio |
| Ethiopia gallery | `ethiopia-coffee.mp4` | [Wikimedia: Traditional Ethiopian Coffee Roasting Ceremony](https://commons.wikimedia.org/wiki/File:Traditional_Ethiopian_Coffee_Roasting_Ceremony.webm) | Keria T | CC BY-SA 4.0 | 12 s vertical, 576×1024, no audio |
| UK gallery | `london-waves.mp4` | [Wikimedia: Waves on the Thames](https://commons.wikimedia.org/wiki/File:Waves_on_the_Thames.webm) | Secretlondon | CC BY-SA 4.0 | 12 s, 960×540, no audio |

Full source URLs, creators, licences and edit notes: [assets/video/CREDITS.md](assets/video/CREDITS.md). **Caveat:** the Burundi film is a Burundian lakeshore and hillside (not verified as Nyanza-Lac itself); its chosen window includes the lake, a lakeshore village and a sunset over the water. The India window was chosen to avoid title cards and watermarks. Both were cropped/scaled as above; no colour grading or generative edits. Videos are muted, lazy, in-view and poster-backed, and paused on small screens or under reduced motion.

### 29 photographs

29 open-licensed photographs from Wikimedia Commons (CC0 / CC BY / CC BY-SA / public domain), resized and re-encoded to WebP: 5 heroes, 22 gallery frames and 2 video posters. Every hero and gallery frame carries a visible caption with creator, licence and source link. Full table: [assets/images/worlds/CREDITS.md](assets/images/worlds/CREDITS.md). CC BY-SA derivatives remain under their original licences.

The eight old place-panel photographs, the 20 old Round 2 README previews and the old route illustration were removed; README previews were regenerated from the current build.

## Quick start

No build step is required.

- **Direct from disk:** open [index.html](index.html) in a modern browser. Photos, videos, the embedded globe texture and MP3s load over `file://`; the portal uses `#world/<id>` history there and real paths over HTTP.
- **Local server:**
  `	ext
  node _pipeline/serve.mjs       # http://127.0.0.1:4173/
  `
- **Run the checks** (Node 20+; Playwright with installed Edge/Chrome, otherwise `npx playwright install chromium`):
  `	ext
  cd _pipeline
  npm install
  npm run test:static
  npm run test:e2e
  npm run screenshots      # regenerate previews in assets/images/preview/
  `
  Harness details: [_pipeline/tests/README.md](_pipeline/tests/README.md). Config: [_pipeline/playwright.config.mjs](_pipeline/playwright.config.mjs). Evidence: [VERIFICATION.md](VERIFICATION.md).

## Controls & shortcuts

| Action | Mouse / touch | Keyboard |
| --- | --- | --- |
| Revolve the globe | drag | Arrow keys when the globe has focus |
| Zoom | scroll / pinch at the cursor, + / − buttons | `+` / `−` when the globe has focus; `1`–`5` fly straight to a world |
| Pan the view | Shift+drag or right-button drag; two-finger pinch midpoint | — |
| Fly to clicked geography | double-click / double-tap (×2.1) | — |
| Reset the globe | ↺ button | `Home` or `0` when the globe has focus |
| Choose a world / start | shore button, numbered pin, highlighted country, “Start at home” | `1`–`5` (Burundi, India, UAE, Ethiopia, UK); Enter/Space on a focused pin |
| Cancel the zoom-in | Cancel button | Escape |
| World menu / pager | click/tap | Tab + Enter |
| Leave a world | Back to the globe, browser Back | browser history |
| Quick jump | search icon in the header | `Ctrl/Cmd + K`; Esc closes, arrows move, Enter opens |
| Print the CV | Print CV button on Burundi | browser print (A4, CV only) |
| Score | always on — no mute control | — |
| Reduce motion | header Motion control | follows OS `prefers-reduced-motion`, remembered |
| Skip to content | first Tab stop | Enter |

Shortcuts are ignored while typing in a field, while the palette is open, while zooming and after a portal is open. Only the five story countries are interactive; the rest is labelled geography. The world page's own links are relayed through the portal so the audio engine and history stay consistent.

## Offline, data & assets

- **Globe engine — `js/map.js` v3.0.0-globe + `js/earth-textures.js`.** Local WebGL orthographic sphere with cursor-anchored zoom (0.70–5×), inertia, pan, double-click flight, pinch, auto-rotation that tapers with zoom, and `flyToRegion(id, {zoom, duration})`; Canvas 2D vector fallback. NASA **Blue Marble 2002** (public domain) is embedded as a WebP data URL; no runtime fetch. Reads baked **`assets/data/world-data.js`**: 121 Natural Earth land shapes, 171 passive borders, five 50 m story-country outlines and 51 labels. The engine draws its own drifting procedural clouds (no third-party licence, no fetch) and fades them back at deep zoom. No tiles, no API key, no network. Sources: [assets/data/SOURCES.md](assets/data/SOURCES.md); bake notes: [_pipeline/BAKE-WORLD-DATA.md](_pipeline/BAKE-WORLD-DATA.md).
- **Photography** — 29 real WebP photographs (≈3.4 MB). Provenance: [photo credits](assets/images/worlds/CREDITS.md).
- **Video** — six muted H.264 loops (≈15.9 MB), two edited from owner-directed YouTube films and four open-licensed Wikimedia clips. Provenance: [video credits](assets/video/CREDITS.md).
- **Music** — five loop-ready MP3s for six themes (≈7.9 MB; see ASSETS.md for measured sizes) in `assets/audio/`; metadata in [assets/data/tracks.js](assets/data/tracks.js). Provenance: [music credits](assets/audio/CREDITS.md).
- **Fonts** — self-hosted under [assets/fonts](assets/fonts/) (Cormorant Garamond, Newsreader, Source Sans 3, IBM Plex Mono, Noto script subsets), SIL OFL. No Google Fonts request.
- **Original art** — the entry space scene, sun, starfield, clouds, land overlay and UI are hand-authored CSS/Canvas/JS; the globe texture is NASA; the field-notebook plates and capsule schematic are committed local SVG assets. No AI images, no stock icons, no remote images.
- **No runtime third-party requests.** External links are further reading only.

## Performance, motion & accessibility

- The performance spec measures the new entry and India portal on each run and writes `_pipeline/test-results/performance-*.json`: DOM size, resource count/decoded weight, initial globe render cost, auto-rotate frame pacing, idle redraws after pausing and load long tasks. See [VERIFICATION.md](VERIFICATION.md) for the measured values from the final run and the honest software-WebGL caveat.
- The globe loop stops when paused, offscreen, hidden or under reduced motion; the starfield does likewise. Audio deliberately continues in hidden tabs. Video is not played on ≤760 px screens or under reduced motion.
- One `h1` per page, unique ids, names for every button/link/field, alt text for images, captions for gallery videos; skip link; visible focus; the zoom overlay exposes a labelled Cancel button and moves focus to it; the portal sets the background inert, focuses the world `h1` (outline suppressed only for programmatic `tabindex="-1"` targets) and returns focus to the trigger on Back. The old overture focus trap is no longer reachable.
- `prefers-reduced-motion` and the header **Motion** toggle remove entry arrival animation, auto-spin, video and non-essential motion; under reduced motion the zoom goes straight to the page. Every path stays usable.

## File map

`	ext
index.html                     Space scene, centred 3D globe, five-shore dock, zoom-in layer, portal, world cards, project ledger, about/method
worlds/burundi.html            About me, principles, printable CV, Nyanza-Lac, gallery, lake film, Iwacu
worlds/india.html              Ultrasonic proximity traffic light: pinout, flow, code viewer, prototypes, hero + Hawa films
worlds/dubai.html              Self-balancing cup-carrier concept: architecture, constraints, observability, TBDs
worlds/ethiopia.html           Software study: Python CLI + Godot 2D code viewers, coffee film, honest in-progress links
worlds/london.html             Now based in London; Unit 4004 capsule sorter: plates, BOM, interactive capsule sim
css/entry.css                  Globe-first entry: space, centred globe, dock, cloud/land zoom, responsive
css/portfolio.css              World portfolio blocks: About/CV, principles, tables, code viewer, prototypes, plates, CTA, credits, A4 print
css/home.css                   Home shell, world cards, project ledger, palette, portal, music nudge
css/worlds.css                 Real-photo heroes, gallery, video cards, credit blocks, world menu/pager/rail
css/story.css                  Shared family styles, skip link, fonts, focus and reveal helpers
js/odyssey.js                  Globe entry + zoom sequence, entry docking, portal + history, project ledger, palette; legacy dead functions remain
js/map.js                      Local WebGL globe v3.0.0-globe: orbit, zoom, pan, flights, pins, labels, Canvas 2D fallback
js/earth-textures.js           Embedded NASA Blue Marble 2002 data URL
js/portfolio.js                World code tabs, copy-to-clipboard, CV print button
js/world.js                    Gallery/video lifecycle, world links, embedded music proxy and scroll-to-section bridge
js/music.js                    Five-file / six-theme crossfading loop player, 0.27 cap, embedded proxy, nudge
js/capsule-sim.js              Interactive capsule-sorter logic demo on the London page
js/soundscape.js               Small Web Audio interaction effects only (no background score)
js/story-ui.js                 Motion control, header, reveal, score indicator/nudge
js/atlas-data.js               Source of truth for order, labels, colours, chapters and projects
assets/data/tracks.js          Track metadata, credits, sources, volumes
assets/audio/*.mp3             Five loop-ready recordings (+ CREDITS.md)
assets/images/worlds/*.webp    29 credited photographs (+ CREDITS.md)
assets/video/*.mp4             Six muted loops (+ CREDITS.md)
assets/images/preview/*.jpg    Committed README previews (regenerate with _pipeline/capture-screenshots.mjs)
assets/data/world-data.js      Baked Natural Earth geometry (unchanged)
assets/data/SOURCES.md         Data provenance (globe + texture + sources)
_pipeline/                     Test harness + capture script (committed); screenshots/evidence (ignored)
`

## Editing the route

The source of truth for order, labels, colours and project links is [js/atlas-data.js](js/atlas-data.js); track data is [assets/data/tracks.js](assets/data/tracks.js); globe geometry is [assets/data/world-data.js](assets/data/world-data.js). The world pages are committed generated HTML; the generator used this round is kept only locally in `.local/round3-build/` (ignored) and is not required to edit or deploy the site.

To add or change a world:

1. Add a region in `ATLAS.regions` (label, places, accent, pin, `world`, `chapter`, `sound`) and append its id to `regionOrder`. Update `WORLD_META`, `ZOOM_INFO` and the dock/pin/home markup in `index.html` and `js/odyssey.js`.
2. Add its outline to `storyCountries` (and passive borders to `countries`), then add its home shore button, pin, world card and project-ledger links.
3. Create `worlds/<id>.html` from an existing world: hero photo/video + credit, portfolio sections, gallery, field-notebook work, and the music/photo/video credit block. Add its track to `tracks.js` and MP3 to `assets/audio/`.
4. Add the world to the World menu, footer, pager/rail metadata. Cover video files go in `assets/video/` with a committed poster WebP and credits in all three CREDITS files.
5. Re-run `npm run test:static`, `npm run test:e2e` and `npm run screenshots`.

## Honest limits

- **Nyanza-Lac is home.** Burundi's page names Nyanza-Lac (Makamba Province, Lake Tanganyika shore) as home; the old place panels and any mention of Gitega as a home or stop were removed. The Burundi film is a credited lakeshore film, not verified as Nyanza-Lac itself.
- **No Google Maps / Google Earth tiles, API or branding.** The map feel is our own local globe; it does not show street-level or satellite-in-motion imagery, and the zoom-in’s “land” is the world’s real hero photograph under a local cloud/land overlay, not a live aerial descent.
- **The reference video is inspiration only.** No footage, alpha matte or audio from “Earth Zoom In Realistic Clouds With Alpha Matte” was reused; see above.
- **YouTube media are not open-licensed.** Burundi + India hero films and all five music recordings are used at the owner’s direction. Rights stay with their creators; the UK track’s “No Copyright” title is unverified. Confirm permission before redistribution. Sources, edit ranges and caveats are in the three CREDITS files.
- **Media were not watched or heard end-to-end.** Videos were chosen and checked by frame inspection/contact sheets (visual only); audio by metadata, spectrograms and loudness measurements, not by ear. The Burundi and India clips are silent excerpts; no audio from the source films is used.
- **Projects are honest concepts/studies, not measured products.** No measured performance is claimed for any build; the CV keeps school, dates and grade placeholders visible and says so; UAE keeps explicit TBDs and a marked 3D-model placeholder; Ethiopia’s repo/playable links are marked in progress or planned; the London simulator is a logic demo labelled not lab data. There is no starter template and no invented Ethiopia project.
- **No hosted CV PDF, email address or 3D model ships.** CV printing uses the browser’s A4 print dialog; the CV is a draft with visible placeholders.
- **Cold browsed visits need one first touch** for sound under browser autoplay rules; the entry hint and world nudge explain this. The Playwright test browser is permitted to autoplay, so the suite accepts either “blocked + nudge” or “already playing” rather than pretending every environment behaves the same.
- **Assistant-legacy code remains in `js/odyssey.js` and `css/home.css`.** Dead moon/fisher/rod functions and styles were left in place this round after their markup was removed; they are unreachable (the static check verifies no old opening hooks or visible text) and can be pruned in a cleanup pass. No website page contains the old opening.
- **Accessibility and keyboard flows are tested**, but only in Edge/Chromium on Windows, with mobile emulated at 390×844 — not on a physical phone, Safari or Firefox. WebGL may be unavailable on some older devices; the Canvas 2D fallback is tested for presence, not visually across every browser.
- **WebGL performance runs on software GL in this headless environment.** Steady-state pacing is asserted; cold-start compile times vary. See VERIFICATION.md for measured numbers and caveats.
- **External source links are further reading only**; they are not loaded at runtime, and some publishers may block automated clients.

## Licence & credits

- Code and original writing/art: © 2026 Jose Bapfinda Fleury, MIT (see [LICENSE](LICENSE)).
- Photographs: [assets/images/worlds/CREDITS.md](assets/images/worlds/CREDITS.md) (CC0 / CC BY / CC BY-SA / public domain; links to every file page and licence).
- Music: [assets/audio/CREDITS.md](assets/audio/CREDITS.md). Video: [assets/video/CREDITS.md](assets/video/CREDITS.md). **Audio and two hero videos are owner-directed YouTube media, not open licences.**
- Cartography: [Natural Earth](https://www.naturalearthdata.com/) public domain; land layer via the `coastlines` package (MIT wrapper); story/passive country cuts via ArcGIS community FeatureServer (Natural Earth content).
- Globe texture: NASA Blue Marble 2002, public domain (NASA Goddard Space Flight Center; no NASA endorsement implied).
- Fonts: SIL Open Font License, self-hosted.
- Further reading for each world is listed in its credits block. Built as a hand-made static site: no AI image stock, no trackers, no ads.
