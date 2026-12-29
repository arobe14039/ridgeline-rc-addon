# The Physics Lab

Every vehicle of the browser game is driven through the same scripted tests, and what it does is written down as numbers. A rebuild in another engine runs the same tests and is held against them.

| File | What it is |
| --- | --- |
| `ridgeline/app/data/physics-lab.json` | The hall: places, shapes, grip, loose things, with a `version` |
| `tools/physics-lab/tests.json` | The tests: start, inputs over time, what is measured |
| `tools/physics-lab/signals.mjs` | The only place where numbers are worked out, for both games. Knows nothing of either |
| `tools/physics-lab/goals.mjs` | How close a rebuild should come |
| `tools/physics-lab/drive.mjs`, `run.mjs` | Drive the browser game's vehicles, without a browser |
| `tools/physics-lab/compare.mjs` | Holds recorded rows of a rebuild against the browser game |
| `docs/physics-lab/<vehicle>.json` | The browser game's numbers: `values`, `spread`, `goal` for each test, and the vehicle's model data |

    node tools/physics-lab/run.mjs all                       every vehicle, about 4 minutes
    node tools/physics-lab/run.mjs whirligust-88 --series dir   also the rows, 60 a second
    node tools/physics-lab/compare.mjs whirligust-88 rebuild.json --report out.md

Run it again after a change to physics, models or the hall: the numbers are of one version of the game (`game` and `layout` in each file). Free roam tuning, stock parts. Races have their own help and boosts and are not covered.

## Units and signs

Metres, seconds, radians. y is up. At yaw 0 the nose points to -z, and yaw grows to the left. Steering left, leaning left and nose up are positive. Wheel loads are per kilogram of the vehicle (m/s²): all four at rest add up to 9.81. Quaternions are x, y, z, w. The position is the body's origin, at the suspension mounts, not the center of mass: that lies `massDrop` below it.

## A test

- `station`: its start in the hall. `open` is any level floor with grip 1, without walls and large enough: 400 by 400 fits all. Its start is x 0, y 0, z 0, yaw 0. Most driving is measured there, because the turns at top speed are wider than the hall. On the hall's flat field the same tests give the same numbers.
- `for`: which vehicles. `land` if left out. `fourwheel` is all but the bike, `wheelie` is Tall Order and the bike, `plane`, `heli`.
- `low`: gears in 4L.
- `start`: `along` metres ahead of the station's start (negative is behind), `left` of it, `turn` radians to the left. The vehicle stands there at rest on its settled springs. With `lift`, `roll` or `pitch` it hangs that much above its place at rest, wheels fully down, and is let go. `speed` gives it that speed at once, wheels turning to match, along its nose, or along `way` radians left of the station's heading.
- `prepare`: parts that are driven before the clock starts. Each ends at its `until`: `seconds`, or as soon as `speed` (forward) or `along` (metres ahead of the station's start) is reached, at the latest after `atMost` seconds (20 if left out). Nothing is recorded.
- `seconds`, `drive`: the test itself. t is 0 where it starts.
- `other`: a second car with its own start and drive. It is free to roll, with no throttle and no brake, unless `drive` says otherwise. `same` is the same kind.
- `measures`: see below. `of:"other"` is about the second car or the loose object.

`keys` are `[t, gas, steer, brake, pitch stick, roll stick]`. Values left out are 0. Each key holds until the next, or with `between:"line"` they are joined by straight lines. Gas runs from -1 to 1, the brake is on or off. In a car the steering stick also tilts it in the air, so the roll stick is always equal to the steering. Aircraft use the columns like this: planes gas, steering, nothing, pitch, rudder; the helicopter gas, turn, nothing, lift, strafe to the right.

Two small drivers may take over a column, each step:

- `speed` v: e = v - forward speed; sum = clamp(sum + .6 * e * dt, 0, 1); gas = clamp(.6 * e + sum, .02, 1). The sum starts at 0 at the first `prepare` and is kept from part to part. With `hold` it lets go after that many seconds of the test and the keys take over.
- `line`: steer = clamp(-.12 * left - 1.5 * turned, -1, 1), with `left` the metres to the left of the line through where the vehicle was placed along the station's heading, and `turned` the radians the nose points left of it. 0 while no wheel is loaded.
- `circle` {x, z, r}, for the banked turn: `line` up to z; then, while z is smaller, steer = clamp(atan2(wheelbase, r) / lock + .3 * (distance from the middle - r) - 1.5 * turned, -1, 1) with `turned` against the direction of the circle; then a line again on the way out at x - r, heading +z.

## What is recorded

60 rows a second, the first at t 0, each after the step that ends at its time. The columns are `base` in `signals.mjs`:

t, the five inputs as applied, x y z, qx qy qz qw, vx vy vz (of the body's origin), wx wy wz (turn rate, world axes), wheelAngle (front, left positive), then for the wheels lf, lr, rf, rr: length (mount to hub, so a longer value is a wheel further down), load, spin (surface speed, m/s, forward positive), and hit (the hardest knock since the last row in m/s, 0 if there is none).

A file of them for `compare.mjs`:

    {"vehicle":"whirligust-88","layout":3,"tests":{"launch":{"heading":0,"floor":0,"columns":["t",...],"rows":[[0,...],...],"other":{...}}}}

`heading` is the station's yaw, `floor` its y. `other` has the same form, with its own heading. A loose object fills t, x to vz and leaves the rest 0.

## What is measured

A measure is `{id, sum, column, unit}` with `from` and `to` in seconds. `derived` in `signals.mjs` says what each worked out column is, `sums` what each sum does. A sum answers null where the thing never happens, for example the time to a speed that is not reached.

## How close is close enough

Each test is run again from up to seven slightly different starts: 5 cm to either side, .01 radians turned either way, 2% less throttle, 3 cm more drop, 2% more speed. `spread` is the largest change. `goal` is the largest of twice the spread, a share of the value (5% for straight line driving, 7% for turning and flying, 10% for drifts, slopes and jumps, 20% for landings, bumps and contact) and a smallest step nobody notices (.15 m, .3 m/s, .08 s, .05 rad, .15 rad/s, 1 m/s²).

`compare.mjs` counts how many numbers are within the goal and within twice the goal, and lists the rest, furthest off first.

## Not covered

Race mode, moving floors, winch and towing, the helicopter's magnet, water and geysers, and parts from the garage.
