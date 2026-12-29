# Phase 1 · Performance measurements

## Memory and drawing, 1.83.0

`tools/footprint.cjs` counts every texture, buffer and render target the page creates and deletes, with script memory, downloads, draws and triangles. The counts do not depend on the speed of the computer, so any machine can compare releases. Run it against a server and give the levels to visit. DEVICE names a Playwright device profile.

```sh
GAME_URL=http://localhost:3000 node tools/footprint.cjs low,medium
DEVICE="iPad (gen 7)" GAME_URL=http://localhost:3000 node tools/footprint.cjs medium
```

At 1280 × 720 in Chromium with software WebGL. Before is 1.81.0.

| Measurement | Before | After |
| --- | --- | --- |
| Graphics memory on the home screen, Low / Medium | 340 / 418 MB | 152 / 310 MB |
| Graphics memory after touring five courses, Low / Medium | 961 / 1,134 MB | 366 / 502 MB |
| Highest during the tour, Low / Medium | 961 / 1,134 MB | 408 / 562 MB |
| Script memory after the tour | about 399 MB | about 265 MB |
| Download for the home screen | 15.0 MB | 9.5 MB |
| Download after the tour | 40.4 MB | 28.4 MB |

Phones, tablets and TVs keep only the current course. An emulated iPad on Medium peaked at 478 MB and an emulated Pixel on Low at 320 MB, both in the Backyard.

Rules that keep it there:

- A course is built when it is chosen and released with `retire()`. Anything new it creates must hang off its scene, or `free()` in memory.js cannot find it.
- `quality.js` sets the largest texture per level. Bigger pictures are scaled down when uploaded.
- Scenery pictures have compressed copies in `packed/`, for Low and Medium. Load them with `picture()` in pictures.js and run `tools/pack-textures.mjs` after adding or changing one. Without a current copy the game uses the picture itself, which takes 4 to 8 times the memory.
- Ground cut with `tiles()` in world.js is drawn coarser with distance (distance.js, `ground` per level in quality.js). Any shape can do the same: list coarser versions in `geometry.userData.coarser`.
- Large scenery goes through `splitLarge()`, so the camera and the shadow pass can skip parts of it.
- Other vehicles beyond `crowd.near` (quality.js) are drawn as bundles: one mesh per moving piece for all plain parts (bundle.js). Parts with a picture, clear coat or shader of their own stay separate, so prefer plain materials for small parts. What moves, blinks or lights up is found and taken out by itself.
- A course must be free to go once it is left. Never hand a function made inside a course to something that lives on, such as a listener in `units.js`: it keeps the whole course in memory. `retire()` in `game.js` also clears the renderer's own lists for the same reason. To check, go to the course and back twice and compare the script memory after a collection: it must not grow.
- Every separate mesh costs processor time, also a small one. Merge the parts of a thing that share a material, as rallyscape.js does for its gantry, and share materials between things.
- `crowd.js` thins distant vehicles. Its distances per level are in quality.js. High and Ultra start far out.
- No course is built ahead of time in a room.

Not measured on real devices yet.

## What changed in 1.18.0

**Menu → Settings → Report and benchmark** opens the local report. **FPS overlay** beside it, or F9, toggles the overlay and is remembered. Its FPS covers the last second. The 1% low, median and slow (P95) frame times cover the last ten seconds, and restart after a course or graphics change. CPU is the script time of a whole frame, physics included, averaged over 30 frames. If it is far below the frame time, the graphics chip or the display's refresh rate is the limit. Draws and triangles are for the latest frame. The JSON summary uses the full sample interval, with a reset at 18,000 frames in ordinary driving. Reset before comparing two graphics settings. Ping is the browser-to-room round trip, including event-loop delays.

Benchmarks run stock vehicles in a new, unlisted room. Starting a run leaves the current session. Each run covers 16,200 fixed physics steps (90 simulation seconds). Keep the page visible. Slow devices can take longer than 90 wall-clock seconds. The summary compares the last run on the same route, preset, viewport and pixel ratio. The detailed report stays local unless exported. Reports include browser and GPU information, so review them before sharing.

| Route | Workload |
| --- | --- |
| Kitchen Cup | Apex 27 follows the entire circuit, then repeats |
| Razorback | Homestead in 4L follows the winding ascent, then restarts at the bottom |
| Playroom loop | Apex 27 drives from the bed through the loop and out along the raceway |
| Kitchen flyover | Kestrel H1 climbs and circles over the kitchen |
| Kitchen Cup split | Two independent Apex drivers start half a lap apart |

The route follower computes the controls at 180 Hz. JSON includes the control stream and per-rendered-frame vehicle position and camera pose, indexed by physics tick. Compare the same tick across runs. The split view has two WebGL contexts. Draw counts are per view. Frame times reflect both views competing for resources.

## Three-pass engineering profile

The test machine was a Linux cloud workspace with a Xeon Platinum 8573C, Chromium 156 and software WebGL. These are elapsed CPU-side preparation times, **not gaming FPS**. Three page loads used the same 812 × 480 viewport with rendering and shader compilation suppressed. The old build was 1.17.0. The new measurements were taken during Phase 1 development.

| Operation | Before, ms | After, ms |
| --- | --- | --- |
| Kitchen map generation | 251, 193, 207 | 143, 138, 134 |
| Playroom, largest measured preparation block | 1,017, 574, 758 | 349, 320, 250 |
| Red Rock, largest measured preparation block | 1,642, 1,311, 1,796 | 492, 432, 161 |

The Kitchen map now samples each height once and reuses neighboring values. Its median fell from 207 to 138 ms. The second viewport can copy the first viewport's map. Geometry preparation is split into resumable jobs during the home demo. A 5 ms scheduling budget only applies between generator yields. Some individual operations still exceed 100 ms. Live rooms no longer schedule speculative builds when the driver stops. Selecting an unfinished course still completes it synchronously.

The functional browser test advances a controlled clock without GPU drawing. It verifies the routes, overlay, export and latency response. The graphics test separately exercises WebGL. Neither test certifies real-device frame rates.

## Device acceptance still open

Run three cold and warm passes on the affected laptop, a desktop and a phone. Record the device model, power mode and display refresh rate in the note. Use the same viewport and preset between releases. A cold pass uses a new browser profile with no cached site data. Revisit the same route in that profile for the warm pass. Avoid clearing your normal game profile, which holds garage saves.

| Physical hardware | Goal | Status |
| --- | --- | --- |
| Desktop, High | 60 FPS and P95 ≤ 18 ms | Unverified |
| Affected laptop, Low | 30 FPS and P95 ≤ 35 ms | Unverified |
| Phone | 30 FPS and P95 ≤ 35 ms | Unverified |
| Two local players | 30 FPS and P95 ≤ 35 ms | Unverified |

Investigate any repeatable driving frame over 100 ms. Check first-minute frame times separately. Compare before and after traces at the same section of the route. Use a GPU-enabled, foreground browser on the hardware being evaluated.

## Automated desktop comparison

Install Playwright and Chromium for Node.js on the test computer. From the repository root, run against a server with the Phase 1 diagnostics installed. The first output directory becomes the baseline for subsequent releases.

```sh
GAME_URL=http://localhost:3000 DEVICE="Laptop on AC" node tools/benchmark.cjs baseline
GAME_URL=http://localhost:3000 DEVICE="Laptop on AC" node tools/benchmark.cjs candidate baseline
```

The default matrix runs five routes at all four levels, three fresh browser contexts per combination, each followed by a warm run. Allow at least three hours, or set PRESET to one level. Set ROUTE to cup, ridge, loop, flight or split, PRESET to high or laptop, and PASSES to a positive integer to shorten the run. CHROME can specify the browser executable. The runner writes individual reports, summary.json and a Markdown comparison with median results and deltas. Use the in-game tests on a physical phone.
