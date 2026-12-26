# The Moonlit Route — Jose Bapfinda Fleury

**A line cast across the world.** A cinematic portfolio that opens on clouds parting around a fisher on a crescent moon, lets him take the rod, pull back and cast a glowing line toward Earth, then points at the five countries on his route. It is built around a **real, draggable 3D globe**, **real photography and video** in every world, and **six real recorded scores** that stay on as you travel.

Five lived-in worlds: **Burundi (home: Nyanza-Lac, with Bujumbura)**, **India (New Delhi and Jaipur)**, **Dubai**, **London**, and **Ethiopia**. Each opens with real media, researched field notes, a playable ritual and an honest field notebook.

- **Live site:** <https://2ghyt.github.io/> (GitHub Pages, `main` branch)
- **Repo:** <https://github.com/2GHYT/2GHYT.github.io>
- **Verification:** [VERIFICATION.md](VERIFICATION.md) — 53 passing Playwright journeys (1 mobile-only skip) + 24 static contract checks across desktop 1440×900 and mobile 390×844, on HTTP and `file://`.
- **Credits:** [photography](assets/images/worlds/CREDITS.md) · [music](assets/audio/CREDITS.md) · [video](assets/video/CREDITS.md)

Everything is static HTML, CSS and classic JavaScript: no build step, no framework, no runtime map fetch, no third-party scripts, no trackers, no API keys. Fonts, cartography, the globe texture, photographs, videos and audio ship with the site.

## Preview

| The cloud overture | The cast tour | The living globe |
| --- | --- | --- |
| ![Cloud curtain over the opening title](assets/images/preview/overture.jpg) | ![The fisher's line pointing to India on the 3D globe](assets/images/preview/opening-rod.jpg) | ![The real 3D globe after the tour, Burundi selected](assets/images/preview/moon-home.jpg) |

| Burundi — Nyanza-Lac | India — Delhi | India — Jaipur |
| --- | --- | --- |
| ![Burundi hero: Lake Tanganyika at dusk](assets/images/preview/world-burundi.jpg) | ![India hero: India Gate at sunset](assets/images/preview/world-india-delhi.jpg) | ![India hero: Hawa Mahal at night](assets/images/preview/world-india-jaipur.jpg) |

| Dubai | London | Ethiopia |
| --- | --- | --- |
| ![Dubai hero: skyline at dusk](assets/images/preview/world-dubai.jpg) | ![London hero: Thames sunset](assets/images/preview/world-london.jpg) | ![Ethiopia hero: Bete Giyorgis at sunset, Lalibela](assets/images/preview/world-ethiopia.jpg) |

| London gallery — real rain | India — real footage | Ethiopia — buna footage |
| --- | --- | --- |
| ![Ludgate Hill in the rain gallery frame](assets/images/preview/gallery-london.jpg) | ![Above Hawa Mahal video frame](assets/images/preview/gallery-india.jpg) | ![Ethiopian coffee ceremony video frame](assets/images/preview/gallery-ethiopia.jpg) |

| Block print | Buna | London weather |
| --- | --- | --- |
| ![India's block-print wall](assets/images/preview/play-block-print.jpg) | ![Ethiopia's three-round buna pour](assets/images/preview/play-buna.jpg) | ![London downpour control](assets/images/preview/play-weather.jpg) |

| Project index | Mobile opening | Mobile home |
| --- | --- | --- |
| ![Filterable project ledger](assets/images/preview/project-index.jpg) | ![Cloud overture on a 390 px phone](assets/images/preview/mobile-overture.jpg) | ![Mobile globe and five-shore console](assets/images/preview/mobile-home.jpg) |

More evidence, measured numbers and methodology: [VERIFICATION.md](VERIFICATION.md).

## The experience

1. **Cloud cinema.** The site opens on a painted night sky with two drifting cloud banks. One choice: **Enter the night**. There is no "enter quietly" and no mute — entering starts the recorded score. The clouds part to reveal the moon, the fisher and the line.
2. **The montage.** The fisher takes the rod, pulls back, casts toward Earth. The line lands, a ripple crosses the globe, and a short pointing tour lights Burundi → India → Dubai → London → Ethiopia in turn. It ends on **Burundi / Nyanza-Lac**. `Skip intro` (or Escape) ends it at any point and hands control back.
3. **The globe.** A real 3D orthographic sphere: NASA Blue Marble 2002 texture, Natural Earth geometry, glowing story-country highlights, borders, route arcs and five numbered pins. It auto-rotates gently; drag to turn, scroll/pinch or +/− to zoom, ↺/Home to reset, arrow keys to pan. It pauses on hover, when offscreen and in hidden tabs, and is off under reduced motion. A Canvas 2D vector globe is the fallback.
4. **Cast through the portal.** Pick a shore (or click a glowing country, or press `1`–`5` / `C`). The rod casts, the line draws to the country and the chosen world opens **without unloading the page**: the home score keeps playing and crossfades to that world's track. Browser Back returns to the globe (or to the previous world), with the URL and focus restored.
5. **The worlds.** Each world is a full photographic place, not a template:
   - **Real hero media** — Lake Tanganyika video; India Gate ➜ Hawa Mahal crossfade; Dubai skyline video; Thames sunset; Bete Giyorgis at sunset.
   - **Real places** — two tabbed place panels per world with real photographs; Burundi's first place is **Nyanza-Lac, my home**, and Bujumbura is the city further up the lake. India switches the whole hero between Delhi and Jaipur.
   - **Real galleries** — four photographs per world (London has five), plus a real short **motion** frame: drone above Hawa Mahal, waves on the Thames, an Ethiopian coffee roast.
   - **Researched field notes & sources** with a visible credits/caveat block.
   - **A playable ritual** — ingoma-style drum pads (Burundi), a Sanganeri block-print wall (India), a three-cup gahwa pour (Dubai), adjustable London weather, and a three-round buna coffee ceremony (Ethiopia). All local and original.
   - **A field notebook** — the related engineering build, with honest scope notes. Ethiopia is deliberately an **open notebook**: no project is invented for it.
   - **The recorded score** — loop-ready traditional recording for each world, always on, credited with track, performer, licence and source.
   - **Pager + world rail** — Previous · World Map · Next plus all five worlds; internal world links switch in place, The Moon returns to the home page.
6. **Field notebooks.** India's ultrasonic proximity signal and prototype shelf, Dubai's self-balancing cup-carrier concept, London's Unit 4004 capsule sorter and interactive schematic demo, a software study and a starter template. The origin chapter carries the story, principles and a printable CV (now with Nyanza-Lac named as home).
7. **The index.** A filterable project ledger, a quick-jump palette (`Ctrl/Cmd + K`), an about/method band and a live "explore" console below the globe.

## The five worlds

| # | World | Places | Recorded score | Photography | Motion | Field notebook |
| --- | --- | --- | --- | --- | --- | --- |
| 01 | [Burundi](worlds/burundi.html) | **Nyanza-Lac** · Bujumbura | *Burundi Cithar* — Thomas Ladonne field recording (CC BY-SA 2.5) | Ntahonsigaye; Edouard mhg | Lake Tanganyika at dusk, Rumonge | [origin story, principles & CV](about-burundi.html) |
| 02 | [India](worlds/india.html) | New Delhi · Jaipur | *Haratanaya Sree* — Veena Kinhal, veena (CC0) | Vinitsharma98; SumitAmbekar7; Argenberg; Wander-earth; and others | Above Hawa Mahal | [ultrasonic proximity signal & prototypes](projects/india-chapter.html) |
| 03 | [Dubai](worlds/dubai.html) | Dubai · Al Fahidi | *Hijaz medley* — Maya Alkateb, Maria T., Tiffany S. et al. (CC BY 3.0) | Paul Morgan; Tvisha2; Katiestockell24; and others | Dubai skyline from the road | [self-balancing cup-carrier concept](projects/dubai-chapter.html) |
| 04 | [London](worlds/london.html) | Thames & South Bank · Greenwich | Holst, *Second Suite in F* — 553rd US Air National Guard Band (PD) | Diliff; Dlloyd; Txllxt TxllxT; Jakub Hałun; Sebastiandoe5; and others | Waves on the Thames | [Unit 4004 capsule sorter](projects/london-chapter.html) |
| 05 | [Ethiopia](worlds/ethiopia.html) | Addis Ababa · Lalibela | *David's Harp* — Thomas Ladonne field recording (CC BY-SA 2.5) | Thomas Fuhrmann; Dvermeirre; Bernard Gagnon; Steve Evans; and others | Coffee roast / buna | [open notebook — no build claimed yet](worlds/ethiopia.html#work) |

Six soundtracks in all: the five above plus **Clair de lune** (Debussy / Laurens Goedhart, CC BY 3.0) as the moon theme. Full creator, title, licence and source for every photograph, film clip and track: [photo credits](assets/images/worlds/CREDITS.md) · [music credits](assets/audio/CREDITS.md) · [video credits](assets/video/CREDITS.md). Also: [project index](index.html#work), [software study](projects/software-study.html), [starter template](projects/starter-template.html).

## The score is not an option

- **One recorded score, always on.** Entering from the cloud curtain is the user gesture that starts audio. Home uses *Clair de lune*; selecting a shore or opening a world crossfades to that shore's recording. There is no speaker/mute control in the header, hero, footer or palette — only a non-interactive "Score on" indicator.
- **No stop halfway.** Worlds open inside a full-viewport portal iframe while the parent page keeps the single audio engine. The iframe's own music module detects `?embed=1` and delegates to the parent instead of starting a second player. Pager and world-menu links inside a world are relayed to the parent, which crossfades the track and swaps the frame. Back closes the portal or steps to the previous world without losing playback.
- **Browser autoplay rules are respected.** A cold direct visit to e.g. `worlds/india.html` cannot legally start sound before a gesture; the page shows a single “Tap anywhere for the score” nudge (hidden once playing) and starts on the first pointer/key event. From the home page, the single **Enter the night** button supplies that gesture, so **no second click is needed** to enter a world or move between worlds.
- **Honest gap:** the supplementary field-notebook pages (about/CV, project chapters) are not part of the portal and have no score. The always-on experience covers the home page and all five worlds.
- **Loop-safe.** Tracks are shipped as full loop-ready edits (128 kbps, fades/loudness matched) and loop natively; nothing stops on a timer. The page does not pause music when the tab is hidden.
- **Sourcing.** Real, openly licensed recordings replace the previous generative scores: Carnatic veena, a Burundian cithara field recording, a Levantine/Egyptian Hijaz ensemble, an English Holst march in a public-domain US Air National Guard recording, an Ethiopian harp field recording, and Debussy's *Clair de lune*. They were selected by metadata/licence/spectrogram checks and **not auditioned by ear** here. Dubai's track is traditional Arabic repertoire, not Emirati-specific; Burundi's is cithara, not an ingoma ensemble. These caveats are repeated in the world credit and [music credits](assets/audio/CREDITS.md).

## Quick start

No build step is required.

- **Direct from disk:** open [index.html](index.html) in a modern browser. Photos, videos, the embedded globe texture and MP3s all load over `file://`. The portal uses `#world/<id>` history there and real paths (`/worlds/india.html`) over HTTP.
- **Local server:**
  ```bash
  node _pipeline/serve.mjs       # http://127.0.0.1:4173/
  # or: python -m http.server 4173
  ```
- **Run the checks** (Node 20+; Playwright; installed Edge/Chrome is used automatically, otherwise `npx playwright install chromium`):
  ```bash
  cd _pipeline
  npm install
  npm run test:static
  npm run test:e2e
  npm run screenshots      # regenerate previews in assets/images/preview/
  ```
  Harness details: [_pipeline/tests/README.md](_pipeline/tests/README.md). Config: [_pipeline/playwright.config.mjs](_pipeline/playwright.config.mjs). Evidence: [VERIFICATION.md](VERIFICATION.md).

## Controls & shortcuts

| Action | Mouse / touch | Keyboard |
| --- | --- | --- |
| Enter the night | button (single choice) | Enter / Space when focused |
| Skip the opening montage | `Skip intro →` | Escape |
| Choose a shore | click/tap a shore, a globe pin or a highlighted country | `1`–`5` |
| Cast | `Cast to …`, click a country/pin, or click the selected shore | `C` |
| Turn the globe | drag | arrow keys when the globe has focus |
| Zoom | wheel / pinch / + − buttons | `+` / `−` |
| Reset the view | ↺ | `Home` or `0` |
| World place panels | tabs | ← →, Home / End |
| Leave a world | `The Moon` link, browser Back | Back / browser history |
| Quick jump | search icon in header | `Ctrl/Cmd + K`; Esc closes, arrows move, Enter opens |
| Score | always on — no mute control | — |
| Reduce motion | header `Motion` control | follows OS `prefers-reduced-motion`, remembered |
| Skip to content | first Tab stop | Enter |

Shortcuts are disabled while the curtain/opening is running, in the palette, and while typing in a field. Only the five story countries are interactive on the globe; everything else is labelled geography. A click on a story country or pin selects and casts directly.

## Offline, data & assets

- **`js/map.js` + `js/earth-textures.js`** — the 3D globe. WebGL orthographic sphere; NASA **Blue Marble 2002** (public domain) embedded as a 2048×1024 WebP data URL so there is no runtime fetch; Canvas 2D vector fallback. Reads baked **`assets/data/world-data.js`** (≈56 KB): 121 Natural Earth land shapes, 171 passive borders, five 50 m story-country outlines, 51 editorial labels. No tiles, no API key, no network. Sources in [assets/data/SOURCES.md](assets/data/SOURCES.md).
- **Photography** — 37 real photographs (≈4.3 MB WebP) with visible captions and inline credits. A QA pass replaced four weak images (India Delhi hero, London Observatory, Burundi duplicate, Ethiopia hero) and added a real London rain frame. Full provenance: [photo credits](assets/images/worlds/CREDITS.md).
- **Video** — five muted H.264 loops (≈11.7 MB) for heroes/galleries; lazy, in-view, paused on small screens and reduced motion, poster-backed. Full provenance: [video credits](assets/video/CREDITS.md).
- **Music** — six loop-ready MP3s (≈30.5 MB) in `assets/audio/`; metadata in [`assets/data/tracks.js`](assets/data/tracks.js). Full licences/notes: [music credits](assets/audio/CREDITS.md).
- **Fonts** — self-hosted under [assets/fonts](assets/fonts/) (Cormorant Garamond, Newsreader, Source Sans 3, IBM Plex Mono, Noto script subsets). SIL OFL. No Google Fonts request.
- **Original art** — the fisher, moon, clouds and raindrops remain hand-authored SVG/CSS. Field-notebook plates and the capsule schematic are committed local assets. No AI images, no stock icons, no remote images.
- **No runtime third-party requests.** External links are further reading only.

## Performance, motion & accessibility

- Final measured run (Edge headless, http://127.0.0.1:4173): **923 DOM nodes, 26 resource requests, 1.06 MB decoded** on desktop (**25 / 1.05 MB** mobile). The auto-rotating WebGL globe runs at **100 fps** (rAF sample: p95 frame gap **10.1 ms**, worst 10.2 ms desktop / 10.3 ms mobile), engine average **0.62 ms** desktop / **0.19 ms** mobile per rendered frame. After spin is paused there are **0 idle redraws**. The initial load on the final run had long tasks of **58 + 92 ms** desktop, **61 + 70 ms** mobile.
- **Transparent caveat:** WebGL runs on software GL in this headless environment. Earlier cold loads occasionally produced one large compile task (0.8–1.4 s) before reaching the same steady state. The suite records load long tasks in `_pipeline/test-results/performance-*.json` and asserts steady-state pacing; it does not claim a cold-start budget that the environment cannot guarantee.
- The globe stops its loop when paused, offscreen, hidden or when motion is reduced; the starfield does likewise. Audio deliberately continues in hidden tabs. Video is not fetched/played on ≤760 px screens or under reduced motion.
- One `h1` per page, unique ids, names for every button/link/field, alt text for every image, labels for gallery videos; skip link; visible focus; focus-trapped curtain with one button; modal portal sets header/main/footer inert, focuses the world `h1`, and restores focus to `Cast to …` on Back. Place tabs are WAI-ARIA tabs.
- `prefers-reduced-motion` and the header **Motion** toggle remove the cloud tour, auto-spin, video and non-essential animation while keeping every path usable.

## File map

```
index.html                     Cloud curtain, moon/fisher, real 3D globe, five-shore console, cast tour, portal, index, about, method
worlds/*.html                  Five photographic worlds: place tabs, notes, playable ritual, gallery + video, field notebook, pager, credits
about-burundi.html             Origin (Nyanza-Lac home), principles and printable CV
projects/*.html                Field notebooks: India, Dubai, London, software study, starter template
css/home.css                   Cloud cinema, globe stage/pins, portal, cast console, index
css/worlds.css                 Real-photo heroes/video, place/gallery layouts, play cards, credit blocks
css/story.css, base.css, ...   Shared shell, field-notebook styles
js/odyssey.js                  Opening timeline, rod cast, globe integration, geo tour, world portal + history, index, palette
js/map.js                      Orthographic WebGL globe (Canvas 2D fallback), pins, focus flights, auto-rotation
js/earth-textures.js           Embedded NASA Blue Marble 2002 data URL (public domain)
js/world.js                    Places, playable rituals, video lifecycle, embedded-world link bridge
js/music.js                    Six-track crossfading loop player; embedded proxy; blocked-autoplay nudge hand-off
js/soundscape.js               Small Web Audio interaction effects only (no background score)
js/story-ui.js                 Motion, header, reveal, music indicator/nudge, place-year labels
assets/data/tracks.js          Track metadata, credits, licences, sources
assets/audio/*.mp3             Six loop-ready recorded scores (+ CREDITS.md)
assets/images/worlds/*.webp    37 real photographs (+ CREDITS.md)
assets/video/*.mp4             Five muted loop clips (+ CREDITS.md)
assets/images/preview/*.jpg    Committed README previews (regenerate with _pipeline/capture-screenshots.mjs)
assets/data/world-data.js      Baked Natural Earth geometry (unchanged)
assets/data/SOURCES.md         Data provenance (globe + texture + sources)
_pipeline/                      Test harness + capture script (committed); screenshots/evidence (ignored)
```

## Editing the route

The source of truth for worlds, colours and projects is [js/atlas-data.js](js/atlas-data.js); track data is [assets/data/tracks.js](assets/data/tracks.js); globe geometry is [assets/data/world-data.js](assets/data/world-data.js). To add or change a world:

1. Add a region in `ATLAS.regions` (label, places, accent, pin, `world`, `chapter`, `sound`) and append its id to `regionOrder`.
2. Add its outline to `storyCountries` (and passive borders to `countries`), then add a home shore button, world card and globe pin.
3. Create `worlds/<id>.html` from an existing world: hero photo/video + credit, two place panels, four gallery photos + optional motion card, local sources, music/photo/video credits. Add its track to `tracks.js` and MP3 to `assets/audio/`.
4. Add the world to the World menu, footer, pager/rail metadata and `WORLD_META` in `js/odyssey.js`. Cover video files go in `assets/video/` with a poster WebP.
5. Re-run `npm run test:static`, `npm run test:e2e`, and `npm run screenshots`.

## Honest limits

- **Nyanza-Lac is home.** Burundi's first place panel is Nyanza-Lac in Makamba Province, on the southern shore of Lake Tanganyika; Bujumbura is the second, city context. Gitega is not presented as a home or a place on this route. The Burundi hero video shows nearby Rumonge (same lake, about 30 km north) because no open-licensed Nyanza-Lac clip was found — disclosed in the video credits.
- **Music is a curated impression, not ethnomusicology.** Burundi is cithara (not ingoma drums); Dubai is a Levantine/Egyptian Hijaz medley (not Emirati-specific); London is Holst performed by a US Air National Guard band; the ingoma pulse on the page is a small Web Audio toy. Tracks were not auditioned by ear. Full notes: [music credits](assets/audio/CREDITS.md).
- **Cold direct links need one tap** for the score (browser autoplay policy); the home Enter gesture and the portal avoid that second tap for the normal journey. Supplementary field-note pages are silent.
- **The cultural notes are introductions, not authority**; each world links further reading. Lalibela is framed as a living pilgrimage site; ingoma, Al Sadu, the majlis, Jantar Mantar and others are credited as living heritage.
- **The fisher is an illustrated avatar**, not a portrait. Most worlds use real photos; no photo is claimed as Jose's own unless the caption says so.
- **No measured performance is claimed for any build.** London's schematic is an interactive logic demo labelled “not lab data”; Dubai's concept keeps explicit TBDs; the CV keeps school/date placeholders visible. **Ethiopia has no project pinned** and says so.
- **No hosted CV PDF, email address or 3D model ships.** No AI image stock, no trackers, no ads.
- External source links are further reading; they are not loaded at runtime, and some publishers may block automated clients.
- Modern evergreen browsers; WebGL is needed for the sphere (vector fallback exists). Automated checks use Edge/Chromium on Windows; mobile is emulated at 390×844, not a physical device.
- Video and audio were reviewed by frames/metadata/spectrograms, not by watching every second in real time. Photos were reviewed at full resolution; no generative edits.

## Licence & credits

- Code and original writing/art: © 2026 Jose Bapfinda Fleury, MIT (see [LICENSE](LICENSE)).
- Photographs: [assets/images/worlds/CREDITS.md](assets/images/worlds/CREDITS.md) (CC0 / CC BY / CC BY-SA / public domain; links to every file page and licence).
- Music: [assets/audio/CREDITS.md](assets/audio/CREDITS.md). Video: [assets/video/CREDITS.md](assets/video/CREDITS.md).
- Cartography: [Natural Earth](https://www.naturalearthdata.com/) public domain; land layer via the `coastlines` package (MIT wrapper); story/passive country cuts via ArcGIS community FeatureServer (Natural Earth content).
- Globe texture: NASA Blue Marble 2002, public domain (NASA Goddard Space Flight Center; no NASA endorsement implied).
- Fonts: SIL Open Font License, self-hosted.
- Further reading for each world is listed in its *Field notes, sources & a caveat* block. Built as a hand-made static site: no AI image stock, no trackers, no ads.
