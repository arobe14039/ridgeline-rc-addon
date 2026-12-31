# The Kitchen's room, from the Unreal version

The Unreal version builds the room round the counter from JavaScript that draws like this game (`scripts/kitchen/export/` in
ridgeline-unreal). Building it in the browser takes half a minute and 3 GB, so it is made here once and shipped as a pack.

1. Copy `ridgeline/` to a scratch folder and run `UNREAL=<ridgeline-unreal> node mat.cjs <that copy>/app`: applies the Unreal version's edits.
2. `node capture.cjs <copy>/app raw` builds the room alone in a headless browser and writes every mesh to `raw/<id>.bin` and `raw/meta.json`
   (kind, name, attributes, matrices). The page may crash at the very end, after everything is written. 1.3 GB.
3. `under.cjs` adds chairs, table legs and the cloth; `MODULES=<folder with node_modules of meshoptimizer and sharp> node pack.mjs raw` writes the
   pictures and `kitchen-room*.bin`; `solids.mjs raw` writes `kitchen-solid.bin` (what is solid, on a grid of a quarter metre).

What moves (kind `mover:...` in meta.json, and `train`) is left out of both packs: it is drawn and solid by itself, see `roomparts.js`.
Made from ridgeline-unreal acc01933.

## Crumbtown Express and the mouse hole

They are drawn by scripts/kitchen-tunnel and scripts/kitchen-mousehole over there and have their own pack:
`node ways.cjs <ridgeline-unreal> <copy>/app rawt tunnel`, the same with `rawh hole`, then `node pack.mjs ways rawt rawh <ridgeline/app>`
writes `kitchen-ways*.bin` and the `scan-way-*` pictures, and `node solids.mjs raw rawt rawh` makes the solid grid of all three together.
