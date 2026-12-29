# Baking the offline world map (`assets/data/world-data.js`)

> **Round 4 status (2026-12-29):** the baked geometry below is unchanged (121 land, 5 story, 171 passive, 51 labels). `js/map.js` is now **v3.0.0-globe**: 0.70–5.0× zoom, pan, double-click flight, pinch, an embedded 4096×2048 Blue Marble texture plus an original procedural cloud map, and `flyToRegion(id, { zoom, duration })`; the globe entry calls `flyToRegion` before the cloud/land transition and the portal. The v2 engine notes below are historical for the engine only; data format, counts and sources still apply. No map tiles, no Google Maps/Earth API, no runtime fetch.

**What shipped (v2, five worlds):** one self-contained classic script (≈55 KB minified), assigning `window.WORLD_ATLAS_DATA`.

| Key | Content | Source | Notes |
| --- | --- | --- | --- |
| `land` | Natural Earth `ne_110m_land`: 121 shapes / 122 rings / 2,764 points, portolano delta encoding | [coastlines land-110m](https://cdn.jsdelivr.net/npm/coastlines@0.0.1-alpha.0/data/land-110m.json) (MIT wrapper, Natural Earth public domain) | Decoded by `js/map.js`. Original source URL and SHA are in the `coastlines` package metadata. |
| `storyCountries` | 5 detailed outlines: BDI, IND, ARE, GBR, ETH | Natural Earth Admin 0 50m via public ArcGIS FeatureServer | `maxAllowableOffset=0.15`, `geometryPrecision=2`, WGS84. BDI/ETH are Polygons; GBR/ARE/IND are MultiPolygons. |
| `countries` | 171 passive country borders | Natural Earth Admin 0 110m via ArcGIS FeatureServer | Excludes the five story countries; `maxAllowableOffset=2`, `geometryPrecision=0`. Drawn faintly for context; never interactive. |
| `labels` | 6 oceans, 6 regions, 39 passive country labels | Hand-curated editorial anchors | No geometry; fade by zoom. |
| `meta` | Format, bounds, sources, notes, counts | — | Includes “Made with Natural Earth”. |

## Exact fetch URLs

Story-country detail (Natural Earth Admin 0 50m, ArcGIS community FeatureServer):

```
https://services2.arcgis.com/cFEFS0EWrhfDeVw9/ArcGIS/rest/services/Natural_Earth_Admin_0_(50m)_-_Countries/FeatureServer/0/query
  ?where=ISO_A3 IN ('BDI','IND','ARE','GBR','ETH')
  &outFields=ISO_A3,NAME
  &returnGeometry=true&f=geojson&outSR=4326
  &maxAllowableOffset=0.15&geometryPrecision=2
```

Passive country borders (Natural Earth Admin 0 110m, ArcGIS):

```
https://services1.arcgis.com/qN3V93cYGMKQCOxL/ArcGIS/rest/services/Countries_110m_NaturalEarth/FeatureServer/0/query
  ?where=ISO_A3 <> 'ATA'
  &outFields=ISO_A3,NAME,CONTINENT
  &returnGeometry=true&f=geojson&outSR=4326
  &maxAllowableOffset=2&geometryPrecision=0
```

Global land (Natural Earth public domain, `coastlines` package):

```
https://cdn.jsdelivr.net/npm/coastlines@0.0.1-alpha.0/data/land-110m.json
```

## Validation performed

- `land.geometry`: 121 shapes; one shape has two rings → 122 rings; 2,764 points. All rings decode and close.
- `storyCountries`: 5 features; GBR/ARE/IND MultiPolygons; BDI/ETH Polygons; coords validated.
- `countries`: 171 features after excluding the 5 story ISOs; geometry present; no ATA; Antarctica excluded for framing.
- `labels`: 51 entries (6 oceans, 6 regions, 39 countries).
- The file contains no `fetch(`, `XMLHttpRequest`, `import` or `export`; it ends with a classic global assignment.
- Static contract tests in `_pipeline/tests/static-checks.mjs` re-parse the baked data via Node `vm` and check counts (see VERIFICATION.md).
- `js/map.js` is exercised by Playwright: non-blank canvas, 5 story pins, pan/zoom/reset/wheel/keyboard, direct click→cast.

## Reproduction notes

- The five story features and passive borders were fetched during this build from the URLs above, cleaned to minimal properties (`ISO_A3`, `NAME`, `CONTINENT`), then serialized into the classic script via a Node bake step.
- The original raw responses and SVG source data used for authoring live in `_pipeline/` local scratch/art JSON in the build workspace; they are not runtime dependencies.
- Legend: `country` collections are passive context. `storyCountries` are the only clickable map regions. Adding a country requires adding its ISO to `ATLAS.regions`/`regionOrder` and a world page; passive borders appear automatically when present.
- Old notes about missing `countries`/coastline are superseded: passive borders are now embedded. A separate coastline vector layer is still not shipped; the 110m land coast ring is used for the coastline stroke.

## Licences / attribution

- Natural Earth: public domain. “Made with Natural Earth. Free vector and raster map data @ naturalearthdata.com”.
- `coastlines` package: MIT licence for code/wrapper; geometry derives from Natural Earth public domain.
- ArcGIS FeatureServer hosting: Natural Earth public-domain content, hosted by an Esri community maps organization.
- Fonts: SIL OFL; self-hosted under `assets/fonts/` (see ASSETS.md).
- Runtime external requests: none. Only user-initiated links leave the site (GitHub, further reading).


## 2026-12 Round 2 — the baked geometry feeds a real 3D globe (v2 engine, historical)

The baked keys and counts are unchanged (121 land shapes, 5 story countries, 171 passive borders, 51 labels). `js/map.js` was rebuilt as an orthographic WebGL sphere that clips these polygons against the visible hemisphere, overlays the story-country highlights and route arcs, and textures the sphere with NASA Blue Marble 2002 embedded as a data URL in `js/earth-textures.js` (2048×1024 WebP; public domain; source https://commons.wikimedia.org/wiki/File:Blue_Marble_2002.png). A Canvas 2D vector globe remains as fallback. No fetch, no external runtime geometry. The old “flat Canvas 2D map” description above is historical; geometry validation still applies.

See `.local/globe-dev/REPORT.md` for the Round 2 builder's 211-check verification and perf evidence (not committed), and `VERIFICATION.md` for the shipping suite. Round 4 builder notes and screenshots are likewise local only.
