# Model slot

This folder is for future FreeCAD → glTF binary exports used by the Dubai chapter's lazy `.glb` viewer.

No model is committed yet, and the Dubai chapter intentionally does not set `data-glb-src`, so the viewer script is not requested and no failing network call happens.

To add one:

1. Export an uncompressed glTF 2.0 binary (`.glb`) from FreeCAD with millimetre units.
2. Save it here, for example as `cup-carrier.glb`.
3. Add `data-glb-src="../assets/models/cup-carrier.glb"` to the `.glb-slot` in `projects/dubai-chapter.html`.
4. Reload and scroll to the slot. `js/glb-viewer.js` is loaded on intersection and renders a clay + wireframe orbit preview.

The viewer supports uncompressed triangle geometry and node transforms. It rejects Draco and meshopt payloads cleanly. `_pipeline/compress-glb.mjs` can prepare a smaller delivery variant once the viewer side or an extended loader supports the chosen compression.
