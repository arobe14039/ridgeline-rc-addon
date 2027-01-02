# The Kitchen's room, from the Unreal version

The Unreal version builds the room round the counter from JavaScript that draws like this game (`scripts/kitchen/export/` in
ridgeline-unreal). Building it in the browser takes half a minute and 3 GB, so it is made here once and shipped as a pack.

1. Copy `ridgeline/` to a scratch folder and run `UNREAL=<ridgeline-unreal> node mat.cjs <that copy>/app`: applies the Unreal version's edits.
2. `node capture.cjs <copy>/app raw` builds the room alone in a headless browser and writes every mesh to `raw/<id>.bin` and `raw/meta.json`
   (kind, name, attributes, matrices). The page may crash at the very end, after everything is written. 1.3 GB.
3. `under.cjs` adds chairs, table legs and the cloth; `MODULES=<folder with node_modules of meshoptimizer and sharp> node pack.mjs raw` writes the
   pictures and `kitchen-room*.bin`; `solids.mjs raw` writes `kitchen-solid.bin` (what is solid, on a grid of a quarter metre). At its end `thin.mjs` lists poles and hollow legs there: wheels pass them by, the body is held out.

What moves (kind `mover:...` in meta.json, and `train`) is left out of both packs: it is drawn and solid by itself, see `roomparts.js`.
Made from ridgeline-unreal 74ca1fe3 (version 56).

## Crumbtown Express and the mouse hole

They are drawn by scripts/kitchen-tunnel and scripts/kitchen-mousehole over there and have their own pack, and so has the pantry (scripts/kitchen-pantry):
`node ways.cjs <ridgeline-unreal> <copy>/app rawt tunnel`, the same with `rawh hole` and `rawp pantry`, then `node pack.mjs ways kitchen-ways tunnel=rawt hole=rawh` and
`node pack.mjs ways kitchen-larder pantry=rawp`
write `kitchen-ways*.bin`, `kitchen-larder*.bin` and the `scan-way-*` pictures, and `node solids.mjs raw rawt rawh rawp` makes the solid grid of all together. A door that opens needs all three: room, pantry, solid grid.

## Surfaces and small lamps

`UNREAL=<ridgeline-unreal> node surface.mjs` turns the Unreal room's own shader (floor tiles, wall boards, wood, cloth) into `roomsurface.js`, and
`UNREAL=<ridgeline-unreal> python3 lamps.py` writes its small lamps into `lampdata.js`; `lamplight.js` adds them up for the evening. No bake is needed for either.
