# The Moonlit Route — Jose Bapfinda Fleury

**A line cast across the world.** An interactive portfolio that opens on a fisher sitting on a crescent moon, lets you choose one of five lived-in worlds, and casts a glowing fishing line across a night map of Earth. Where it lands, a whole world opens: Burundi, India (New Delhi and Jaipur), Dubai, London and Ethiopia — each with its own environment, field notes, places, original score and engineering chapter.

- **Live site:** <https://2ghyt.github.io/> (GitHub Pages, `main` branch)
- **Repo:** <https://github.com/2GHYT/2GHYT.github.io>
- **Verification:** [VERIFICATION.md](VERIFICATION.md) — tested on HTTP and `file://`, desktop 1440×900 and mobile 390×844.

Everything is static HTML, CSS and classic JavaScript. No build step, no framework, no runtime map fetch, no third-party scripts, no trackers, no API keys. Fonts, cartography and drawings ship with the site.

## Preview

| The moon & fisher | The overture | A world opens |
| --- | --- | --- |
| ![The Moonlit Route home — moon, fisher, circular earth and five shores](assets/images/preview/moon-home.jpg) | ![Overture title card](assets/images/preview/overture.jpg) | ![India — Jaipur hero](assets/images/preview/world-india-jaipur.jpg) |

| Burundi | Dubai | London | Ethiopia |
| --- | --- | --- | --- |
| ![Burundi world hero](assets/images/preview/world-burundi.jpg) | ![Dubai world hero](assets/images/preview/world-dubai.jpg) | ![London world hero](assets/images/preview/world-london.jpg) | ![Ethiopia world hero](assets/images/preview/world-ethiopia.jpg) |

| Block-print wall | Buna ritual | Project ledger | Mobile |
| --- | --- | --- | --- |
| ![India block-print play](assets/images/preview/play-block-print.jpg) | ![Ethiopia buna pour](assets/images/preview/play-buna.jpg) | ![Filterable project index](assets/images/preview/project-index.jpg) | ![Mobile home](assets/images/preview/mobile-home.jpg) |

More screenshots and measured evidence: [VERIFICATION.md](VERIFICATION.md).

## The experience

1. **The overture.** A cinematic title card asks *Enter with sound* or *Enter quietly*. Sound never autoplays; the choice is yours.
2. **The moon.** A hand-drawn SVG fisher sits on a crescent moon above a circular, pan-and-zoom Canvas earth. A starfield, orbital lines and a shooting star give the scene life without a permanent heavy animation loop.
3. **The cast.** Pick a shore from the bottom console — five visible buttons on every screen size — or click a glowing country on the earth, press `1`–`5`, or use `C`. The rod winds up, the line draws to the country, a hook travels across the earth while the camera flies in, and a departure card carries you into that world.
4. **The worlds.** Each world page opens with its own bespoke full-screen scene: Lake Tanganyika at dawn, Delhi and Jaipur, a desert skyline and Creek wind tower, rain-soaked London, and the Ethiopian highlands. Every world has:
   - **Places on the route** — an accessible tabbed explorer; India switches the whole hero between Delhi and Jaipur.
   - **Field notes** — a short, carefully researched introduction to culture, language, craft and table.
   - **A playable ritual** — ingoma drum pads (Burundi), a Sanganeri block-print wall (India), a three-cup gahwa pour (Dubai), adjustable London weather, and a three-round buna coffee ceremony (Ethiopia). All are original and fully local.
   - **A field notebook** — the related engineering build, with honest scope notes. Ethiopia is deliberately an **open notebook**: no project is invented for it.
   - **Sound** — its own original generative score (tanpura/sitar-inspired, oud/darbuka, rain/piano, krar/kebero, ingoma and a moon theme). Synthesised live with Web Audio; no recordings, no downloads.
   - **Who’s holding the rod** — the verbatim bio and links to the full CV.
   - **Pager + world rail** — `← Previous · World Map · Next →` plus all five worlds, so no one ever gets stranded.
5. **The field notebooks.** Project chapters stay available for the detail: India’s ultrasonic proximity signal and prototype shelf, Dubai’s self-balancing cup-carrier concept, London’s Unit 4004 capsule sorter and interactive schematic demo, and a software study. The origin chapter carries the full story, principles and a **printable CV**.
6. **The index.** A filterable project ledger, a quick-jump palette (`Ctrl/Cmd + K`), and an about/method band live below the hero.

## The five worlds

| # | World | Places | Score (original synthesis) | Field notebook |
| --- | --- | --- | --- | --- |
| 01 | [Burundi](worlds/burundi.html) | Bujumbura · Gitega | ingoma drums, inanga-like plucks, lake air | [origin story, principles & CV](about-burundi.html) |
| 02 | [India](worlds/india.html) | New Delhi · Jaipur | tanpura drone, sitar-like plucks, bansuri, tabla | [ultrasonic proximity signal & prototypes](projects/india-chapter.html) |
| 03 | [Dubai](worlds/dubai.html) | Dubai · Al Fahidi | oud-like plucks, darbuka, warm wind, gahwa pour | [self-balancing cup-carrier concept](projects/dubai-chapter.html) |
| 04 | [London](worlds/london.html) | Thames & South Bank · Greenwich | rain, soft piano, distant bell, river air | [Unit 4004 capsule sorter](projects/london-chapter.html) |
| 05 | [Ethiopia](worlds/ethiopia.html) | Addis Ababa · Lalibela | krar-like plucks, kebero, masenqo-like line, highland air | [open notebook — no build claimed yet](worlds/ethiopia.html#work) |

Also: [project index](index.html#work), [software study](projects/software-study.html), [starter template](projects/starter-template.html).

## Quick start

No build step is required.

- **Direct from disk:** open [index.html](index.html) in a modern browser. It is designed to work over `file://`; audio still needs one click (browser policy).
- **Local server:**
  ```bash
  python -m http.server 4173
  # or: node _pipeline/serve.mjs
  # then open http://127.0.0.1:4173/
  ```
- **Run the checks** (Node 20+; Playwright; an installed Edge/Chrome is used automatically, otherwise run `npx playwright install chromium`):
  ```bash
  cd _pipeline
  npm install
  npm run test:static
  npm run test:e2e
  ```
  The test harness is committed in [_pipeline/tests](_pipeline/tests/README.md), with config in [_pipeline/playwright.config.mjs](_pipeline/playwright.config.mjs). Evidence and numbers are in [VERIFICATION.md](VERIFICATION.md).

## Controls & shortcuts

| Action | Mouse / touch | Keyboard |
| --- | --- | --- |
| Choose a shore | click / tap a shore button; click a highlighted country | `1`–`5` |
| Cast the line | `Cast to …` button, or click the chosen shore again / click a country | `C` |
| Pan the earth | drag inside the circular map | arrows when the map has focus |
| Zoom the earth | wheel / pinch / `+` `−` buttons | `+` / `−` |
| Reset earth | ↺ button | `Home` or `0` |
| Quick jump | search icon in the header | `Ctrl/Cmd + K` (Esc closes, arrows move, Enter opens) |
| Sound | speaker control in the header / hero | button is keyboard-accessible; `aria-pressed` reflects state |
| Reduce motion | header `Motion` control | follows OS `prefers-reduced-motion` by default; your choice is remembered |
| Places (world pages) | tabs | arrow keys, Home/End |
| Skip to content | first Tab stop | Enter |

On the Earth map itself, **only the five story countries are interactive**. Everything else is passive, labelled geography. A click on a story country selects and casts directly.

## Offline, data & assets

- **`assets/data/world-data.js`** — one classic script (≈55 KB minified) assigning `window.WORLD_ATLAS_DATA`: 121 Natural Earth land shapes at 110m, 171 passive country borders at 110m, five detailed story-country outlines at 50m (BDI, IND, ARE, GBR, ETH), plus editorial labels. Attribution: *Made with Natural Earth* (public domain). Exact queries and provenance are in [ASSETS.md](ASSETS.md) and [assets/data/SOURCES.md](assets/data/SOURCES.md).
- **No runtime map data fetch.** [js/map.js](js/map.js) is a dependency-free Canvas 2D Web Mercator renderer: deep-space ocean, star field, graticule, land, passive borders, story paths, route arcs, pins and labels. It repaints only on input/animation; no idle loop.
- **The circular earth** is a clipped flat map, not a WebGL globe and not a tile layer. The camera fits all five story countries into a circle.
- **Original art** — the moon, fisher avatar, five hero scenes and ten place panels are hand-authored inline SVG; no stock photos, no AI image dependencies, no remote images.
- **Fonts — self-hosted** under [assets/fonts](assets/fonts/) (Cormorant Garamond, Newsreader, Source Sans 3, IBM Plex Mono, plus tiny Noto script subsets for Devanagari, Arabic and Ethiopic). OFL licences; no Google Fonts request at runtime.
- **Sound — original generative Web Audio.** Every score is synthesised in the browser. It is an *impression*, not a recording and not a claim of authentic traditional performance. Sound is off until you enable it; it pauses when the tab is hidden and resumes on return.

## Light by design

- No framework, no runtime dependencies, no analytics, no cookies.
- One Canvas map drawn on demand; capped device pixel ratio (≤2); single cheap starfield at ~30 fps, paused offscreen or hidden.
- Casting uses one `requestAnimationFrame` loop for under a second; the rod swing is CSS; the landing ripple is Web Animations.
- Web Audio scheduling uses a short look-ahead and a handful of tiny nodes; loops sleep in hidden tabs.
- Fonts and images are local; plates load lazily; only the active world’s fonts/illustrations load.
- `prefers-reduced-motion` and the header **Motion** toggle remove non-essential animation while keeping every path usable.
- Measured numbers on the verification run are recorded in [VERIFICATION.md](VERIFICATION.md).

## Accessibility

- One `h1` per page, semantic landmarks, skip link, visible focus styles, full keyboard operation.
- Overture is a focus-trapped modal and sets the background inert; closing returns focus to the Cast button.
- Map carries `role="application"`, an explicit instructions label and live status text; selection and cast are announced.
- Place switchers are real WAI-ARIA tabs (arrow keys / Home / End); panels are labelled.
- Every button/link has an accessible name; scripts that change state update `aria-pressed`/`aria-selected`; sound and motion are controls, never forced.
- Colour is paired with text, numbers and icons; all key text meets a readable contrast target on its background.
- Decorative SVG is `aria-hidden`; instructive plates have meaningful alt text.

## File map

```
index.html                     The Moonlit Route: overture, moon, circular earth, five-shore console, world cards, project index, about, method
worlds/*.html                  Five bespoke worlds (place explorer, field notes, playable ritual, field notebook, pager)
about-burundi.html             Origin, principles and printable CV
projects/*.html                Field notebooks: India, Dubai, London, software study, blank starter
css/story.css                  Shared shell: header, world menu, sound/motion, buttons, footer
css/home.css                   Overture, moon scene, earth lens, cast console, world cards, index, about
css/worlds.css                 World hero, place explorer, culture, play, field notebook, about, pager
css/base.css, map.css, ...     Field-notebook styles (kept, with mobile overflow fixes)
js/odyssey.js                  Homepage choreography: overture, stars, map, line, cast, index, palette
js/world.js                    Places, drum pads, block-print wall, three-cup pours, weather
js/map.js                      Offline Canvas earth engine (render-on-demand)
js/soundscape.js               Original generative scores + sound effects
js/story-ui.js                 Motion, sound controls, header, reveal-on-scroll
js/app.js, capsule-sim.js...   Field-notebook interactions; glb-viewer is lazy and inert until a real model exists
assets/data/world-data.js      Baked map data
assets/data/SOURCES.md         Data provenance
assets/fonts/                  Self-hosted fonts + fonts.css
assets/images/                 Editorial plates + favicon
_pipeline/                     Test harness (committed), legacy local generation helpers (ignored), screenshots/evidence (ignored)
```

## Editing the route

The single source of truth for worlds, colours and projects is [js/atlas-data.js](js/atlas-data.js). To add another world:

1. Add a region in `ATLAS.regions` (number, label, places, accent, mapAccent, pin, `world` and `chapter`) and append its id to `regionOrder`.
2. Add its outline to `storyCountries` in `assets/data/world-data.js` (keep passive borders in `countries`).
3. Add a home shore button, a world card and a map entry; create `worlds/<id>.html` from an existing world.
4. Add the world to the World menu, footer, home footer and the pager/rail metadata (currently repeated in generated world HTML).
5. Re-run `npm run test:static` and `npm run test:e2e`.

Project cards and the palette read from `ATLAS.projects`; CV facts live in [about-burundi.html](about-burundi.html).

## Honest limits

- The cultural notes are **introductions, not authority**. They are written with care and cite further reading; cultures are plural and living. No sacred text, ritual object or religious site is used as decorative wallpaper. Lalibela is presented as an active pilgrimage site; Al Sadu, the majlis, ingoma, Jantar Mantar and other traditions are credited as living heritage.
- The fisher is an **illustrated avatar**, not a photograph or a claim of exact likeness.
- The scores are **original Web Audio impressions**, not recordings of traditional music.
- **Ethiopia has no project pinned yet** — that page says so. Nothing is invented to fill it.
- **No measured performance is claimed** for any build. The London schematic is an interactive logic demo labelled “not lab data”; the Dubai concept has explicit TBDs; the CV keeps school/date placeholders visible.
- No real photos, video, hosted CV PDF, email address or 3D model ship with the site. Slots remain quiet.
- External source links are further reading. They are not loaded at runtime; they can be blocked by the publisher for automated clients (some Britannica/UNESCO pages return 403 to bots while opening normally in a browser).
- The experience is meant for modern evergreen browsers. Canvas 2D, CSS custom properties, Web Animations and ES2017-era classic JS are required; reduced-motion and no-JS fallbacks exist for content, not for the cast animation.

## Licence & credits

- Code and original writing/art: © 2026 Jose Bapfinda Fleury, MIT (see [LICENSE](LICENSE)).
- Cartography: [Natural Earth](https://www.naturalearthdata.com/) public domain; land layer via the `coastlines` package (MIT wrapper); story/passive country cuts via ArcGIS community FeatureServer (Natural Earth content).
- Fonts: Cormorant Garamond, Newsreader, Source Sans 3, IBM Plex Mono and Noto script subsets — SIL Open Font License.
- Further reading for each world is listed in that world’s *Field notes, sources & a caveat* block.
- Built as a hand-made static site. No AI image stock, no trackers, no ads.
