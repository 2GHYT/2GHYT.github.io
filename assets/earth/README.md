# Earth texture slot

This folder is reserved for the baked raster Earth maps described in `ASSETS.md` and `README.md`.

**Flat-map rebuild status:** no raster binaries are committed, and the live site no longer uses the WebGL globe. This folder is retained only as legacy/optional staging for a future globe or relief overlay; the flat map does not request anything from it. See `README.md` and `_pipeline/BAKE-WORLD-DATA.md` for the current map pipeline. The old `js/globe.js` loader was removed.

## Files the local pipeline is prepared to bake

Run `_pipeline` on a machine where the shell, network and an image toolchain are available:

| File | Intended use | Target |
| --- | --- | --- |
| `earth-day-mobile.webp` | mobile diffuse map | 1024 × 512, quality tuned for a small payload |
| `earth-day-desktop.webp` | desktop diffuse map | 2048 × 1024 |
| `earth-normal-1024.webp` | tangent-space normal map | 1024 × 512 RGB |
| `earth-spec-1024.webp` | water / specular mask | 1024 × 512 |
| `earth-night-1024.webp` | city lights | 1024 × 512 |
| `manifest.json` | dimensions, byte sizes, source notes | written by the pipeline |

Source imagery would be NASA Blue Marble / Black Marble (public domain), not Google Earth or Google Maps imagery. See `ASSETS.md` for the exact source and license status, and `_pipeline/README.md` for the repeatable steps and the `earth.baked` opt-in.
