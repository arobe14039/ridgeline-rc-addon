# A copy of the Unreal game

Since 1.296.0 this game follows the Unreal version, feature for feature: the Kitchen and the Proving Ground, free roam with time trials, offroad trials, small games, dares, jobs and friends. What the web game had on top was taken out.

## What went

- The maps Red Rock Pass, Playroom and Backyard, and the race tracks.
- Race mode with its cups, computer drivers, items and race car builder.
- The garage with setups, parts and saved builds.
- The Dirt Cricket 200.
- The small and the large map, the rescue menu, the winch and the lobby list.

Saved best times, finds, names and accounts on the server were not touched.

## Numbers that stay

Saved times and messages hold the number of a map and of a vehicle, so the old numbers are never given to something new. Maps: 1 is the Kitchen, 3 the Proving Ground; 0, 2, 4 and the race tracks from 5 on are gone. Vehicles: 0 (Summit) and 9 (Dirt Cricket) are retired. Lists by map or vehicle have an empty place there.

## How to bring something back

The last version with everything is 1.281.0, commit `c570d6d`. To read a file as it was: `git show c570d6d:ridgeline/app/garage.js`. To get one back: `git checkout c570d6d -- <file>`, then add it to `files` in `server.cjs` and hook it up in `game.js`. The whole old game also runs by itself from that commit.

## What stays different from Unreal

Touch controls, the fullscreen button, text size, automatic picture quality, accounts and the control room belong to the browser. Ray traced light, HDR and the choice of a monitor exist only in Unreal.
