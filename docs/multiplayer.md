# Phase 3 multiplayer validation · 1.20.0

## Contact and recovery

Each driver still owns their Jolt vehicle. The server relays the latest state and owns rescue links, props and course revisions. Each recipient projects peer motion by the best of its last six round-trip times, capped at 250 ms, to approximate the two network legs through the relay (half of that for computer drivers, whose news starts at the server). Every state carries the sender’s clock, modulo 10 s. `clock.js` compares it with the quickest delivery of the last seconds, so news that a connection held up is projected by that much more. The projection follows the bend the car was in, measured from its last two velocities, which fades at 3 per second. Different connections can have asymmetric delays. Remote velocity now includes vertical motion. Heading converges at a fixed 180 Hz with a 40 ms time constant, position with 100 ms and at most 24 units a second. Without news a car drives on for 0.35 s, rolls out, and only counts as standing still after 0.9 s. Before 1.106.0 that was 0.15 s, so a phone connection turned moving cars into walls. Position correction never adds velocity to the contact solver.

After impact, ignore large conflicting velocity updates during a brief window based on latency. This protects the locally predicted impulse until the remote driver can see the same collision. It counts once per impact. While the two stay in touch after it, the news decides where the other car is and the local car takes the whole overlap (`touched` and `firm`). A new recovery counter, vehicle change, large discontinuity or course change bypasses smoothing. Older 47- and 51-value states remain accepted. The 53-value state appends the recovery counter and vertical velocity after the wheel angles, and the 54-value state the time it was true.

A driver in a trial (`trials.active`) sends `{trial:true}` once and `{trial:false}` on leaving. The server lists these drivers as `trials` in every world message, refuses tows and magnets for them and leaves them out of the shared toy physics. Both browsers then skip contact (`passing` in `network.js`) until the cars have parted. The driver in the trial also ignores others in its own seesaws and loose objects, keeps server toys at their starting places (`seclude` in `rescue.js`) and holds back reported resting places until the run is over.

A browser that hears nothing for about five seconds opens a new connection. It names its page (`page`), and the server drops the old connection of the same page at once, so a full room does not refuse it. A race room that everybody dropped out of is kept for 20 seconds (`RC_KEEP`), unless they left with close code 4001. A finished race waits up to 15 seconds for somebody who dropped out.

Open **Performance** under Settings in the menu and export JSON. The network section summarizes the last 1,800 ordinary peer updates across the room. It includes raw position error, the 95th percentile correction requested after filtering, and the number of samples in the contact window. These are distances in simulation meters before the correction is spread across frames. Peer history clears on disconnect or a course switch.

## Reproducible mixed replay

Run `node tools/session.mjs` from the repository root. Eight scripted participants perform four simultaneous exercises. Each four-second cycle ends with a course reset during active rescues. Three blocks of 150 cycles cover 30 simulated minutes, including 900 impacts checked from both sides. Seeded jitter is uniform over ±12 ms, clipped at zero, with ordered delivery and a 1% chance of discarding each movement snapshot. WebSockets use TCP, so this models missing updates at the application level rather than TCP retransmission stalls.

| Target RTT | Head-on P95 | Sideswipe P95 | Tow P95 | Lift P95 | Minimum head-on center distance |
|---|---:|---:|---:|---:|---:|
| 0 ms | 0.028 m | 0.021 m | 0.018 m | 0.020 m | 3.069 m |
| 80 ms | 0.057 m | 0.047 m | 0.036 m | 0.038 m | 3.072 m |
| 150 ms | 0.059 m | 0.086 m | 0.044 m | 0.047 m | 3.069 m |

The table reports filtered correction requests. At 150 ms the largest head-on correction was 1.033 m. An earlier half-RTT prediction produced a minimum center distance of 2.623 m. The replay rejects sustained overlap of 0.5 seconds, missed impacts, pass-through and stranded links. Tow and lift paths use scripted motion with real room link management. Browser tests separately exercise vehicle dynamics and cable forces.

## Room capacity

Run a fresh local container with `RC_PROFILE=1` and `node tools/room-load.cjs` on the host. Set PORT to the mapped loopback port. The server prints process statistics every 150 ticks. Profiling is off by default. The script adds seats in stages, allows 5.5 seconds to settle, then measures 11 seconds of WebSocket payload per stage. It checks rejection of a seat past the last one and admission after departure.

Cloud Linux, Node 24 Alpine Docker, Kitchen Workshop, one room. The table uses the final complete 150-tick sample at each size and aggregate decimal KB/s from all scripted clients. CPU is a percentage of one core. Bandwidth excludes transport overhead and asset downloads. Actual garage builds and moving props change payload sizes.

| Drivers | CPU | RSS MiB | Mean world ms | Full tick P95 ms | Tick Hz | To server KB/s | From server KB/s |
|---|---:|---:|---:|---:|---:|---:|---:|
| 2 | 5.17% | 129.1 | 0.706 | 3.191 | 29.94 | 10.8 | 37.9 |
| 4 | 3.05% | 129.7 | 0.323 | 1.288 | 30.17 | 21.5 | 109.5 |
| 8 | 2.37% | 129.9 | 0.105 | 0.749 | 30.23 | 43.4 | 334.1 |

The run reused a warming process with settling props. Lower later CPU samples do not imply lower cost per additional driver. The highest recorded eight-driver P95 was 2.653 ms. Eight is the largest tested room, counting split-screen seats separately.

## Live acceptance

Run the Chromium scripts in tests with GAME_URL pointing to the container. Use impact, split, rescue, course and helicopter, race-online for a race over a connection with lag, stalls and cuts, and race-smooth, which writes down every frame of a race and fails if a car leaps. They exercise collision separation, simulated gamepad disconnect and replacement, keyboard rejoin, a third WebSocket participant, host handoff, switching during an anchor rescue and airborne pickup and release.

Still pending on the player's Home Assistant hardware is a continuous 30-minute wall-clock session with eight seats, real controllers and live network conditions. Compare both ends of collisions and check controls, cables and course revisions after each transition. The accelerated replay and short container tests do not establish sustained hardware performance.

## Course objects

There are three kinds, all described in `props.js`.

- Fixed posts are upright cylinders. Every physics step pushes a vehicle out of any it touches and turns it by the off-centre part of the hit.
- Light objects run in a Jolt world in each browser at a fixed 90 Hz (`debris.js`), with vehicles as moving solids. A vehicle loses the momentum an object gains. Bodies and ground tiles exist only near vehicles. When an object a driver touched comes to rest, that browser sends its pose; the room keeps the latest one, relays it and gives it to late joiners. The server checks the numbers but does not simulate these objects, so two drivers can briefly see a cone roll differently.
- The room server still owns cans, fruit, pencils, books, balls and toy cubes. The browser moves them ahead of the bumper until the server's answer arrives.

`tests/props.test.mjs` checks that posts leave racing lines, offroad trials, runways and starting spots clear.

## Races

Every room has a four-letter code, sent to its drivers with the host and course. Rooms made in the game use the code as their room name. `/room-code.json` gives out one that no open room uses. The open session and rooms from older links get one from the server. `/room.json?code=` finds the room and says whether it is full, so a mistyped code does not open an empty room. Codes use 20 consonants, which gives 160,000 of them. They keep a private room out of the lobby list but are not a password.

`race.js` holds the rules both sides share: cups, grid, order and points. `raceroom.js` runs one race room on the server through lobby, load, count, race, results and final. `racing.js` is the browser side.

A driver's build is four numbers, `[color, wheels, rear, front]`, sent as `setup`. `raceparts.js` names the parts and holds what each one trades; the server checks builds with it, so it must not import three.js. `racekit.js` models the parts and fits them to a vehicle at the mounting points in `mounts`. `builder.js` is the build screen. It draws on the game's own canvas and makes the part pictures with the same models. A new race vehicle needs its mounting points, and a list of names if it is neither a car, a truck nor a bike.

Each browser reports its own gate crossings with its own race clock, so a slow connection does not cost time. The server accepts gates only in order and limits the clock to 2.5 seconds behind its own. Crossings are sent again after a lost connection. The `seat` in the socket address, kept per browser tab, hands a returning driver the same place in the race. Race rooms refuse course changes, cables and prop resets, and ignore the position of anyone who is not in the race.

Places come from `progress` in `race.js`: the gates passed, plus the distance along the middle of the road to the next one. On screen a car keeps its place until another is 0.8 units ahead. The countdown is announced again about every 0.6 seconds while it runs. Each browser keeps the earliest start it hears, so a device that was busy for the first message still starts on time.

## Sixteen in free roam

With more than eight in a room the server tells each driver about the others by distance (`due` in `wire.js`): the nearest six within 60 m thirty times a second, the rest there fifteen, up to 150 m ten, beyond that five. A car that is not due is only named, so nobody disappears. Measured with `tools/room-load.cjs` (Node 22, cloud Linux, all cars within 24 m, the worst case): 51 KB a second for each of 16 players against 39 for each of 8, server tick P95 6.6 ms against 6.5.

## What travels

A car's state has 54 values. 26 of them are its vehicle and parts, which hardly ever change. `wire.js` sends those once, in a `fits` message, and again when they change or someone new arrives. The regular packets then hold short rows with rounded numbers, and a driver's own car comes back as four values. A full race of eight cars came down from 62 to 43 KB per second for each player. Browsers still send the full state, and rows of the old length are read as they are.

The room server also runs the items. `items.js` holds the boxes, the odds and what happens on the road, and works from the car positions that browsers send anyway. It sends news of boxes, traps and hits as `items` messages. Each browser then applies the effect to its own car through `effects.js`, and the computer drivers' thread uses the same file for theirs. Spins, flips and shrinking are only drawn (`tumble`), so a hit car keeps its line and its driver keeps the view. `raceitems.js` draws it all, `itemmodels.js` holds the models and `racefx.js` the smoke, dust and sparks. Browsers send `hold` when the button goes down, `use` with a direction when it comes up, and `look` when their sparks, boost or trick change, so others see them. Boosts, boxes and cogs show at once in the driver's own browser, and the server's answer corrects them.

`kart.js` is how cars drive in a race: drifts, boosts, starts, tricks, slipstreams, boost pads and the help that keeps them on their wheels. It runs on top of the physics once per step, in the browser for its own car and in the computer drivers' thread for theirs. Nothing outside race mode loads its rules. `music.js` plays the race music from notes, with no sound files.

Computer drivers run on the server with the same physics as the players. `crew.js` picks them and talks to `botthread.js`, one worker thread for all race rooms, which starts with the first race and ends when the last race room closes. `bots.js` drives the cars. The room server passes on their positions in the players' own packet format, so browsers treat them as any other car, and sends the thread the players' positions for contact. They press the same drift button as a player, so their slides, sparks, stunts and boosts come out of `kart.js`; `PLAY` in `bots.js` says how often each level does it. On Medium and Hard, `line.js` works out the racing line and the braking points, up to the speeds in `speeds.js`. `tools/race-speeds.mjs` finds those speeds by trial runs. Run it again after a big change to a track or to a car's handling. Before each race the thread times a short trial and keeps only as many drivers as fit in half a processor core. If the thread fails, the race goes on without them.
