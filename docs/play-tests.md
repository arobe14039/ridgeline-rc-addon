# Play tests

`tools/play-test.cjs` opens the running game in a browser without drawing and lets a simple driver play it: every vehicle on every
time trial, offroad trial and ring course it may enter, the ways up, the Kitchen's jobs and the small games. It uses the game's own
controls, clock, checkpoints and resets, so it finds what tests of the rules alone do not.

```sh
PORT=3101 node ridgeline/app/server.cjs &
GAME_URL=http://localhost:3101 OUT=/tmp/play-test node tools/play-test.cjs laps                          # every vehicle, every lap
GAME_URL=http://localhost:3101 node tools/play-test.cjs offroad all big-chill                            # one trial
GAME_URL=http://localhost:3101 node tools/play-test.cjs tasks tall-order,fernowl-71 crown,rice,jam       # jobs and small games
GAME_URL=http://localhost:3101 COURSE=3 node tools/play-test.cjs all                                     # the Proving Ground
```

- A line for each run: done or not, the time on the course, how often the game put the vehicle back and where, errors on the page.
  One JSON file for each run goes into `OUT`.
- `JOBS` pages run beside each other, three if not given. Each takes about 1.5 GB. More than four on a machine with 16 GB crash.
- Trials run faster than real time, 5 to 30 s each. Jobs and small games run in real time, because the room's server moves them.
- A few resets in The Big Chill are normal: its food moves, and the driver does not wait for it. "NOT POSSIBLE" is a fault.
- The driver is simple. Look at the place before you call something a fault of the game: does it drive into a wall on its own?
- `tools/play-test/lines.json` has the middle of each way and the steps of the jobs. `tools/play-test/tasks.mjs` writes it from the
  Unreal version's `scripts/playtest/plan.json`. New jobs and games are added there.

Two more hooks for scripts of your own: `games.aimAt()` is the place the driver heads for in a small game, `games.dareSet` has the dare's own functions.
