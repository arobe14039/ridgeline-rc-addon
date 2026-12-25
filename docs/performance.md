# Phase 1 · Performance measurements

## What changed in 1.18.0

**Menu → Settings → Report and benchmark** opens the local report. **FPS overlay** beside it, or F9, toggles the overlay and is remembered. Its FPS covers the last second. The 1% low, median and slow (P95) frame times cover the last ten seconds, and restart after a course or graphics change. CPU is the script time of a whole frame, physics included, averaged over 30 frames. If it is far below the frame time, the graphics chip or the display's refresh rate is the limit. Draws and triangles are for the latest frame. The JSON summary uses the full sample interval, with a reset at 18,000 frames in ordinary driving. Reset before comparing two graphics settings. Ping is the browser-to-room round trip, including event-loop delays.

Benchmarks run stock vehicles in a new, unlisted room. Starting a run leaves the current session. Each run covers 16,200 fixed physics steps (90 simulation seconds). Keep the page visible. Slow devices can take longer than 90 wall-clock seconds. The summary compares the last run on the same route, preset, viewport and pixel ratio. The detailed report stays local unless exported. Reports include browser and GPU information, so review them before sharing.

| Route | Workload |
| --- | --- |
| Kitchen Cup | Apex 27 follows the entire circuit, then repeats |
| Razorback | K10 in 4L follows the winding ascent, then restarts at the bottom |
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
