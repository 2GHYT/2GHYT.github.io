# World data sources — The Moonlit Route

**Runtime map data lives in [`world-data.js`](world-data.js)** as a classic script assigning `window.WORLD_ATLAS_DATA`. It is baked offline; no file in this directory is fetched by the page. The baked file is compact (≈55 KB).

| Key | Source | Details |
| --- | --- | --- |
| `land` | Natural Earth `ne_110m_land` via [coastlines](https://cdn.jsdelivr.net/npm/coastlines@0.0.1-alpha.0/data/land-110m.json) | Portolano polygons; 121 shapes / 122 rings / 2,764 points; MIT wrapper, Natural Earth public domain. |
| `storyCountries` | Natural Earth Admin 0 50m via [ArcGIS FeatureServer](https://services2.arcgis.com/cFEFS0EWrhfDeVw9/ArcGIS/rest/services/Natural_Earth_Admin_0_(50m)_-_Countries/FeatureServer/0) | BDI, IND, ARE, GBR, ETH; `maxAllowableOffset=0.15`, `geometryPrecision=2`, WGS84. |
| `countries` | Natural Earth Admin 0 110m via [ArcGIS FeatureServer](https://services1.arcgis.com/qN3V93cYGMKQCOxL/ArcGIS/rest/services/Countries_110m_NaturalEarth/FeatureServer/0) | 171 passive borders, excluding the five story countries; `maxAllowableOffset=2`, `geometryPrecision=0`. Context only, non-clickable. |
| `labels` | Hand-curated editorial anchors | 6 oceans, 6 regions, 39 passive country labels; no geometry. |
| `meta` | Format, bounds, sources, notes, counts | Includes the Natural Earth attribution. |
| NASA texture (separate file) | NASA Visible Earth — *Blue Marble: Land Surface, Shallow Water, and Shaded Topography* (2002), via [Wikimedia Commons `Blue_Marble_2002.png`](https://commons.wikimedia.org/wiki/File:Blue_Marble_2002.png) | Embedded in Round 4 as a 4096×2048 WebP data URL in [`js/earth-textures.js`](../../js/earth-textures.js), alongside an **original procedural cloud map** (2048×1024, generated for this site — no third-party licence); public domain NASA Goddard Space Flight Center (Reto Stöckli / Robert Simmon); no NASA endorsement implied. |

Attribution: “Made with Natural Earth. Free vector and raster map data @ naturalearthdata.com”.

**Fetch parameters**
- Story countries (50m): `where=ISO_A3 IN ('BDI','IND','ARE','GBR','ETH')&outFields=ISO_A3,NAME&returnGeometry=true&f=geojson&outSR=4326&maxAllowableOffset=0.15&geometryPrecision=2`
- Passive countries (110m): `where=ISO_A3 <> 'ATA'&outFields=ISO_A3,NAME,CONTINENT&returnGeometry=true&f=geojson&outSR=4326&maxAllowableOffset=2&geometryPrecision=0`

The original raw queries are kept in the local workspace at `_pipeline/worlds-art.json` / `_pipeline/BAKE-WORLD-DATA.md`; the baked data is committed to the site.

## Legacy files

- `regions-detail.json` — older regional cuts (50m BDI/ARE, 110m IND/GBR) from iotechpis/geojson-regions (CC0-1.0). Not loaded at runtime; kept for historical reference.
- `world-lite.json` — removed; it was a bridge to the old runtime CDN topology fetch.
## How the data is used now (Rounds 3–4: `js/map.js` v3.0.0-globe)

- `js/map.js` draws a **real 3D orthographic globe** — a WebGL sphere textured with the embedded NASA Blue Marble 2002 image and overlaid with borders, story-country highlights and route arcs baked from `world-data.js`. A Canvas 2D vector globe is the graceful fallback. No map tiles, no network calls, no API keys.
- The Round 4 engine embeds a rebuilt 4096×2048 Blue Marble texture plus an original procedural cloud map (drawn by the engine, fading back at deep zoom) and adds map-like movement: drag with inertia, cursor-anchored wheel/pinch zoom from 0.70× to 5.0× (0.70–4.2 on small stages), +/− zoom, Shift/right-drag pan, double-click/tap ×2.1 flight, arrow/+/-/Home keyboard controls, and `flyToRegion(id, { zoom, duration })` used by the globe entry and the cloud/land zoom-in. No geometry was re-baked for Round 4: still **121 land shapes, 5 story countries, 171 passive borders, 51 labels**.
- `world-data.js` was originally created for the flat Canvas 2D region map; its geometry is unchanged and now feeds the sphere. Labels are limited to 51 editorial anchors to keep the sphere legible; story pins are the five interactive countries.
- Glow / highlight colours, selection strokes and pin labels are added by `js/map.js` from `ATLAS.regions` in `js/atlas-data.js`.
- Texture builder and verification evidence are kept locally under `.local/globe-dev/` (not deployed); `js/earth-textures.js` is committed so the page needs no runtime request and works from `file://`.

## Legacy files

- `regions-detail.json` — older regional cuts (50m BDI/ARE, 110m IND/GBR) from iotechpis/geojson-regions (CC0-1.0). **Removed in Round 3**; it was not loaded at runtime.
- `world-lite.json` — removed; it was a bridge to the old runtime CDN topology fetch.
- The earlier flat Canvas 2D map and the still older WebGL globe are both superseded by the 2026-12 orthographic WebGL globe in `js/map.js` (now v3.0.0-globe).
