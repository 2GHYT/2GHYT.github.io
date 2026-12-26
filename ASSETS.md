# Assets, sources & attribution — The Moonlit Route

Last updated: 2026-12-26. Every runtime asset is local. No runtime request is made for images, fonts, sound or map data.

## Shipped assets & sizes

Source files measured on disk (before server compression; exact bytes may change with edits):

| Group | Files | Size | Notes |
| --- | ---: | ---: | --- |
| HTML (12 pages) | 12 | ≈ 471.5 KB | Includes inline SVG scenes, moon/fisher, place art and content. India is the largest (≈92.8 KB) because of two hero scenes and the 28-cell print sprite. |
| CSS | 9 | ≈ 235.9 KB | `base.css` and `regions.css` support field notebooks; story/home/worlds drive the new experience. |
| Classic JS | 10 | ≈ 222.8 KB | map 51.2, odyssey 40.2, app 33.2, soundscape 27.1, glb-viewer 21.7, world 15.8, capsule-sim 11.1, atlas-data 11.1, story-ui 7.1, transitions 4.3 KB. |
| Baked map data | 1 | ≈ 54.9 KB | `assets/data/world-data.js` minified; 121 land shapes, 171 passive countries, 5 story outlines, 51 labels. |
| Self-hosted fonts | 10 | ≈ 416.3 KB | Only fonts used on a page are downloaded by the browser. |
| Images | 9 | ≈ 49.9 KB | 8 editorial SVG plates (old field-notebook art, 5–8 KB each) + favicon (0.5 KB). No bitmaps, no stock photos. |
| Audio files | 0 | 0 B | All sound is synthesised live in the browser. |

The **first load of the home page** is much smaller than the full repo: HTML + story/home CSS + map/odyssey/soundscape/story-ui/data scripts + the few fonts that are used (≈ 450 KB decoded on the verification run; see [VERIFICATION.md](VERIFICATION.md)). World pages load their own HTML, CSS and fonts; illustrations are inline SVG, so there are no extra image requests. Field-notebook plates are lazy-loaded.

### Fonts (OFL)

From Google Fonts, downloaded and self-hosted under `assets/fonts/`; no runtime request to Google.

| Family | Weights/styles | Used by |
| --- | --- | --- |
| Cormorant Garamond | 500–700 normal + italic | Story display headings, moon/overture, world titles, UI labels |
| Newsreader | 400–500 normal + italic | Field-notebook editorial type, some world display fallbacks |
| Source Sans 3 | 400–600 | Body copy, controls |
| IBM Plex Mono | 400/500 | Labels, coordinates, notes, code |
| Noto Serif Devanagari (tiny subset) | 500 | Hindi script accents (भारत, पधारो सा) |
| Noto Naskh Arabic (tiny subset) | 500 | Arabic script accents (الإمارات, أهلاً وسهلاً) |
| Noto Serif Ethiopic (tiny subset) | 500 | Ethiopic script accents (ኢትዮጵያ, ሰላም, ቡና) |

Font files were subset or Latin-only and deduplicated; the licence for each family is SIL Open Font License 1.1. No font is loaded from a CDN.

## Map data & attribution

Runtime data: [assets/data/world-data.js](data/world-data.js), a classic script setting `window.WORLD_ATLAS_DATA`. Nothing is fetched at runtime.

| Key | Content | Source | Notes |
| --- | --- | --- | --- |
| `land` | Natural Earth `ne_110m_land`: 121 shapes / 122 rings / 2,764 points, portolano encoding | [coastlines land-110m](https://cdn.jsdelivr.net/npm/coastlines@0.0.1-alpha.0/data/land-110m.json) (MIT wrapper, Natural Earth public domain) | Draws all continents and islands. |
| `storyCountries` | 5 detailed outlines: BDI, IND, ARE, GBR, ETH | Natural Earth Admin 0 50m via the ArcGIS community FeatureServer | `maxAllowableOffset=0.15`, `geometryPrecision=2`, WGS84. BDI/ETH are Polygons; GBR/ARE/IND are MultiPolygons. |
| `countries` | 171 passive borders | Natural Earth Admin 0 110m via the ArcGIS community FeatureServer | Excludes the five story countries; `maxAllowableOffset=2`, `geometryPrecision=0`. Drawn faintly for context; not interactive. |
| `labels` | 6 oceans, 6 regions, 39 passive country labels | Hand-curated editorial anchors | No geometry; fade by zoom. |
| `meta` | Format, bounds, sources, notes, counts | — | Includes the Natural Earth attribution. |

**Attribution:** “Made with Natural Earth. Free vector and raster map data @ naturalearthdata.com.”

Exact query URLs and the bake process are kept in [_pipeline/BAKE-WORLD-DATA.md](_pipeline/BAKE-WORLD-DATA.md) in the local workspace and described in [assets/data/SOURCES.md](data/SOURCES.md). The baked data replaced the earlier 4-country/22 KB file with a 5-country, 55 KB minified file that also closes the old “no global borders” gap.

## Original art, copy, sound

- **Moon, fisher avatar and stars:** inline SVG in [index.html](index.html); original illustration, not a stock image or exact portrait.
- **Five hero scenes and ten place panels:** hand-authored inline SVG in [worlds/](worlds/) (and placed via helper data during construction). Motifs are adapted, not copied from copyrighted artwork; no religious iconography, calligraphy or sacred objects are used as wallpaper.
- **Field-notebook plates:** [assets/images/plate-*.svg](assets/images/) — earlier editorial plates reused on the work sections/chapters.
- **Music/sound effects:** no files. [js/soundscape.js](js/soundscape.js) synthesises six original scores plus UI/ritual effects at runtime (AudioContext). They are impressions inspired by instruments and atmosphere, not traditional performances or recordings.
- **Text:** original writing for this build, informed by the further-reading sources listed per world and below. Research briefs and citations were compiled for Burundi, India, UAE, UK and Ethiopia; no text is copied from an external page.

## Further reading (shown in each world’s sources block)

**Burundi:** UNESCO ICH — *Ritual dance of the royal drummers of Burundi*; Britannica — Burundi, Bujumbura, Gitega, Lake Tanganyika.
**India:** UNESCO World Heritage — Jantar Mantar (1338), Jaipur City (1605), Qutb Minar (233); Britannica — Delhi, Jaipur; Delhi Metro Rail Corporation.
**UAE:** UNESCO ICH — *Al Sadu* (00544), *Majlis* (01076); Britannica — Dubai, United Arab Emirates; Visit Dubai — Al Fahidi; SMCCU.
**UK:** UNESCO World Heritage — Maritime Greenwich (795); Royal Museums Greenwich; Transport for London; London Transport Museum; Britannica — London; Tower Hamlets Council.
**Ethiopia:** UNESCO World Heritage — Lalibela (18); UNESCO ICH — Ethiopia; Britannica — Ethiopia, Addis Ababa, Lalibela, Ethiopian calendar.

Some publishers (notably Britannica and UNESCO World Heritage) return HTTP 403 to automated agents while opening normally in a browser; links are provided for people to read, not loaded by the site. Facts that could not be verified were left out or worded cautiously. These are introductions, not a final word on any living culture.

## Legacy / references

- `assets/data/regions-detail.json` — older regional cuts; **not loaded** at runtime; kept only as reference.
- `assets/images/plate-burundi-route.svg` — the original four-stop route plate. The about page labels it as such; Ethiopia appears as world 05 in the new route cards.
- `_pipeline/` — local generation/test helpers; not part of the published page payload (only test config/specs are kept in the repo for transparency).
- Deleted from earlier builds: `index_2.html`, ES-module scripts, runtime CDN topology fetch, old WebGL globe, `world-lite.json`.
- No external model (.glb) or photographs are included; the Dubai viewer slot is intentionally inert until a real model exists.

## Verification

See [VERIFICATION.md](VERIFICATION.md) for the run date, commands, PASS/FAIL table, browser/viewport matrix, measured sizes and performance numbers, screenshots, and bugs found/fixed. This file is intentionally evidence-first: an unrun test is never described as passing.
