# Mill model catalogue

One file per model in `models/<id>.js`, listed in `models/list.js`, shown on `/hidden/designs/mill-models/`.

## Rules for a model

- `export const variants = ['name', …]` (first one is the default) and `export function build({ variant, lod = 0, seed = 1 } = {})`, which returns `finish(group, id)`.
- 1 unit = 1 ft, y up, standing on y = 0, centred on x/z. **The front faces −z.** An adult is about 5.7 ft.
- `lod: 0` is for close views, `lod: 1` for the whole compound: same silhouette and colours, at most about 15 % of the triangles.
- `MeshStandardMaterial` only, made through `mat()` / `matte()`, with vertex colours or canvas textures. No downloads, no custom shaders: this keeps every model exportable as GLB.
- At most 4 materials per model, so copies can be drawn as instances.
- The same seed always gives the same model. Import only from `three`, `three/addons/` and `./kit.js`.

## Plan

1. **Catalogue**: build every model on the list and review it here.
2. **Placing**: swap the models into the shared builders of the 3D compound (`person`, `car`, `truck`, `tractor`, `trees`, …), which carries them to every land option and variation.
3. **Look**: textured ground and buildings, sky light, soft shadows, ambient occlusion (N8AO), light bloom, then movement (people, smoke, wind).
4. **Later, Unity**: the same models exported as GLB; the page then offers both the browser version and the Unity version.
