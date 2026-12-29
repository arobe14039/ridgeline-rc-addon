# Ridgeline RC • AAA quality checklist

Baseline · [1.17.0](../ridgeline/CHANGELOG.md) · [Architecture](game-architecture.md) · [Player guide](../ridgeline/DOCS.md)

**Goal** — Make a slow climb feel precise, a full-speed jump feel controllable, and a shared rescue feel like two people playing with the same toys. Keep every vehicle and course available in free roam. Challenges are optional.

**How to execute** — Start with 1A. Treat each checkbox as a work item. Record the build, device, evidence and remaining issues next to it before checking it off. Finish each phase with a playable Home Assistant build. The numbers below are proposed targets to validate in Phase 1.

## Phase 1 · Measure and stabilize performance

[1.18.0 measurements, test instructions and remaining device checks](performance.md). The instrumented build is ready for hardware validation. The exit targets remain unverified.

- [x] **1A** Add a switchable performance overlay and local report export. Record median and 95th-percentile frame times, frames over 100 ms, draw calls, triangles, resolution, physics time, network latency and time to first controllable frame.
- [x] **1B** Record repeatable 90-second runs through Kitchen Cup in the Apex, Razorback in the Furrowby and the Playroom loop. Include the helicopter overhead and a two-player Kitchen Cup run. Save inputs and camera paths so comparisons use the same route.
- [ ] **1C** Run three passes on the problem laptop, desktop and phone. Record hardware, browser, power mode and graphics preset. Compare cold and warm loads, including the first minute when spare courses are prepared.
- [x] **1D** Fix the largest measured stalls first. Profile deferred geometry work, shader compilation, split-screen duplication and per-frame allocations. Break long jobs into smaller steps and use distance-based detail where it helps.
- [x] **1E** Automate a before-and-after report. Keep the 180 Hz physics step and compare identical handling tests at every graphics setting.

**Exit** — On agreed reference hardware, aim for 60 FPS on High desktop and 30 FPS on Laptop, phone and split screen. At least 95% of driving frames should finish within 18 ms and 35 ms respectively, with no repeatable 100 ms stall. Publish actual cold and warm results and identify unsupported combinations.

## Phase 2 · Driving feel and camera

[1.19.0 handling measurements and validation instructions](handling.md). Game changes are implemented. Reference matching and player validation remain open.

- [x] **2A** Build a test area with measured slopes, diagonal steps, a skidpad, braking markers and a jump. Record wheel loads, slip, body roll and landing rebound.
- [ ] **2B** Compare each crawler against reference footage. Tune low-speed throttle, steering return, hill hold, axle articulation and rollover thresholds. Keep differences between the first Thistlejack and Furrowby.
- [x] **2C** Tune Apex drift entry, countersteer and recovery. Check takeoff, air trim and landings across stock and upgraded builds.
- [x] **2D** Add camera obstruction checks and smooth recovery after jumps, reversing and rollovers. Test under furniture, next to walls and beneath elevated track.
- [x] **2E** Tune helicopter hover, rotor spool and swinging cargo. Test pickup, release and a dropped truck landing on uneven terrain.

**Exit** — Repeat the routes from Phase 1 at 30 and 60 FPS. Stock crawlers clear their intended obstacles, the Apex clears its jump lanes and camera footage shows no sustained clipping. Record a blind comparison of the old and new handling with at least three players.

## Phase 3 · Multiplayer and local co-op

[1.20.0 replay, load measurements and remaining live validation](multiplayer.md). The add-on container was tested on cloud Linux. Deployment hardware and a live eight-seat session remain open.

- [x] **3A** Measure position corrections during head-on impacts, side swipes, towing and magnet lifts. Test at 0, 80 and 150 ms round-trip latency with jitter and 1% packet loss.
- [x] **3B** Improve interpolation and contact reconciliation where recordings show divergence. Smooth ordinary corrections while keeping recoveries and course changes immediate.
- [ ] **3C** Load-test the Home Assistant host with 2, 4 and 8 drivers. Track CPU, memory, simulation time and bandwidth. Set a tested room limit.
- [x] **3D** Exercise controller disconnects, rejoining, two local drivers plus online friends, host departure and course changes during a rescue.

**Exit** — Complete a 30-minute mixed session at the supported room size with no persistent overlapping vehicles, stranded cables, lost controls or mismatched courses. Verify both sides of every recorded collision.

## Phase 4 · Vehicle art and garage

- [ ] **4A** Use the Furrowby as the reference vehicle. Create front, rear, profile, underbody and three-quarter comparison sheets under matched lighting. Track measured dimensions separately from estimates.
- [ ] **4B** Refine panel curvature, glass thickness, rubber, metallic paint, chrome, lights and interior depth. Animate steering linkages, driveshafts, tire compression and antenna flex from simulation data.
- [ ] **4C** Standardize attachment points, collision bounds, wheel clearance and levels of detail. Apply the same review to the first Thistlejack, Apex and helicopter.
- [ ] **4D** Add saved build slots, stock comparison, undo and reset. Validate every supported part at full steering lock and suspension travel, including remote and split-screen views.

**Exit** — Approve side-by-side reference renders and moving close-ups. Preview, saved build, physics and peer appearance agree. No stock wheel clips bodywork through normal travel. Retain Phase 1 performance.

## Phase 5 · World art, lighting and effects

- [ ] **5A** Finish one reference stretch from Batter Bend through Cocoa Curve. Add convincing paper edges, adhesive seams, tire wear, wood grain and miniature construction details. Check that drivers can read every landing.
- [ ] **5B** Tune indoor light bounce, contact shadows, reflections and exposure. Keep inexpensive grounding shadows in Laptop mode. Test from truck, helicopter and split-screen cameras.
- [ ] **5C** Make debris, flour dust, skid marks and disturbed props respond to tire load, slip and surface. Limit simultaneous effects and reuse particle buffers.
- [ ] **5D** Extend approved techniques to Playroom plastic and fabric, then Red Rock stone and vegetation. Review visible obstacles against collision geometry.

**Exit** — Compare fixed camera shots and moving laps on High and Laptop. Every major obstacle reads from driving speed, effects clear promptly and the performance targets still hold.

## Phase 6 · Sound, controls and accessibility

- [ ] **6A** Give each vehicle a distinct motor, gearing and suspension sound. Layer servo movement, surface impacts, rotor load and winch tension. Mix nearby players by distance and direction.
- [ ] **6B** Add independent volume controls, optional controller vibration, adjustable steering curves, trigger calibration and remapping. Provide fallbacks for unsupported browsers.
- [ ] **6C** Audit the home screen, garage, map and rescue menus for controller-only use, touch reach, text scaling, contrast and keyboard focus. Add camera shake and reduced-motion controls.
- [ ] **6D** Test first-run guidance with new players. Teach range, recovery, air control and local join through dismissible prompts.

**Exit** — New players can start, change vehicles, recover and join a friend without coaching. Finish a controller-only session and a phone session. Verify no clipping or doubled motor sounds in split screen.

## Phase 7 · Reasons to explore and return

- [ ] **7A** Add optional discovery journals for handmade landmarks, hidden routes and spectacular viewpoints. Keep the default map uncluttered.
- [ ] **7B** Prototype a precision crawl (shipped in 1.28.0), a Kitchen Cup time trial (shipped in 1.21.0), a Playroom stunt line and a cooperative helicopter recovery. Allow instant retry or exit.
- [ ] **7C** Save personal bests by vehicle and build. Add local ghost runs with course-version checks (time trials and ghosts shipped in 1.21.0), plus photo mode with HUD hiding and camera controls.
- [ ] **7D** Add cosmetic rewards and save export/import. Preserve existing garage builds during upgrades and make every activity optional.

**Exit** — A player can ignore every prompt and drive anywhere. A returning player can find a previous run, beat it and share a photo. Verify saves survive a Home Assistant update.

## Phase 8 · Release readiness

- [ ] **8A** Run automated gameplay, browser, cache-update and multiplayer checks on every candidate. Capture repeatable visual comparisons and performance reports.
- [ ] **8B** Run a one-hour session across all courses. Check memory after repeated switches, browser backgrounding, WebGL context loss, server restarts and controller reconnects.
- [ ] **8C** Test clean install, in-place upgrade and rollback on representative Home Assistant hardware. Document supported browsers, network requirements and troubleshooting.
- [ ] **8D** Review asset licenses and branding permissions before wider distribution. Check room privacy, resource limits and handling of invalid client data.
- [ ] **8E** Run an external playtest. Rank issues by lost progress, crashes, blocked play, handling and presentation. Retest fixes and publish known limitations.

**Exit** — No open crash, save-loss or progression-blocking defects in supported configurations. Each supported device has recorded performance and playtest results. Upgrade and rollback both pass.

## Sequencing

Start 1A and 1B together. Use the baseline to judge every later change. After Phase 2, multiplayer and vehicle art can proceed independently. Approve one vehicle and one course section before expanding the visual work. Run release checks throughout development and repeat them in full for Phase 8.
