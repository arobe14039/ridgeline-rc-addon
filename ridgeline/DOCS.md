# Ridgeline RC

## Startup and updates

The loading screen shows vehicle previews and driving tips while the engine starts. The percentage counts completed tasks, including texture decoding, physics, terrain, vehicle setup, mapping and shader compilation. Large tasks can take longer than small ones. If a required download fails, select **Retry loading**.

Changing course shows its own loading screen. It lifts when the course, its shaders and its pictures are ready to draw. In a room, the other drivers keep driving meanwhile. If part of the scenery cannot be downloaded, the course opens without it and a message says so.

Room links prioritize the current course. The home screen starts on Kitchen. On a computer the home screen drives past a few places and builds them in stages. Phones, tablets and TVs stay in the Kitchen to save memory. A course is built when you choose it, behind its loading screen, and a computer also keeps the one you just left.

The game checks for a new release on reconnect and while open. Unchanged textures, fonts, libraries and modules can stay in the browser cache across releases. Your browser can evict these files. Vehicles, courses and GPU programs still need initialization each session.

## Proving Ground

The test floor is a giant cutting mat in an RC builder's garage. North of the runway stand three cardboard jumps, and giant paint tins, rolls of tape and nuts fill the northeast corner. They are solid.

More test gear stands round the edge, each with its own start in the game menu. The **Quarter pipe** along the south edge is a bent sheet of plywood with a deck on top. The **Washboard** in the southwest has 16 rods, each thicker than the last. The **Box tunnel** in the southeast leads into a **Slalom** of seven cones. The speed board beside the braking lane shows your speed over the line and the distance you needed to stop. Cones, tires, paint pots, foam blocks and balls are loose.

East of the mat lies the garage's second bay. An old camper van stands up on stands there, and you can drive underneath it. The **Garage Circuit** runs round the van and under it, 417 units with banked plywood bends, a tabletop jump, rollers and a ramp over the cables. It is a timed lap with a ghost and a leaderboard like the other race tracks. Two offroad trials stand beside it: **Tool Time** along the workbench and **Crash Test** along the garage door. A floor robot sweeps the far end; it will push you out of its way.

South of the mat, through a gap in the barrier, lies the **Physics Lab**, a hall with 39 test stations. They cover speed, braking and steering on a flat field, wet and icy floors, climbs and side slopes from 15° to 45°, kickers, drops, ledges, bumps, a banked turn, a quarter pipe, walls and posts, a low ceiling and loose things to push. Choose **Physics Lab** in the game menu to go to the start of any station. Its shapes and grip values are listed in `app/data/physics-lab.json`, which `tools/build-physics-lab.mjs` writes.

Start a lobby here or select **Proving Ground** as host. Open the game menu again to line up at a station. Use **4L** for the 15°, 25° and 35° grades and the diagonal steps. Use **4H** for the braking lane, jump and skidpad. On the braking lane, brake at the checkered line and read stopping distance from the five-meter marks. The center circle on the skidpad has a 13-meter radius. Distances use simulation units.

The readout shows body roll, peak upward velocity in the first 0.4 seconds after landing, contact loads and slip speeds. Wheel order is left front, left rear, right front, right rear. Open **Performance test** in the game menu's **Settings** and choose **Save report** before changing stations. The lab field holds the latest 90 seconds at 20 samples per second, including suspension lengths. Recovery, moving to another station and changing vehicle restart recording.

## Performance tests

Open the game menu, pick **Settings** and turn on **FPS overlay**, or press F9. It shows FPS, frame times, picture resolution, graphics level and course. Larger screens add CPU and physics time, rendering work and ping. The setting is kept on each device.

Choose **Report and benchmark** for a report. Use **Reset samples** before measuring a new section. **Export JSON** saves the report to your device.

Choose a route and select **Start the drive** to leave the room and start a private automated run. Each route covers 90 seconds of simulation. Keep the tab visible. Repeat the same route and preset for a comparison. The report includes hardware information and your optional device note. [Measurement guide](https://github.com/arobe14039/ridgeline-rc-addon/blob/main/docs/performance.md)

## Graphics levels

Open **Menu → Settings** and choose a level, or **Settings** on the home screen. **F8** steps through them while driving. Your browser saves the choice for this site and shares it between split-screen views. **Auto** is the default. It picks the level for the device: Low on TVs and computers without a graphics card, Medium on most phones, tablets and laptops, High on computers with a graphics card. It goes down a level if frames stay slow, and remembers that. A level you pick by hand is kept.

| Level | Picture | For |
|---|---|---|
| Low | Up to 960 × 540, simple lighting, no shadows | Very old computers |
| Medium | Up to 1600 × 900, shadows and reflections | Laptops and phones |
| High | Up to 1.6× display scale, depth of field, motion blur, sunbeams, glow and surface detail | Most desktops |
| Ultra | At least 1.5× display scale up to 4K, widest shadows, longest views | Powerful graphics cards |

Every level lowers its resolution while frames run slow and restores it when they are quick again. Low and Medium also use smaller pictures on objects, and distant vehicles are drawn with fewer triangles. The interface stays sharp, and physics and network rates are the same at every level. Edge smoothing changes when you reload after switching to or from Low.

## Phones, tablets and TVs

The game needs a browser with WebGL 2: Chrome or Edge, Firefox, or Safari 15 and later. TV browsers from about 2022 on should work. An older browser gets a message that says so instead of an empty page. Use the remote's arrows, OK and Back in the menus. Driving needs a controller or keyboard.

A device can only give a browser so much memory, so the game drops courses and vehicles you have left. If the graphics chip resets, the picture returns by itself. If the browser closes the page, the next visit starts one graphics level lower and tells you. If that keeps happening, choose **Low** and close other tabs.

## Home screen and friends

The home screen shows your vehicle on its map and four choices. **Free roam** starts a drive of your own, **Quick play** joins whoever is out there, **Drive with friends** opens the Friends page and **Settings** the settings.

The game menu has the pages **Drive** (small games, dares, goals, jobs, trials), **Map**, **Vehicle** (vehicles, paint and what sits on the antenna), **Friends** and **Settings**. On the Proving Ground there is also **Tests**.

To drive together, start a drive on the Friends page and give your friends its four letters. They open Friends, wherever they are, and enter the code. The host chooses the map and who can join.

### Horns, greetings and going to a friend

In free roam, outside trials:

| | Keyboard | Controller | Touch |
| --- | --- | --- | --- |
| Horn | H | D-pad right | Tap the middle of the wheel |
| Greetings | V, then 1 to 3 | D-pad left, then up, right or down | Speech button |
| More greetings | V again | D-pad left again | All on one sheet |

**Come here!** marks the place you look at for 20 seconds. **Online** in the game menu lists the drivers: **Go there** puts you down beside one, **Mute** hides what one says, and the host can **Remove** one from the lobby. Planes cannot use **Go there**, because they always start on a runway. The horns are CC0 recordings, listed in the [source list](../tools/horn-recordings.json).

### Moments with friends

In free roam, some things you do together get a name: **Tandem slide**, **Double jump**, **High five**, **Piggyback**, **Close one**, **Convoy** and **Rescue**. Nobody starts them, they just happen. **Online** in the game menu says how each one works and which ones you have had. They are kept on each device.

**Block or report** stands next to each driver in the same list. You do not hear a blocked player any more. The lobby list leaves out lobbies they host, Quick play leaves out every lobby they are in, and they cannot join a lobby you host. If you host, a block also sends them out. Blocked players are kept in your browser and listed below the drivers, with **Unblock**. A report, for a rude name or for bad driving, blocks the player and appears on the **Reports** page of the control room. In public lobbies a rude name is replaced by a number.

### Day and evening

The Kitchen can be driven by day or in the evening, under **Course → Light** in the game menu. The host of a room chooses for everybody. Each host's choice is kept for the next room. In the evening the land vehicles have their headlights on, except the Apex 27 and the Quick Finch.

### Photo mode

In free roam, outside trials and with one player on the screen, open **Photo mode** in the game menu or press P. Alone, the game stands still. With others it goes on.

| | Keyboard and mouse | Controller | Touch |
| --- | --- | --- | --- |
| Turn | Arrow keys, or drag | Right stick | One finger |
| Move | W A S D, or drag with the right button | Left stick | Two fingers |
| Distance | Wheel | LT / RT | Pinch |
| Zoom | Q / E | LB / RB | |
| Look, blur (High graphics and above) | [ ], - + | D-pad | Buttons |
| Take photo | Space | A | Round button |
| Hide the bar | H | X | |
| Back | Esc | B | Arrow |

Use **Fullscreen** on the home screen or under Settings in the game menu to fill the screen. Press it again to leave fullscreen, or use Escape on desktop. Some mobile browsers and embedded game windows do not support fullscreen; open the game in its own browser tab if the browser blocks it.

Use **Text size** under Settings to make every menu Large or Largest. The setting is kept on each device. Menus also grow with the screen, and more on a TV.

Use **Speed** under Settings to switch between MPH and KM/H. MPH is the default. The driving display follows it. Shown speeds are scaled to half of the physics speed, to match how fast the small cars look. This does not change how anything drives.

## Accounts and selling

Accounts are optional. The home screen says whether you are signed in, with **Join free** and **Sign in** beside it. The same place is under **Settings → Account**. Everything is free until the owner turns locks on.

With email connected, a player signs in or joins with a code sent to their address and needs no password. Without it, accounts use a password. An account keeps builds, race setups, best times and a few game settings, and brings them to every device. Graphics, volume and text size stay with each device, and so does the path of a best time that is not in the top 3. A member's name cannot be used by anyone else.

With locks on, guests see what a free account opens, are invited to join after a top 3 time, after their third race and after building a car (once each), and keep their best times on their own device. The shared leaderboard is then for members. A guest's times join it when they sign up.

### The control room

Open the Ridgeline RC page in Home Assistant, turn on **Show in sidebar** and pick **Ridgeline** in the sidebar. The first person to open it owns it. Others with a Home Assistant login need the owner's permission, under **Settings** in the control room. It cannot be reached from the game's own address.

- **Overview**: the main switch for locks, what is left to do before selling, visits, members and sales.
- **Members**: search, edit, block, delete, mark as tester, give or take back unlocks and make password reset codes.
- **Content**: each vehicle and course is Free, Members (free with an account), For sale or Hidden. **Use the suggested split** sets them all at once. Tall Order and the Kitchen are always free, and each race cup keeps at least one free vehicle.
- **Packs and prices**: what players buy. One payment, no subscription. A few packs are there as drafts, not on sale.
- **Sales**: every payment, with refunds and a download.
- **Reports**: who was reported by other players, for what and how often. **Keep out** closes public lobbies and Quick play to that browser; private lobbies still work. **Let back in** undoes it, **Clear** deletes the reports. Reports are deleted after 90 days.
- **Playing now**, **Best times**, **Settings** and **Activity**.

While locks are on, what is **For sale** is not in the vehicle and course lists of a player who does not own it. It is in the **Shop**, on the home screen and in the Vehicle and Course tabs. The Shop shows each pack with pictures and its price. What you buy joins the lists right away. With **Testers only**, just the accounts you mark as testers get the Shop. All others keep everything for free.

Races still visit a course that is for sale. A driver who has unlocked a course can take the whole room there.

To see the game as a new player will, choose **Testers only** and open the address under **See it as a guest** in a private browser window.

### Turning payments on

1. Put the game on the internet at an https address and enter it under **Settings**.
2. Make a Stripe account. Copy a practice key (with `test` in it) to the add-on's **Configuration** tab in Home Assistant and restart the add-on. A restricted key needs write access to Checkout Sessions and Refunds and read access to PaymentIntents and Charges.
3. Mark something **For sale**, make a pack, make your own account a **Tester** and choose **Testers only**. Buy the pack in the game with card 4242 4242 4242 4242.
4. Enter your mail provider on the same **Configuration** tab. Use **Send a test** in the control room.
5. Have a lawyer check the terms, the privacy text and the brand notes under **Content**.
6. Switch on Managed Payments in Stripe, or turn off **Let Stripe handle sales tax** and arrange sales tax yourself. Replace the practice key with the live one. Then choose **On for everyone**.

Stripe can report payments right away if you add a webhook to `/stripe/webhook` with the events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded` and `charge.dispute.created`, and enter its secret. Without it the game asks Stripe every five minutes, and once a day about refunds.

### What is kept

Accounts and sales are in `/data/members/members.db`, with a copy for each of the last seven days. Passwords are stored as scrypt hashes and sign-ins as SHA-256 hashes. Card numbers never reach the server. On a plain http address, passwords cross your home network unprotected, so use https before inviting people from outside.

The server refuses the position, times and course changes of a driver whose vehicle or course is locked. The game files themselves are sent to every browser, so a skilled person could look at locked models offline.

Outside Home Assistant, set `RC_STRIPE_KEY`, `RC_MAIL_HOST` and the others as environment variables, `RC_ADMIN_PORT` for the control room and `RC_ADMIN_FROM` for the one address that may reach it. Whatever is at that address must sign people in and set `X-Remote-User-Id`.

## Local split screen

[View split screen in Kitchen](https://github.com/arobe14039/ridgeline-rc-addon/blob/main/docs/split-screen.jpg)

Start driving in any room. Press **X** on a second Xbox controller or the keyboard, or click **Press X to join** in the upper right. The left view stays with player one. Player two joins on the right at camp and can pick a vehicle in their own menu. Each player has separate garage saves. Both count as drivers in the same online room.

- If a controller disconnects, reconnect it or use an unassigned gamepad. The remaining pad keeps its own seat.
- With two controllers, drive with the first and press X on the second. A controller already driving player one keeps X for shifting.
- With one controller and a keyboard, drive with WASD and press X on the unused controller to give it to player two.
- With one keyboard, player one uses WASD and Space. Player two uses the arrow keys, Enter to brake or drift, Backspace to recover, comma to shift, period to change camera, slash to start a trial or use an item, and the right Shift key for slow, precise throttle. In the helicopter, Enter climbs, the right Shift key descends and slash switches the magnet. In a plane, the right Shift key is the throttle and Enter slows down. Each player's menu lists their own keys. Use the corner button to join while flying, since X strafes the helicopter.
- Select **End split** or **Leave split** to return to one view. Refreshing starts in single player.

Rendering two views uses extra graphics memory and may reduce frame rate.

## Mud Newt

[View the Mud Newt on the trail](https://github.com/arobe14039/ridgeline-rc-addon/blob/main/docs/thistlejack.jpg)

Open the game menu and choose **Mud Newt**. It is a made-up open-top trail crawler with a roll cage, big soft tires and its name on the hood. The RC antenna is cosmetic. The simulation uses game-scale mass, gearing and suspension tuning.

## Rock Toad

[View the Rock Toad on the trail](https://github.com/arobe14039/ridgeline-rc-addon/blob/main/docs/brackenback.jpg)

Open the game menu and choose **Rock Toad**. It is a made-up four-door trail crawler with a loaded roof rack, tools and cans, at the same scale as the Mud Newt and the Hay Bale. The antenna is cosmetic.

## Hay Bale

Open the game menu and choose **Hay Bale**, a made-up classic pickup crawler. The factory build uses green paint, chrome bumpers, a ribbed black bed and five-slot wheels. The flexible antenna is cosmetic. Switch to 4L for slower climbs. The simulation uses game-scale mass, gearing and suspension tuning.

[Front view](https://github.com/arobe14039/ridgeline-rc-addon/blob/main/docs/furrowby-front.jpg) · [Bed and tailgate](https://github.com/arobe14039/ridgeline-rc-addon/blob/main/docs/furrowby-rear.jpg)

## Drifting

Every land vehicle drifts. Turn and tap **Space**, **Xbox A** or **Drift**, then keep the throttle and the steering on to hold the slide. More steering holds a wider angle. Lift off, straighten or countersteer to regain grip. Braking in a straight line stops the vehicle.

Trucks and the ATV drift in 4H once they are rolling. In 4L, at a crawl and on steep faces the same button only brakes, and the touch **Drift** button is hidden in 4L.

## Body movement

Cars, trucks and the ATV lean out of bends, squat when you accelerate, dive when you brake and dip on landings, and the antenna whips along. The dirt bike leans by itself and only squats, dives and dips. This is for looks: it changes nothing about how a vehicle drives, and at a crawl it stays calm.

## Trucks in 4H and 4L

In free roam and in time trials on the circuits, the trucks reach twice the speed in 4H that they have in offroad trials. Shift to **4L** with G or Xbox X for rocks, ledges and careful work: 4L is slow everywhere. Reverse is no faster than before. Offroad trials keep the slower 4H, because their obstacles and medal times are made for it.

## Apex 27 RC drift racer

[View the Apex 27 on the kitchen table](https://github.com/arobe14039/ridgeline-rc-addon/blob/main/docs/apex-27.jpg)

Choose **Apex 27** in the game menu. On Kitchen, reopen the menu and select **Kitchen Cup start** to line up on the straight. The short suspension travel and low chassis suit smooth roads. Use the trucks for steep obstacles.

Accelerate in 4H, turn and briefly hold **Space**, **Xbox A** or **Drift** to slide the rear tires. Release the brake but keep the throttle and steering on to hold the drift. More steering holds a wider angle. Lift off, straighten or countersteer to regain grip. Braking in a straight line stops the car. Try 4L for slower practice laps. The Apex starts with a limited-slip front differential and a locked rear.

The antenna and wing are cosmetic. The smaller body has its own multiplayer contact dimensions, tow points and magnetic pickup height.

## Crumpet

[View the Crumpet in the kitchen](https://github.com/arobe14039/ridgeline-rc-addon/blob/main/docs/crumpet.jpg)

Choose **Crumpet** in the game menu. It is a made-up British roadster of the 1970s with round rear wheel arches, a recessed black grille, a split rear bumper, eight-spoke wheels, white-letter tires and twin racing stripes over the bonnet and boot. The RC antenna is cosmetic.

It drives like the Apex, with less power and grip. Accelerate in 4H, and turn while tapping the brake to slide. The low body suits roads, the Kitchen Cup Speedway rather than rock climbs, so offroad trials are for the trucks. The windshield frame is part of the contact shape.

## Gravel Hare 88


Choose **Gravel Hare 88** in the game menu. It is a made-up rally car with a wide body, canards, side vents, splitter, rear wing, roll cage and a full race livery with made-up sponsors. The RC antenna is cosmetic.

It grips dirt better than the Apex and the Crumpet, turns harder at speed and settles quickly after a crest. Hold the throttle out of bends, and turn while tapping the brake to slide. Time trials and laps work on every course. Crawls are for the trucks.

## Quick Finch 71

Choose **Quick Finch 71** in the game menu. It is a made-up open-wheel grand prix car at 1:10 with a halo, wishbones, front and rear wing, floor, diffuser and a full livery with made-up sponsors. The RC antenna is cosmetic.

It is the fastest car in the game: about 75% faster than the Apex 27 in free roam and time trials, and quicker than any truck. Its wings press it down, so it grips harder the faster it goes, and they keep it level over crests. Ease off well before a tight bend. In races it comes down to the pace of the others, so every car can still win. Its belly is low, so offroad trials are for the trucks.

## Ridgeline originals

[View the five originals](https://github.com/arobe14039/ridgeline-rc-addon/blob/main/docs/originals.jpg)

Five vehicles designed for this game. They follow the proportions and working parts of real RC machines, with their own bodies, names and made-up sponsors. No real maker's name, logo or livery is on them.

| Vehicle | Kind | What it is good at |
|---|---|---|
| **Tall Order** | Solid-axle monster truck | Pops wheelies from a standstill, rides them, and flips quickly in the air |
| **Skitter 8** | Four-wheel-drive race buggy | Jumps far, levels easily in the air and lands softly |
| **Clay Comet 14** | Winged dirt sprint car | Hangs its tail out on the throttle alone, no drift button needed |
| **Cragjack 4** | Tube-frame rock bouncer | Steers with all four wheels and climbs what stops the other trucks |
| **Dust Baron 52** | Long-travel desert race truck | Stays calm and fast over ruts, rollers and big landings |

- **Wheelies** in Tall Order work as on the Dirt Cricket 200: keep the throttle on and pull back, with the **Down arrow** and **W**, the left stick down, or a slide down on the left of a touch screen. Push forward to drop the nose.
- **Clay Comet 14** slides when you give full throttle with more than half steering. Ease off the throttle and it grips again. The wing presses it down the faster you go.
- **Dust Baron 52** goes into a long slide by itself when you hold full throttle and full steering in free roam. Ease off either one and it grips again.
- **Tall Order, Cragjack 4 and Dust Baron 52** have 4H and 4L and may enter every offroad trial. All five run the races and time trials, and drift with the drift button like every land vehicle.

Every shock, link, axle and drive shaft moves with the wheels. 

## Bog Badger 500


Choose **Bog Badger 500** in the game menu. It is a made-up utility four-wheeler on 26 in tires and 14 in wheels. The struts, rear arms, drive shafts and springs move with the wheels, and the handlebar turns with the steering. The RC antenna is cosmetic.

It drives in 4H and 4L like the trucks, with a higher top speed, a softer ride and quicker steering. It may enter every race and offroad trial. The wheelbase is short, so on a sharp crest the belly can touch before the rear wheels climb. Back up and take it with some speed.

## Kestrel H1 rescue helicopter

Choose **Kestrel H1** in the game menu on any course. Release the controls to hover. The Controls button lists the pilot controls in place of the truck garage.

| Action | Keyboard | Xbox |
| --- | --- | --- |
| Forward and reverse | W / S | Left stick up / down |
| Strafe | Z / X | Left stick left / right |
| Turn | A / D | Right stick left / right |
| Look up and down | | Right stick up / down |
| Rise and descend | Space / Shift | RT / LT |
| Reel in and pay out | Q / F | D-pad up / down |
| Toggle magnet | T | X |
| Cycle camera | C | Y |
| Recover | R | B |

For a pickup, switch to the overhead view and hover above a truck. The starting altitude and line length work on flat ground. Use the winch to position the puck near the roof. Switch the magnet on to grab the nearest available truck within 1.3 game units. No driver approval is needed. An armed magnet glows green and the HUD shows the attached driver's number. Ascend, carry the truck, lower it gently and switch off to release. The magnet swings with your flying, so slow down early and let it settle, or reel in for a shorter, quicker swing. The line adjusts from 0.75 to 12 game units. Carrying a truck reduces climbing and forward speed.

Drivers can detach with T or RB. The magnet ignores aircraft, trucks in the garage and vehicles already on a line. A disconnect, recovery or vehicle change also releases the load. Truck-to-truck towing still requires acceptance.

## Swift A1 stunt plane

Choose **Swift A1** in the Vehicle tab on any course. It waits on the nearest runway. It is modelled on 60 inch balsa and film aerobatic planes, and sits on its tail wheel until it gathers speed. Hold the throttle and it lifts off about halfway down the strip. Pull back to leave sooner.

| Action | Keyboard | Xbox | Phone |
| --- | --- | --- | --- |
| Throttle | W | RT | Throttle |
| Slow down, flaps, brakes | S | LT | Slow |
| Roll | Left / Right arrow, numpad 4 / 6 | Left stick left / right | Slide the wheel sideways |
| Climb and dive | Down / Up arrow, numpad 5 / 8 | Left stick back / forward | Slide the wheel down / up |
| Rudder | A / D | LB / RB | |
| Back to a runway | R | B | Recover button |

The stick sets how fast the plane rolls and pitches. To turn, roll to one side and let go: the plane holds the bank, comes round, and slowly levels itself. Pull back while banked to tighten the turn. The rudder swings the nose for small corrections and steers on the ground. With two players on one keyboard, A / D and Left / Right roll instead.

Keep holding the stick for a roll or a loop. The readout beside **ALT** says when you are at stunt height, 4.5 game units. Below it the plane will not roll over. Outside loops, nose down, need 15.

To land, line up with a runway and hold the slow control. The flaps come out and the plane settles by itself. Hitting scenery, or the ground too hard, ends the flight and puts you back on the nearest runway. At the edge of a course the plane turns itself around.

| Course | Runways | Ring trial |
| --- | --- | --- |
| Kitchen | Countertop strip, Paddock strip | Countertop Rings |
| Proving Ground | Test strip | Training Rings |

Ring trials start from the first runway in each row, except Bedroom Rings, which take off from the Bed Top strip. Each is one lap of the flight race on that course, so it is also the place to practise for the Flight Cup. The gold hoops give extra speed here too. Accept the prompt there or pick the trial in the Drive tab. The clock starts on the take-off run and stops when you fly the first ring again. Fly through the rings in order, from either side. The next ring is orange, and an arrow points to it when it is out of view. If you miss one, fly back through it. After a crash you carry on from the last ring with the clock running. Best runs and ghosts work as in the other trials.

### Balsa Biplane

Choose **Balsa Biplane** in the Vehicle tab for a slower, lighter plane, modeled on a rubber-band balsa flyer. The controls, runways and ring trials are the same as for the Swift A1. It lifts off in about half the distance, turns tighter and has a lower top speed, so it suits learning to fly and the tight ring courses. It sits on its tail and tips level as it gathers speed.

### Paper Plane

Choose **Paper Plane** in the Vehicle tab for the gentlest plane: one folded sheet of A4 carried by a clip-on module with two small propellers, modeled on the DIY kits. The controls, runways and ring trials are the same as for the other planes. It lifts off almost at once, is slower than the biplane and turns tighter. It has no flaps. As on the real kit, one propeller runs faster than the other to steer.

Planes cannot tow, be towed or be picked up by the helicopter.

## Time trials

In the Kitchen, drive a ground vehicle up to the start line. A challenge appears with the fastest time. Press **X** on the keyboard or controller, or tap the button on a phone, to accept. Near the line, X accepts instead of shifting or joining split screen. Player two on a shared keyboard presses **/**. Drive on to ignore it. You can also open the game menu and choose **Time trial**.

In free roam, hovering pins show where each challenge starts and how far away it is, in feet or meters to match the speed setting. A flag is a race, a mountain is an offroad trial and a plane is a ring trial. Only challenges your vehicle can enter have a pin, except in the helicopter, which sees every race and offroad trial. Pins are hidden during a challenge.

In free roam, the fastest lap anyone has set on that circuit drives round as a gold ghost, whichever vehicle set it. It appears after someone finishes a lap. In a trial it starts when you do, next to the ghost of your own best lap in that vehicle. You start in 4H behind the line. The clock runs from the line, and each finished lap starts the next one.

- The number under your best time compares you with your best lap at each checkpoint. Green is ahead, orange is behind. Until you have one, it compares you with the record.
- A pale blue ghost drives your best lap, and a gold one the record. Yours appears once you have finished a lap and fades when it gets in your way.
- The light dot on the minimap marks the next checkpoint. Cutting past one shows a warning, and the lap only counts if you go back for it.
- **Retry** with B, D-pad left or the on-screen button. **Exit** to free roam with D-pad right or the on-screen X. With a controller connected, both buttons show their D-pad direction.
- The next checkpoint is a pair of green flags with a thin green line between them on the ground. The pair after it waits in orange. When the next one is out of sight, a round green arrow at the edge of the screen points to it and shows how far it is.
- **Recover** (R or B), and every automatic recovery, puts you back at the last checkpoint you passed, facing the right way. So if you miss a checkpoint, press it and drive on. The clock keeps running and there is no penalty. Before the start it takes you back to the start. Practice starts, Return to camp and attaching a cable cancel it. Changing vehicle or parts restarts the trial.
- The clock keeps running while the game menu or map is open.
- Other players drive straight through you, and cannot move seesaws, cones or anything else in your run. The same holds for ring trials and offroad challenges, until you exit to free roam.

Your best lap in each vehicle is saved in this browser, separately for player two in split screen. If storage is full, the time is kept without its ghost. Ghosts are not stored for laps over ten minutes. A changed course layout starts a fresh record.



## Golden nuts

Ten golden nuts are hidden on both maps. Drive through one to keep it. Every nut can be reached by any truck; some take a climb, a jump or a look behind something. Aircraft can pick them up too.

The game counts what you found, and the map shows it. After seven on a course the map also circles the last three. Nuts stay out of sight during time trials, offroad trials and races. What you found stays on the device, both halves of a split screen share it, and an account carries it to your other devices.

## Jump board

The board between the cardboard jumps on the Proving Ground shows how far you
flew: from where your last wheel left the ground to where the first one touched
it. Every jump on that course counts, with any land vehicle. Your longest one is
kept in this browser. Feet or meters follow the speed unit in Settings.

## Leaderboards and your name

Every race, offroad trial and ring trial has a leaderboard with the three best drivers. It shows at the start line, before and after a run, and under **Online** in the game menu, where each time also names its vehicle. Leaderboards are shared by every room on this server, private ones included. A driver appears once, with their best time in any vehicle.

The game asks for a name of up to 16 characters before you first join a room. Change it on the home screen or with **Name** under Settings. Your times take the new name. In split screen, player two starts with player one's name and P2, and can change it in their own Settings. There are no passwords: two people who use the same name share one row, and so do your phone and computer if you give both the same name.

The server keeps the times and the ghosts of the top three in the add-on's data folder. They survive restarts and updates and are part of Home Assistant backups. Removing the add-on deletes them. If the server is away when you finish, your time is sent the next time you join. A changed course layout, or a handling change that makes old times unfair, starts a fresh leaderboard.

## Offroad trials

Twenty obstacle courses that ask everything of a vehicle: walls, balance beams, seesaws, boulders, gaps and long climbs, high above the ground, joined by wide, banked bends. Each trial has its own obstacles. Any offroad vehicle may enter: the trucks, the Bog Badger, the Dirt Cricket 200, Tall Order, Cragjack 4 and Dust Baron 52. Drive up to the marker posts and accept the challenge, or pick a trial from the Drive tab of the menu. You start in 4H and can shift to 4L at any time.

| Course | Medium | Hard | Extreme |
| --- | --- | --- | --- |
| Kitchen | Chopping Block | Sink or Swim, Spaghetti Junction | Tower of Books, The Big Cheese |
| Proving Ground | Tool Time | Crash Test | |

Two more trials stand on the north end of the Kitchen's dinner table. **Spaghetti Junction** (Hard) goes over lasagne, rigatoni, a tilting ribbon of tagliatelle, a belt that runs against you, breadsticks that snap, a giant swinging meatball and a field of ravioli. **The Big Cheese** (Extreme) climbs two steep cheeses, crosses parmesan blocks, a tipping pizza peel and a rounded cheese ridge, then dances over coffee pots and soft mozzarella.

Drive through the pairs of posts in order. Each pair is a checkpoint, and the next one has green flags with a thin green line between them on the ground. When it is out of sight, a green arrow at the edge of the screen points to it. The clock runs from the START banner to the FINISH banner.

- **Faults**: fall off, roll over or leave the course and you are back at the last checkpoint within a moment, with **5 seconds** added. Recover does the same, so use it when you are stuck.
- **Medals**: finishing earns Bronze. Silver and Gold have a time to beat, shown at the start line. Platinum also has to be without a fault.
- Speed is not everything. Climbs and gaps need a run-up. Beams, seesaws and boulders need a steady hand. Lean the vehicle with the stick while it is in the air.
- Beams are as wide apart as the wheels. On the Dirt Cricket 200, ride along one of them.
- A seesaw tips once you are past its middle. Wait for it to come down.
- On the ore lift and in the toaster, stop in the middle and wait. It leaves once you are well aboard. Pushing against the wall can tip you over.
- Dark, worn boards and loose blocks fall a moment after you touch them. Sponges sink while you stand on them. Keep moving.
- Each Hard trial has something heavy swinging across the lane on a rope: a bucket of stones, a mug, a bauble or a tire. Wait at the orange line until it has passed, then drive.
- Stamps, bobbing blocks and spring boards never stop. They start from the same place after every fault, so you can learn the rhythm.
- The rope bridge on Broken Trestle and the trampolines on Shelf Life move under you. Keep a steady pace and steer gently.
- On Tool Time and Crash Test some floors move. The belt sander carries you along, turning rollers pull at the wheels and shaking plates push you sideways. Steer against them early and gently.
- On Beanstalk nothing keeps still. Roll over the labels without stopping, keep your speed on the turning drums and cross the seed trays in one go.
- Yellow arrows and blue tape mark the way in the Kitchen.
- The medal at the finish says **Time saved** once your time is on the leaderboard, or why it is not.
- During a run, the bar under the clock shows the best medal you can still earn and the seconds left for it. A fault takes 5 seconds off it, and Platinum with it.
- **Drive** in the menu shows your medals in all trials for the vehicle you are in.
- At the finish a card shows your medal and what the next one takes. Press **X** on the keyboard or controller, or tap the button, to go straight to the next trial on that map you have no Gold in. D-pad left still retries.
- The camera sits a little higher than in free roam, and rises further to keep your vehicle in view on steep ways down.
- Attaching a cable or being lifted cancels the run. If you miss a checkpoint, go back for it or retry.

Orange dots on both maps mark where trials start.

## Repository updates

If you installed through the Ridgeline RC GitHub repository, check for updates in the Home Assistant app store and update the existing app. Refresh each game tab when the server restarts. Local ZIP installations require a manual update.

## Home Assistant OS

1. Extract the ZIP on your computer. Copy the entire ridgeline folder into the addons share using the Samba share app or another file transfer method. Verify that /addons/ridgeline/config.yaml exists alongside Dockerfile and the app directory. Do not put it in /config or /config/custom_components.
2. Open Settings → Apps → Install app (formerly Settings → Add-ons → Add-on Store). In the three-dot menu, check for updates or reload, then find Ridgeline RC under Local apps. Installation needs internet access to pull Node 24 Alpine. Supported processors are amd64 and aarch64.
3. Install and start the app. Use Open Web UI or open http://homeassistant.local:3188/ in a separate browser tab. Substitute the server's LAN IP if the name fails. If port 3188 is occupied, change the host port in the app's network settings.
4. Friends on the same trusted LAN can open that URL. For a separate session, start a private lobby on the home screen or use New private room, and then share the full URL including the room parameter. Copy from the address bar if clipboard access is unavailable.

## Home Assistant Container

The local app store requires Supervisor. For an ordinary Docker host, from the extracted ridgeline directory run:

    docker build -t ridgeline-rc .
    docker run -d --name ridgeline-rc --restart unless-stopped -p 3188:3000 ridgeline-rc

## Access and privacy

The game has no authentication or Home Assistant integration. Anyone who can reach its port can play. Room URLs separate groups without verifying identity. Keep this port on a trusted network. For remote friends, use a VPN with access limited to this service, or a dedicated HTTPS reverse proxy with access controls. Route the entire hostname to the game, including WebSocket upgrades at /play. Do not expose the Home Assistant dashboard or forward router ports for this game.

The game renders on each player's device. Use a WebGL2 browser. Browser gamepad support may require trusted HTTPS. A reverse proxy with a trusted certificate can provide it. Over plain LAN HTTP, keyboard and touch work. The app stores no accounts or world state. Browser preferences are saved per origin.

## Courses and hosting

### Phone and tablet controls

Touch anywhere on the lower left and slide left or right to steer. The RC wheel moves to your thumb. A short slide gives gentle steering; a longer slide gives full lock. Release to straighten the wheels. Hold **Throttle** with your other thumb to drive; **Brake / reverse** slows the car and then reverses. Slide between the pedals without lifting your thumb. The Apex also has a **Drift** button: slide up to it from Throttle to keep the power on. The round buttons recover the vehicle, change the camera and open Rescue. Tap the gear next to the speed to shift. Touch steering works in portrait and landscape, on every course. Keyboard and Xbox controls are unchanged.

### Air pitch control

During a jump, the steering stick also tilts the car. Push it **left or right** to tilt that way; center it to stop. On the keyboard use **Left** and **Right** or **A** and **D**, and on a phone drag the **RC wheel** sideways. Tilt begins at about half stick, so small steering corrections do not tip the car. If you are still steering from the ground at takeoff, tilt waits about half a second, so center the stick and push again to tilt at once.

For the nose, pull the **left stick back** to raise the nose or push it forward to lower the nose. Keyboard: **Down arrow** raises the nose, **Up arrow** lowers it (use W/S for throttle separately). Phone: drag the **RC wheel down** to raise the nose or up to lower it. Air control responds immediately and strongly while the wheels and body are off the ground, so a short pull visibly corrects a nose dive. It is not auto-leveling: holding input keeps rotating past level. Release to stop requesting pitch torque; push the other way to counter rotation. The helicopter and the loop rail keep their existing handling.

### Playing with only a controller

Every menu, option and text field works with a controller. A button with a symbol on it is pressed by that controller button from anywhere on the screen, and the bar at the foot of each screen lists what every button does right now. The orange item with the white outline is where you are.

| Button | In menus |
| --- | --- |
| D-pad or left stick | Move |
| A | Choose, open or type |
| B | Back or close |
| Menu (☰) | The main button of the screen, such as Resume, Save, Create, Join or Start race |
| X, Y, View | The button that shows that symbol |
| LB / RB | Previous or next tab |
| LT / RT | Jump to the previous or next group in a long tab |

On a setting with several values, such as **Front diff**, A opens it, left and right change it, and A again keeps it. B brings the old value back. Moving over a setting never changes it.

**Typing**: press A on a text field for a keyboard on the screen. X deletes, Y adds a space, LT is for capitals, RT for symbols, LB and RB move the cursor, View clears the text or shows a password, ☰ is done and B cancels. A real keyboard still types there too.



Two things need more than a controller. Stripe's payment page belongs to Stripe and needs a keyboard, a mouse or a phone. Firefox and Safari need one click, tap or key press before they play sound or go fullscreen.

With a mouse or a finger, use the arrows beside a value. On a TV remote, the arrows and OK reach everything and Back goes back.

The host picks the map: open the game menu (Esc or the Menu button), then **Map**. Everybody in the room moves along.

Both trucks start in 4H. Shift with G or Xbox X. Use 4L on the ramps and book steps. The edge of the table triggers recovery. Use R or Xbox B to recover manually.

The kitchen panorama and oak texture are adapted from [Brown Photostudio 02](https://polyhaven.com/a/brown_photostudio_02) and [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01) from Poly Haven, licensed under [CC0](https://polyhaven.com/license). The Backyard's ground, wood, rock, bark, bricks and sky are drawn for this game. Its objects and plants are reduced from Poly Haven's CC0 models and painted over: [Searsia Lucida](https://polyhaven.com/a/searsia_lucida), [Nettle Plant](https://polyhaven.com/a/nettle_plant), [Flower Empodium](https://polyhaven.com/a/flower_empodium), [Celandine 01](https://polyhaven.com/a/celandine_01), [Wooden Broom](https://polyhaven.com/a/wooden_broom), [Painted Wooden Bench](https://polyhaven.com/a/painted_wooden_bench), [Wooden Ladder](https://polyhaven.com/a/wooden_ladder), [Hand Truck](https://polyhaven.com/a/hand_truck), [Rubber Boots](https://polyhaven.com/a/rubber_boots), [Planter Box 02](https://polyhaven.com/a/planter_box_02), [Planter Box 03](https://polyhaven.com/a/planter_box_03), [Hatchet](https://polyhaven.com/a/hatchet), [Handsaw Wood](https://polyhaven.com/a/handsaw_wood), [Folding Wooden Stool](https://polyhaven.com/a/folding_wooden_stool), [Exterior Aircon Unit](https://polyhaven.com/a/exterior_aircon_unit), [Industrial Wall Lamp](https://polyhaven.com/a/industrial_wall_lamp), [Lantern 01](https://polyhaven.com/a/Lantern_01), [Baseball 01](https://polyhaven.com/a/baseball_01), [Cleaner Tin 01](https://polyhaven.com/a/cleaner_tin_01), [Compost Bags](https://polyhaven.com/a/compost_bags), [Dandelion 01](https://polyhaven.com/a/dandelion_01), [Dry Branches Medium 01](https://polyhaven.com/a/dry_branches_medium_01), [Fern 02](https://polyhaven.com/a/fern_02), [Flathead Screwdriver](https://polyhaven.com/a/flathead_screwdriver), [Flower Gazania](https://polyhaven.com/a/flower_gazania), [Flower Ursinia](https://polyhaven.com/a/flower_ursinia), [Football](https://polyhaven.com/a/football), [Garden Gloves 01](https://polyhaven.com/a/garden_gloves_01), [Garden Gnome](https://polyhaven.com/a/garden_gnome), [Garden Hose Wall Mounted 01](https://polyhaven.com/a/garden_hose_wall_mounted_01), [Garden Sprinkler 01](https://polyhaven.com/a/garden_sprinkler_01), [Island Tree 01](https://polyhaven.com/a/island_tree_01), [Leather Cleaner Can](https://polyhaven.com/a/leather_cleaner_can), [Lubricant Spray](https://polyhaven.com/a/lubricant_spray), [Measuring Tape 01](https://polyhaven.com/a/measuring_tape_01), [Metal Toolbox](https://polyhaven.com/a/metal_toolbox), [Metal Trash Can](https://polyhaven.com/a/metal_trash_can), [Moon Rock 03](https://polyhaven.com/a/moon_rock_03), [Namaqualand Boulder 03](https://polyhaven.com/a/namaqualand_boulder_03), [Namaqualand Boulder 05](https://polyhaven.com/a/namaqualand_boulder_05), [Old Tyre](https://polyhaven.com/a/old_tyre), [Outdoor Table Chair Set 01](https://polyhaven.com/a/outdoor_table_chair_set_01), [Periwinkle Plant](https://polyhaven.com/a/periwinkle_plant), [Planter Pot Clay](https://polyhaven.com/a/planter_pot_clay), [Plastic Crate 02](https://polyhaven.com/a/plastic_crate_02), [Potted Plant 01](https://polyhaven.com/a/potted_plant_01), [Potted Plant 02](https://polyhaven.com/a/potted_plant_02), [Propane Tank](https://polyhaven.com/a/propane_tank), [Rubber Duck Toy](https://polyhaven.com/a/rubber_duck_toy), [Rusted Spade 01](https://polyhaven.com/a/rusted_spade_01), [Shrub Sorrel 01](https://polyhaven.com/a/shrub_sorrel_01), [Spray Paint Bottles](https://polyhaven.com/a/spray_paint_bottles), [Spray Paint Bottles 02](https://polyhaven.com/a/spray_paint_bottles_02), [Tree Stump 01](https://polyhaven.com/a/tree_stump_01), [Trowel 01](https://polyhaven.com/a/trowel_01), [Watering Can Metal 01](https://polyhaven.com/a/watering_can_metal_01), [Weed Plant 02](https://polyhaven.com/a/weed_plant_02), [Wooden Bucket 01](https://polyhaven.com/a/wooden_bucket_01), [Wooden Crate 01](https://polyhaven.com/a/wooden_crate_01).


The Kitchen's offroad end uses Poly Haven's CC0 scans [CheeseBox 01](https://polyhaven.com/a/CheeseBox_01), [all purpose cleaner](https://polyhaven.com/a/all_purpose_cleaner), [bananas](https://polyhaven.com/a/bananas), [book encyclopedia set 01](https://polyhaven.com/a/book_encyclopedia_set_01), [brass pot 01](https://polyhaven.com/a/brass_pot_01), [brass pot 02](https://polyhaven.com/a/brass_pot_02), [croissant](https://polyhaven.com/a/croissant), [food apple 01](https://polyhaven.com/a/food_apple_01), [food ginger 01](https://polyhaven.com/a/food_ginger_01), [food lime 01](https://polyhaven.com/a/food_lime_01), [hamburger buns](https://polyhaven.com/a/hamburger_buns), [jug 01](https://polyhaven.com/a/jug_01), [lemon](https://polyhaven.com/a/lemon), [long life food](https://polyhaven.com/a/long_life_food), [multi cleaner bottle](https://polyhaven.com/a/multi_cleaner_bottle), [rubber duck toy](https://polyhaven.com/a/rubber_duck_toy), [sungka board 02](https://polyhaven.com/a/sungka_board_02), [sweet potato](https://polyhaven.com/a/sweet_potato), [tea set 01](https://polyhaven.com/a/tea_set_01), [vintage electric kettle](https://polyhaven.com/a/vintage_electric_kettle), [wicker basket 01](https://polyhaven.com/a/wicker_basket_01), [wooden bowl 01](https://polyhaven.com/a/wooden_bowl_01), [wooden cutting board](https://polyhaven.com/a/wooden_cutting_board), [wooden spoon](https://polyhaven.com/a/wooden_spoon), [yellow onion](https://polyhaven.com/a/yellow_onion) and the texture [hessian 230](https://polyhaven.com/a/hessian_230).

The Kitchen's coffee cans and oranges are adapted from the scans 002_master_chef_can and 017_orange in the [Yale-CMU-Berkeley (YCB) Object and Model Set](https://registry.opendata.aws/ycb-benchmarks), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: simplified shapes, lamp reflections removed from the pictures, colors adjusted, peel texture added, and the can's label replaced with a made-up one. The tires use Poly Haven's CC0 scan [old tyre](https://polyhaven.com/a/old_tyre). `tools/build-kitchen-props.py` builds them, then `tools/relabel.mjs` prints the label.

Most groceries, crockery, food and toys of the free roam Kitchen are now the project's own models, made by the formulas in `tools/wares/`. The scans named above and below remain in use for some cartons, cloths, the horse, the seed board, the coffee cans and on other courses.

Most of the Kitchen's other groceries, crockery and toys are adapted from [Google Scanned Objects](https://research.google/blog/scanned-objects-by-google-research-a-dataset-of-3d-scanned-common-household-items/) by Google Research, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The toaster, bowl and kitchen tools on the Kitchen Grand Prix are from the same set, and its brass pans are CC0 scans from Poly Haven. The Playroom's wooden toys, toy planes and basket are from the same set too, painted over by `tools/paint-playroom.py`. The Kitchen's soup, tuna and meat cans, mustard, sugar, gelatin box and puzzle cube are from the YCB set above, and its cakes, kiwi, pomegranate and avocado are CC0 scans from Poly Haven. Changes: simplified shapes, smaller pictures, some sets split into single toys, some sizes changed, all packaging replaced with made-up brands, and maker names, logos and characters removed from the toys and crockery. The Backyard's toy lifeboat, shark, dinosaur, hat, dog bowl, mallet, flashlight and clamp are from the same set, listed in `tools/pack-scans.mjs`. `tools/build-larder.mjs` lists the others by name. The new labels are drawn by `tools/label-art.js` and put on by `tools/relabel.mjs`. Every product name on the five courses is made up.

## Sound

On iPad, tap the game once after opening it from the Home Screen. In **Settings → Sound**, turn **Sound** on, set the **Volume** and tap **Test sound** for a short note. If it stays silent, check media volume and the selected output in Control Center. Older iPadOS releases may also require Silent Mode to be off.

Sound starts after the first press. Current versions of Chrome and Edge count a controller button. Firefox and Safari need one click, tap or key press, and the game says so if a controller button was not enough. If Chrome or Edge stays silent too, open the site settings from the icon beside the address and set Sound or Media autoplay to Allow. Settings has a Sound switch, saved in this browser. Sound pauses in menus and the garage.

- Motors: every land vehicle has the same electric RC motor, a soft whine inside light gear and wheel noise. Pitch follows the real motor speed, so gearing and motor upgrades change it. It is loudest while you speed up and settles to a quieter hum at speed. Hold the gas in the countdown of a race and it revs while the car waits.
- Tires sound different on dirt, rock, grass, mud, water, wood, paper, plastic track and carpet, and when they slide.
- Landings, crashes and loose objects use recordings of real wood, plastic, tin, glass, stone and more.
- The helicopter has blade slap and gear whine. The plane has propeller snarl and wind that build with speed.
- Each course has a quiet background, and indoor courses echo a little.

Bubble wrap and the race items are public domain (CC0) recordings of real things. Parts of nine sounds, such as the drift charge and the zapper, are made in `tools/made_sounds.py` instead. The [source list](../tools/item-recordings.json) names each one from Freesound with its author and page. `tools/item-cards.cjs` renders the pictures of the items and `tools/build-item-sounds.py` makes their sounds.

The music, the background of each course, the sliding tires, the mud, the floor piano, the summit bells and sounds that belong to one place are CC0 recordings too. The songs are by Zane Little Music, LushoGames and Joth. The [source list](../tools/place-recordings.json) names every one, and `tools/build-places-and-music.py` cuts them into loops, and `tools/build-mud.py` makes the mud.

The recordings are public domain (CC0), by [Kenney](https://kenney.nl) and authors on OpenGameArt and Freesound. Motor, gear, steering and aircraft loops use six [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) recordings. The [source list](../tools/rc-recordings.json) includes authors, original pages, download links and SHA-256 checksums. `tools/build-motor.py` makes the motor from a real RC car and adds its whine, and `tools/build-rc-audio.py` filters, blends and loops the rest. `tools/build-sounds.py` makes the tire rumble, impacts, fire, water and crickets.

## Controller rumble

Every vehicle shakes the controller: landings, crashes, rough ground, sliding tires, the engines of the dirt bike, the Bog Badger and the V8 trucks, the pull of a hard turn in a plane, and the helicopter's rotor and magnet. The start lights, laps and items of a race are felt too. In split screen each player's controller follows their own vehicle.

**Menu → Settings → Controller → Rumble** steps through Full, Low and Off, and shakes once so you can feel the strength. The setting is saved in this browser, separately for player two. The controller stays still in menus and while you drive with the keyboard or touch.

Which devices can do this depends on the browser:

- **Windows**: Chrome and Edge, with an Xbox controller. Where the browser offers the trigger motors, braking slides are felt in the left trigger and wheelspin in the right.
- **Android 12 or later**: Chrome, if Android offers both rumble motors of the controller. Some controllers only do so over a cable.
- **iPhone and iPad**: not possible. No browser there lets a page use a controller's rumble.
- **Firefox**: not supported. **Mac**: Chrome, Edge and Safari 16.4 or later.

## Kitchen routes

The original workbench sits on a 120 × 154 counter. Open the map with M or Xbox View. Head north to cross Pantry Pass from either end, northwest for flour climbs, or northeast for the dish steps and kitchen towel. The chopsticks are west of the starting area and the citrus slalom is east. Head south in high range to drive the Kitchen Cup loop around the RC pit mat. The circuit is free roam. The [time trial](#time-trials) is optional.

Follow the cream arrows through The Mixer and weave down Whisk Alley. Drift through Batter Bend, straighten up under the pink doughnut and line up for the Waffle Run triple. Ease off before the 180-degree Cocoa Curve. The chocolate doughnut marks the Sugar Rush double. Caramel Hook brings you back to the original jumps.

In the Apex 27, open the game menu and choose **Waffle Run triple** or **Sugar Rush double** to practice either section in 4H. Tap Xbox A or Space as you turn to start a drift.

The dinner table stands against the east side of the counter, at the same height, so you can drive straight across. The **Pizza Run** goes round it: over the cheese ramp past the candle, along the rolling pins, behind the big pizza, over two lasagnes and through the box grater. Start it from the Drive tab or at its pin. The table's middle is free to explore. Pasta, olives and cherry tomatoes are loose.

[Kitchen Cup screenshot](https://github.com/arobe14039/ridgeline-rc-addon/blob/main/docs/kitchen-cup.jpg) · [Course map](https://github.com/arobe14039/ridgeline-rc-addon/blob/main/docs/kitchen-map.jpg)

## Driving physics

All ground vehicles use Jolt. No setup or engine selection is required.

The add-on serves the single-threaded WebAssembly build locally, including over LAN HTTP. The file vendor/jolt-1.1.2.js is dist/jolt-physics.wasm-compat.js from [jolt-physics 1.1.2](https://www.npmjs.com/package/jolt-physics/v/1.1.2), distributed under the MIT license in vendor/JOLT-LICENSE.txt.

Jolt integrates the chassis and four wheel hubs at 180 Hz. Four travel-limited slider constraints provide spring and damper response. Each hub carries 4% of total mass and the chassis carries 84%. The vehicle build supplies mass, inertia, spring rate, damping and travel. Suspension positions feed the visible wheels and multiplayer snapshots. The original RC code still samples terrain and calculates tire, drivetrain, shell and multiplayer forces.

## Tires and differentials • Phase 3

Select **Front diff** or **Rear diff** to cycle modes. Trucks start with both axles locked. Changes apply immediately and save separately per truck in this browser.

- **Locked** keeps both wheels on that axle at the same speed. Use it to climb when a tire lifts.
- **Limited slip** uses a clutch to resist large differences in wheel speed while allowing some movement through turns.
- **Open** allows the inside and outside wheels to turn freely at different speeds. A tire with little grip can spin away power.

The transfer case stays locked. The RC solver samples the center and shoulders of each tire, applies load and combined slip limits, and couples each wheel’s reaction to the motor and axle. Flour, smooth dishes, towel fabric, the race circuit and sandstone use estimated grip values. These are simulation settings, not measured tire data.

## Shared course physics and rescue · Phases 4–6

The Home Assistant add-on runs one Jolt simulation per occupied kitchen. Drivers can knock over four loose cans, roll fruit and pencils and move books. Cones and trail signs tip over, and skewer flags bend. The four support cans stay fixed. The deck and approaches flex with truck weight. Each room shares object poses and bridge motion. Objects off the table respawn. The host can choose **Put everything back** in the Course tab to restore the setup and clear cables. The course resets when the last driver leaves.

The server uses simplified truck shapes to push objects. Jolt runs vehicle dynamics on each player’s device. Tires can ride over moving books, pencils and fallen cans. Loose objects are not a fully two-way rigid-body simulation. Latency can affect contact. The older half of Red Rock Pass retains its original terrain.

Open **Rescue** on any course with T, Xbox D-pad up or the on-screen button. Choose an orange anchor by compass bearing and distance. To tow, park ahead of another driver within 32 game units and choose **Tow driver**. They have 20 seconds to open Rescue and accept. The line connects your rear bumper to their front. Release the throttle on the towed truck to freewheel. The driver who initiated the line controls its length.

- Hold Q or D-pad up to reel in. Hold F or D-pad down to pay out. Touch players can hold the on-screen buttons.
- Press T, RB or **Detach** to release. RB opens the garage again once the line is off. Either driver can detach. Recovery, garage entry, excess stretch, disconnects and course changes clear the line.
- Choose **Right truck** to set the truck upright where it sits. R or Xbox B still returns to a recent stable spot.
- All builds have a basic 46 N line. Fit the front winch bumper for 68 N anchor pull or the rear tow package for 68 N towing pull.

The server decides cable ownership, tension, bridge loading and shared item positions. It runs the prop world at 30 updates per second with two physics substeps. Truck motion and terrain contacts stay on the players’ devices at 180 Hz. An active kitchen requires more server memory and CPU than the previous position relay.
