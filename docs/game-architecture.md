# Ridgeline RC • A designer’s guide

[Phased quality checklist](quality-roadmap.md)

Ridgeline RC is a browser-based multiplayer RC sandbox written in JavaScript. **Three.js r188** renders the game in WebGL 2. **Jolt Physics 1.1.2** runs as WebAssembly and simulates rigid bodies. The game supplies its own tire model, drivetrain, course tools, flight controls, stunt behavior and multiplayer rules.

![Apex 27 approaching the triple in Playroom Speedway](playroom-triple.jpg)

## What happens when you drive

1. Keyboard, Xbox controller or touch input sets throttle, brake, steering and airborne pitch.
2. The browser advances the local ground vehicle at **180 Hz**. A chassis and four hubs move on spring-loaded suspension. Tire probes sample the surface below each wheel. The game computes traction, slip and motor response, then Jolt integrates the forces.
3. The renderer follows the resulting pose, including suspension travel, steering and individual wheel spin. Web Audio synthesizes the motor, tire scrub and impacts.
4. About **30 times per second**, the browser sends its vehicle state to the room. The server relays poses and simulates shared props, bridge motion and cable connections. Other vehicles use short local predictions for contact. Latency can affect the timing of a collision.

## Where each component lives

Source files are under [ridgeline/app](../ridgeline/app).

| Component | Files | Design responsibility |
| --- | --- | --- |
| Game loop and UI | game.js, index.html, home.js, touch.js, menu.js | Input, menus, camera, HUD, maps, fullscreen, lobby browser and attract mode |
| Vehicles | models.js, vehicle.js, rigkit.js (shared parts of the original vehicles) with tallorder.js, skitter.js, claycomet.js, cragjack.js and dustbaron.js, fernowl.js with its marks in fernowlart.js, tuning.js, garage.js, garagebuilds.js, builder.js | Vehicle dimensions, procedural bodywork, upgrades, the build screen shared by races and the garage, and locally saved builds |
| Thistlejack | thistlejack.js | Body, roll cage, cabin, decals and wheels of the Thistlejack, in millimeters |
| Brackenback | brackenback.js | Body, racks, tools, bumpers, decals and wheels of the Brackenback, in millimeters |
| Drivetrain models | driveline.js | Visible motors, gearboxes, driveshafts, axles, steering and links of the Furrowby, the Thistlejack and the Brackenback. One skinned mesh per truck with a bone per moving part, plus a small-parts mesh hidden on Low and Medium |
| Dynamics | jolt.js, physics.js, drivetrain.js, height.js | Jolt integration, contacts, terrain sampling, wheel slip, gearing, differentials and air control |
| Things to pass under | covers.js | Decks, ramps and boards with open space below. By chassis height each is a floor, a wall or nothing. Holds vehicles under a deck, and lists rigid slabs for the loose objects. Tested by tests/under.test.mjs |
| Flight and recovery | helicopter.js, hoist.js, rescue.js, shared.js | Hover and flight, the swinging hoist (same model in browser and server), winches, magnetic pickups, anchors and towing |
| Planes | wings.js, rings.js, airplane.js, biplane.js, paperplane.js, airfield.js | Fixed-wing flight model with one table of numbers per plane, runways, flying areas and ring courses as data, plane models, runway scenery and hoops |
| Image pipeline | quality.js, render.js, lighting.js, surface.js | HDR target, contact shading, depth of field, bloom, film curve, reflection probes, snapped shadow cameras and procedural surface grain |
| Chase camera | camera.js | `createChase` floats the lens behind the vehicle on exact springs (`FLOAT` holds the numbers). `createCrane` moves it past what blocks the view: quick in offroad trials, calm everywhere else |
| Even motion | glide.js | Physics runs at 180 steps a second. Vehicles and the camera are drawn between the last two steps, so the course passes evenly on 60, 75, 120, 144, 165 and 240 Hz displays |
| Fitting the device | device.js, memory.js, cull.js, crowd.js | Starting graphics level, step-downs and the note left by a crash; releasing graphics memory; scenery cut into pieces the camera can skip; distant vehicles with fewer triangles and shadows |
| Red Rock Pass | world.js, rally.js, rallyscape.js, weather.js | Terrain mesh, rally road path and heights, trackside objects, desert vegetation, lighting, weather and particles |
| Kitchen Workshop | tabletop.js, kitchen.js, workshop.js | Surface heights, grip, kitchen scenery and Kitchen Cup |
| Kitchen offroad end | offroad.js, offroadscape.js, tops.js, scans-kitchen.bin | Layout and surfaces, drawing, tops of the scanned objects the trucks climb, and their shapes. Built by tools/build-kitchen-scans.mjs, then tools/heal-seams.py |
| Kitchen objects | tools/wares/, kitchensolids.js | Groceries, crockery, food and toys by formula. After changing one: tools/build-wares.mjs, tools/build-tops.mjs, tools/pack-textures.mjs. After adding, moving or changing anything that stands in the Kitchen: tools/build-kitchen-solids.mjs, which cuts the solid shapes out of the drawn course |
| Kitchen objects | clutter.js, airshow.js, larder.js, bakes.js, life.js, insects.js, simmer.js, kitchenroom.js, papercraft.js, toaster.js, scans-larder.bin | Loose objects and the paths of what moves by itself, drawing the scans, hand-built food and stationery, the train, planes, butterflies, bees and ants, the lit hob and the dripping tap, the room round the counter with its own lamp light, cardboard jumps, windmills and floor tape, the toaster that pops |
| The Backyard | yard.js, yardsolids.js (true solid shapes, made by tools/build-yard-solids.mjs), backyard.js, garden.js, washday.js, cableway.js, pumpkins.js, tirehump.js, soccer.js, skittles.js, rockery.js, tanktrap.js, campfire.js, evening.js, insects.js, finds.js, gardenkit.js (things built by hand, under the scans' names), scans.js, scans.bin | Ground height, obstacles, mud drag and grip, loose object positions; terrain, deforming mud and grass; fence, house and garden models; loose items; scanned objects, packed with their scan-*.webp textures by tools/pack-scans.mjs. tools/paint-textures.py then turns the photographs into painted surfaces: keep the unpainted files in a folder outside the app and paint from there. evening.js holds the sky dome, golden hour light, string lights and lamp glow, for any scene in the garden. tools/draw-sky.py draws photo-sky.webp and tools/draw-surfaces.py the shared photo-*.webp (boards, bark, soil, rock, grass, concrete, brick, sack), with height in the alpha channel. All of it is made up from scratch, with no photo behind it |
| Playroom Speedway | playroom.js, bedroom.js, toys.js, stunts.js | Track layout, lane surfaces, scenery, toys, boosters, rail contacts, demo driver and loop traversal |
| Time trials | trials.js, stages.js, stagekit.js, stagescape.js, ghost.js, gates.js, challenge.js | Checkpoints from the track layouts, lap clock, saved laps, HUD and ghost car. Raise RULES in trials.js when handling changes make old laps unfair |
| Shared times and names | times.cjs, times.js, driver.js | The server checks and stores each driver's best run per event in /data/times (RC_DATA in development) and tells every client when a board changes. The browser keeps its own bests and sends what the server has not seen. Driver ids never leave the server |
| Sound | audio.js | Web Audio oscillators, filtered noise and reactions to changing loads and speeds |
| Controller rumble | rumble.js | Turns vehicle state into levels for the two grip motors and the triggers, and sends them at most 20 times a second. `pulse(strong,weak,seconds)` plays a one-off hit. Tested by tests/rumble.test.mjs and tests/rumble.test.cjs |
| Multiplayer | server.cjs, lobby.cjs, room.js | Node.js 24, HTTP, WebSockets via ws, lobby lifetime, host handoff and shared Jolt worlds |
| Accounts and selling | members.cjs, account.cjs, account.js, payments.cjs, mail.cjs, catalog.js | Optional accounts, locks, packs and sales in one SQLite file. account.cjs serves players, payments.cjs talks to Stripe. A new vehicle or course needs a line in catalog.js and a brand note in rights.cjs. Tested by tests/accounts.test.mjs and tests/accounts.test.cjs |
| Control room | admin.cjs, admin.html, admin.js, rights.cjs, legal.cjs | The owner's pages on port 8099, open only to Home Assistant's ingress address |
| Packaging and QA | ridgeline/Dockerfile, ridgeline/config.yaml, tests/ | Home Assistant app running in Docker, content-hashed browser assets, Node tests and Playwright browser checks |

## How to design a stunt

The Playroom uses a track built from straight runs, arcs and elevation profiles. The same samples define the orange ribbon, driving surface and overhead clearances. A lower deck stays drivable under a flyover because contact queries account for chassis height. The vertical loop has a separate rail simulation that depends on entry speed, gravity and throttle. Ordinary jumps use free flight.

To change a jump, adjust the spacing, height or width in the track plan. Test the approach at several speeds, check the landing and sightline in the chase camera, then run the complete lap. A jump can look good from above and still hide the next corner or pitch the car onto its roof.

Vehicle pictures in the menu are `card-<id>.webp`. With the server running, `node tools/vehicle-cards.cjs <id>` renders one from the model; without an id it renders them all. The server picks up new files by name.
