# Fernowl 71 · 1.267.0

Stock builds, level ground, free roam gears. Simulated speeds and units. The rally lap is the best one of the same simple driver.

| Vehicle | Top speed | Time to 15 | Pull in a bend at 12 | At 20 | Rally lap |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fernowl 71 | 30.4 | 0.86 s | 2.6 g | 3.2 g | 20.5 s |
| Apex 27 | 17.4 | 1.84 s | 1.7 g | 1.9 g | 25.6 s |
| Whirligust | 17.4 | 1.63 s | 2.1 g | 2.4 g | 25.4 s |
| Skitter 8 | 16.5 | 1.68 s | 2.1 g | 2.0 g | 24.8 s |
| Tall Order | 22.5 | 1.43 s | 1.7 g | 2.4 g | 26.2 s |

`formula` in `models.js` lets the wings work in the air too, outside races (`physics.js`): they pull the car back down over a crest and keep it level, its nose along its path. Without that it rolled over on the rally crests above 25 units a second. Tilting it by hand still works. `roamTune` gives it a higher limit than the wildest truck, so it stays the fastest with every motor.

In races `raceTune` takes it down to the speed and grip of the other cars, and `EVEN` in `kart.js` brings its lap times level. No other vehicle drives differently, so `RULES` was not raised.

# Landings and the climb to top speed · 1.190.0

A 7 unit drop at 14 units a second, level ground. Time in the air again after touching down, before and now.

| Vehicle | Before | Now |
| --- | ---: | ---: |
| Nettlewasp 200 | 1.03 s | 0 |
| Thistlejack | 0.65 s | 0 |
| Whirligust | 0.58 s | 0 |
| Brackenback | 0.52 s | 0 |
| Furrowby | 0.42 s | 0 |
| Apex 27 | 0.26 s | 0 |

Doubling the mass gave the same numbers, because every force is per unit of mass. The springs and the hard contact of the belly gave back too much. `LANDING` and `settle` in `physics.js` let the body rise no faster than .8 units a second for .8 seconds after a flight, and damp the pitch. With less pitch damping (9 instead of 16) the Apex tips over in the Waffle Run triple. In races `kart.js` does its own version (`kart` in `raceTune`). `tests/landing.test.mjs` guards it.

In free roam a motor loses 60 percent of its pull by top speed (`EASE` in `tuning.js`, `drive.ease`). The Apex needs 2.0 seconds to 90 percent instead of 1.3. Launch and top speed are the same. In the air the motor keeps its full pull, because spinning the wheels up holds the nose up. Scripted flat out laps of the Red Rock Rally got .4 to .6 seconds slower in the cars; `RULES` was not raised. Offroad trials do not use it.

# Trucks in free roam · 1.183.0

Stock builds, level ground, top speed in 4H. Simulated speeds and units.

| Vehicle | Top speed before | Now | 90% of it after | Turning radius | Radius in a drift | Stops in |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Furrowby, Thistlejack, Brackenback | 7.3 | 14.8 | 1.4 s | 10.5 | 10.8 | 10.2 |
| Tall Order | 11.1 | 22.5 | 1.8 s | 23.8 | 22.3 | 22.5 |
| Cragjack 4 | 9.3 | 18.7 | 1.3 s | 14 | 14 | 13.7 |
| Dust Baron 52 | 11.0 | 22.3 | 1.7 s | 20 | 21 | 21.0 |
| Apex 27, for comparison | 17.4 | 17.4 | 1.4 s | 15.3 | 10.8 | 11.7 |

`roamTune` in `tuning.js` doubles the top gear, up to that of the wildest road car (52). `game.js` gives each truck both sets of gears and picks one every step: the ones from `tune` in offroad trials, `roamTune` everywhere else outside races. `QUICK` in `physics.js` holds the help that comes with the speed: a stronger pull through turns, damped roll, no spins in a hard turn, and a motor that eases off when the nose comes up too far. `tests/roam.test.mjs` and `tests/roam.test.cjs` guard all of it. `RULES` was not raised: old laps can only be beaten.

# Original vehicles · 1.98.0

Stock builds, level ground, 180 Hz Jolt, top speed in 4H. Slide angles are measured as in the drifting table below. Simulated speeds.

| Vehicle | Top speed | Turning radius at full throttle | Slide angle held | Speed in the slide |
| --- | ---: | ---: | ---: | ---: |
| Tall Order | 11.1 | 9.6 | 23° | 9.0 |
| Skitter 8 | 16.5 | 12.5 | 19° | 13.2 |
| Clay Comet 14 | 16.5 | 6.7 | 21° | 13.0 |
| Cragjack 4 | 9.3 | 3.4 | 25° | 7.3 |
| Dust Baron 52 | 11.1 | 9.5 | 25° | 8.8 |

Each has its own character in `models.js`: `tuned` scales the stock drive, `slide` its own drift angle and grip, `tail` how much the throttle frees the rear tires, `air` the pitch control in a jump, `rearSteer`, `downforce`, `wheelie` and `eager`, which starts a slide from held throttle and steering outside races. Races level the trucks' top gear, so none of them is faster for being sold. `tests/originals.test.mjs` checks what each is good at.

# Steering at speed · 1.96.3

Stock builds, level ground, 180 Hz Jolt, top speed in 4H, then full throttle and full steering. Radius of the path after two to three seconds, in units.

| Vehicle | Front wheels before | Now | Radius before | Now | Radius in a drift |
| --- | ---: | ---: | ---: | ---: | ---: |
| Apex 27 | 9° | 20° | 26.9 | 15.3 | 10.8 |
| Crumpet | 10° | 20° | 20.7 | 11.9 | 8.5 |
| Whirligust | 13° | 20° | 19.8 | 12.1 | 8.6 |
| Tussock 500 | 14° | 20° | 11.3 | 8.0 | 8.2 |

The front wheels lost lock with the square of the speed (`drive.fade`), and the tires ran wide on top of that. `CORNER` in `physics.js` sets the smallest lock and an extra pull toward the inside of the turn. The pull acts at the center of mass. Raising tire grip by the same amount rolled 5 to 7 of 14 random builds over; the pull rolled none. The road cars now slide on the same model as the trucks, with their own `ROAD_SLIDE`. `RULES` was not raised: laps get quicker, so old best times can be beaten.

# Drifting for every land vehicle · 1.94.1

Stock builds, level ground, 180 Hz Jolt. Top speed in 4H, full steering, brake tapped for 0.28 seconds, then throttle and steering held for 3 seconds. Simulated speeds. The wheel angle is positive when the front wheels point the way the driver steers.

| Vehicle | Speed before | Slide angle held | Front wheels | Speed after |
| --- | ---: | ---: | ---: | ---: |
| Apex 27 | 17.4 | 18° | 9° to 11° | 14.6 |
| Whirligust | 17.4 | 19° | 13° to 17° | 13.4 |
| Furrowby | 7.3 | 21° | 7° to 13° | 5.5 |
| Tussock 500 | 10.3 | 22° | 7° to 10° | 8.4 |
| Nettlewasp 200 | 15.5 | 22° | 3° to 7° | 11.6 |

In 1.93.0 the front wheels followed the path in a slide, which looked and felt like automatic countersteering. Alex asked for the race cars' drift instead, so the wheels now stay turned into the corner on a small lock.

Drifting is slower than gripping, so saved times stay fair and `RULES` was not raised. `SLIDE` at the top of `physics.js` sets the angle and how firmly it is held. `swing` turns the body at the rate the path bends, plus a push toward the wanted angle. Braking hard while turning takes about a third longer to stop than braking straight, because the rear slides.

# Thistlejack · 1.49.0

The Thistlejack replaces the first one below. It is wider and lower with larger tires. Its 15% throttle distance and steering return still meet the first Thistlejack targets in `tests/handling.test.mjs`. `massDrop` is .22: at .19 and under, the scripted driver slides off a croissant on Chopping Block and touches a marker.

# Stability · 1.38.0

Compared with 1.36.0. Tips per 1,000 units on Kitchen Cup by a scripted driver that keeps going at each throttle setting.

| Build | 1.36.0 | 1.38.0 |
| --- | ---: | ---: |
| Apex, stock | 4.7 | 4.4 |
| Apex, fastest motor, battery and gearing | 14.1 | 7.9 |
| Apex, fast with tall grippy tires and lift | 17.5 | 9.9 |
| first Thistlejack, fast | 6.1 | 2.0 |
| Furrowby, fast | 6.6 | 3.3 |

Tips come from bumps and jump landings, not from flat turns. `massDrop` in `models.js` sets each center of gravity. `ROLL_DAMPING` in `physics.js` settles the Apex after a bump. Crawlers faster than stock lose steering lock with speed. `DISPLAY` in `units.js` scales shown speeds only.

# Handling model · 1.22.0

Compared with 1.20.0 at commit f284b42, stock builds, level ground, 180 Hz Jolt, scripted inputs.

| Check | 1.20.0 | 1.22.0 |
| --- | ---: | ---: |
| Apex slide angle, handbrake tapped then throttle and steering held | gone after about 2 s | holds about 22° |
| Apex coast from top speed | 59 units, 7.7 s | about 34 units, 4.2 s |
| Rebound speed after a 1.5 unit drop, first Thistlejack | 1.84 | 1.21 |
| Rebound speed after a 1.5 unit drop, Apex | 1.85 | 1.21 |

`PATCH`, `HYSTERESIS` and `REACTION` at the top of `physics.js` set the tire relaxation distance, tire energy loss and airborne motor reaction. Raising `HYSTERESIS` or `REACTION` tips the Apex further off the Waffle Run triple at full throttle, so rerun the launch tests after changing either. The Furrowby, Summit and first Thistlejack throttle, steering return and hill hold targets below are unchanged.

# Phase 2 driving checks · 1.19.0

## Measured changes

Node 24 on Linux, stock builds, level ground, 180 Hz Jolt. Compare against 1.18.0 at commit 1d1fbde. Measure distance from rest after three seconds in 4L at 15% throttle. Hold full steering for half a second, then time return to within 0.001 radians of center. These are simulated distances and times.

| Vehicle | Previous distance | New distance | Previous return | New return |
| --- | ---: | ---: | ---: | ---: |
| First Thistlejack | 1.039 m | 0.918 m | 172 ms | 161 ms |
| Furrowby | 1.039 m | 0.841 m | 172 ms | 144 ms |

## Regression checks

Run `node --test --test-concurrency=2 tests/*.mjs` from the repository root. The handling suite checks all three inclines, diagonal suspension travel and 35° hill hold. The Apex must land upright before the end of the lane with both stock and upgraded motors. The air trim checks exercise all three motors. The camera tests sweep a line beneath and through the desk, track and walls. The flight tests check spool, hover, sling lag and a Furrowby dropped on uneven ground.

With GAME_URL set to the running container, run these with Playwright and Chromium installed.

- `node tests/course.test.cjs` checks course authority, host succession, late joining and the launch shortcut.
- `node tests/helicopter.test.cjs` checks two connected clients through pickup, reel, flight and release.
- `node tests/performance.test.cjs` drives Cup, Ridge, Loop, Flight and Split for 16,200 physics steps each. High uses 60 simulated frames per second and Low uses 30. Compare inputs and positions every three seconds. Rendering is skipped for these scripted routes. Use real devices for frame rate measurements.

## Outstanding acceptance checks

1. Obtain side and front footage of the reference rigs on known grades and staggered steps. Match wheelbase in frame and compare wheel travel, pitch, rollover onset and coast distance. Record actual configuration and surface alongside each clip.
2. Record normal gameplay at 30 and 60 FPS through Desk Cave, under the Mega Drop, beside the walls and while reversing after a rollover. Check each camera view for sustained geometry intersections. Geometry tests alone cannot establish camera comfort.
3. Have at least three players drive the same stock builds in both versions on Flour Alps, Kitchen Cup and a helicopter rescue. Hide version labels, vary the order and keep presets and controllers fixed. Record missed turns, resets, landing stability, camera comfort and preference before revealing versions. Keep these results separate from automated measurements.
