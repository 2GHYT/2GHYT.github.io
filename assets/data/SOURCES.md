# World data sources — The Moonlit Route

**Runtime map data lives in [`world-data.js`](world-data.js)** as a classic script assigning `window.WORLD_ATLAS_DATA`. It is baked offline; no file in this directory is fetched by the page. The baked file is compact (≈55 KB).

| Key | Source | Details |
| --- | --- | --- |
| `land` | Natural Earth `ne_110m_land` via [coastlines](https://cdn.jsdelivr.net/npm/coastlines@0.0.1-alpha.0/data/land-110m.json) | Portolano polygons; 121 shapes / 122 rings / 2,764 points; MIT wrapper, Natural Earth public domain. |
| `storyCountries` | Natural Earth Admin 0 50m via [ArcGIS FeatureServer](https://services2.arcgis.com/cFEFS0EWrhfDeVw9/ArcGIS/rest/services/Natural_Earth_Admin_0_(50m)_-_Countries/FeatureServer/0) | BDI, IND, ARE, GBR, ETH; `maxAllowableOffset=0.15`, `geometryPrecision=2`, WGS84. |
| `countries` | Natural Earth Admin 0 110m via [ArcGIS FeatureServer](https://services1.arcgis.com/qN3V93cYGMKQCOxL/ArcGIS/rest/services/Countries_110m_NaturalEarth/FeatureServer/0) | 171 passive borders, excluding the five story countries; `maxAllowableOffset=2`, `geometryPrecision=0`. Context only, non-clickable. |
| `labels` | Hand-curated editorial anchors | 6 oceans, 6 regions, 39 passive country labels; no geometry. |
| `meta` | Format, bounds, sources, notes, counts | Includes the Natural Earth attribution. |

Attribution: “Made with Natural Earth. Free vector and raster map data @ naturalearthdata.com”.

**Fetch parameters**
- Story countries (50m): `where=ISO_A3 IN ('BDI','IND','ARE','GBR','ETH')&outFields=ISO_A3,NAME&returnGeometry=true&f=geojson&outSR=4326&maxAllowableOffset=0.15&geometryPrecision=2`
- Passive countries (110m): `where=ISO_A3 <> 'ATA'&outFields=ISO_A3,NAME,CONTINENT&returnGeometry=true&f=geojson&outSR=4326&maxAllowableOffset=2&geometryPrecision=0`

The original raw queries are kept in the local workspace at `_pipeline/worlds-art.json` / `_pipeline/BAKE-WORLD-DATA.md`; the baked data is committed to the site.

## Legacy files

- `regions-detail.json` — older regional cuts (50m BDI/ARE, 110m IND/GBR) from iotechpis/geojson-regions (CC0-1.0). Not loaded at runtime; kept for historical reference.
- `world-lite.json` — removed; it was a bridge to the old runtime CDN topology fetch.
- The old `js/globe.js` WebGL globe was removed in the flat-map rebuild; the new circular earth is Canvas 2D reading this baked file.
