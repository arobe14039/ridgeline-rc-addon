# Ridgeline RC

## Startup and updates

The loading screen shows vehicle previews and driving tips while the engine starts. The percentage counts completed tasks, including texture decoding, physics, terrain, vehicle setup, mapping and shader compilation. Large tasks can take longer than small ones. If a required download fails, select **Retry loading**.

Changing course shows its own loading screen. It lifts when the course, its shaders and its pictures are ready to draw. In a room, the other drivers keep driving meanwhile. If part of the scenery cannot be downloaded, the course opens without it and a message says so.

Room links prioritize the current course. The home screen starts on Kitchen Workshop. On a computer the home screen drives past a few places and builds them in stages. Phones, tablets and TVs stay in the Kitchen to save memory. A course is built when you choose it, behind its loading screen, and a computer also keeps the one you just left.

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
| High | Up to 1.6× display scale, depth of field, glow and surface detail | Most desktops |
| Ultra | At least 1.5× display scale up to 4K, widest shadows, longest views | Powerful graphics cards |

Every level lowers its resolution while frames run slow and restores it when they are quick again. Low and Medium also use smaller pictures on objects, and distant vehicles are drawn with fewer triangles. The interface stays sharp, and physics and network rates are the same at every level. Edge smoothing changes when you reload after switching to or from Low.

## Phones, tablets and TVs

The game needs a browser with WebGL 2: Chrome or Edge, Firefox, or Safari 15 and later. TV browsers from about 2022 on should work. An older browser gets a message that says so instead of an empty page. Use the remote's arrows, OK and Back in the menus. Driving needs a controller or keyboard.

A device can only give a browser so much memory, so the game drops courses and vehicles you have left. If the graphics chip resets, the picture returns by itself. If the browser closes the page, the next visit starts one graphics level lower and tells you. If that keeps happening, choose **Low** and close other tabs.

## Race mode

**Race** on the home screen asks you to choose:

- **Create a room** opens a race that you host. Its four-letter room code is shown beside **Invite** in the race lobby, and in the game menu during a race. Read the code out, or use **Invite** to copy a link.
- **Join by code** takes the four letters, in upper or lower case, and joins as soon as the last one is in. On a controller, pick them from the letters on screen. You are told if no race has that code or if the race is full.

The lobby shows the steps to the start. First pick a car, then customize it, then start the race, or ready up when others are in the room. Planes have nothing to customize, so the Flight Cup has two steps.

These rooms do not appear in the lobby list. To let anyone find your race, pick **Listed** before you create the room. A code works while someone is in the room. Up to eight drivers race, both split-screen seats included.

| Cup | Tracks | Vehicles |
|---|---|---|
| Race Circuit | Kitchen Grand Prix, Backyard Supercross, Red Rock Canyon Run and Toybox Grand Prix with 3 laps each | Every car and truck: Gravel Hare 88, Apex 27, Crumpet, Dirt Cricket 200, Skitter 8, Clay Comet 14, Quick Finch 71, Mud Newt, Rock Toad, Hay Bale, Bog Badger 500, Tall Order, Cragjack 4, Dust Baron 52 |
| Flight Cup | Countertop, Backyard, Canyon, Training and Bedroom Rings with 3 laps each | Swift A1, Balsa Biplane, Paper Plane |

In a race the trucks are geared up to the pace of the race cars, so pick whichever you like. Free roam and trials keep their own speeds. The host picks the cup. Choose a vehicle and it drives onto a turntable, ready to be built. There are four reels side by side: **Color**, **Wheels**, **Rear** and **Front**. Each spins up and down without end. Whatever stops in the frame is fitted to the car at once.

- Touch or mouse: flick or drag a reel, tap a part, use the arrows or the mouse wheel. Drag the car to look around it.
- Keyboard: left and right change reel, up and down turn it. **Enter** or **Space** locks the car in, **R** picks parts at random and **Esc** goes back to the cars. In split screen on one keyboard, P1 uses W, A, S, D and Space, P2 the arrow keys and Enter.
- Controller: the left stick or D-pad does the same, the right stick turns the car. **A** locks it in, **Y** picks at random and **B** goes back.

Cars, trucks and the Dirt Cricket 200 have parts of their own, six for each reel with the factory ones. Everyone in the race sees them on your car. A part is neutral or trades one point between Speed, Launch and Grip. A point of Speed is 1% more top speed. A point of Launch is 10% more pull and makes every boost last 8% longer. A point of Grip turns 4% tighter and charges drifts 4% faster. They are weighed against each other, so no build is ahead of another. The readout shows the total. Color is for looks only, and **My paint** keeps the finish from your garage. Wheels, body kits, motors and setups from the garage stay in free roam.

Press **Lock it in**, then **Ready**. **Change parts** in the lobby opens the builder again. The host can use **Start now** once every driver has locked in a car. Someone who has not picked one for 45 seconds is marked **Away?** and no longer holds up the start: they race in a factory car. Changing cups resets everyone's choices. The build lasts for the cup, and your last build of each vehicle is remembered on that device.

- Finishes earn 10, 8, 6, 5, 4, 3, 2 and 1 points. The most points after the last track wins. Equal points go to the better single results. Between races the standings show who moved up and down. When somebody leaves during a cup, a computer driver takes over their car and points from the next race, and gives them back when they return. After the last race the best three stand on a podium at the start line, with the cup's standings beside it.
- After the first track, the leader starts at the back of the grid.
- Drive through every part of the track in order. If you miss a checkpoint, leave the road or get stuck, you are back on it within about two seconds, already rolling. **Recover** (R or B) does it at once. A car on its roof lands back on its wheels by itself.
- The race ends 45 seconds after the first player finishes. Cars still driving are placed by distance.
- If you join during a race, you take over the last computer driver, with its car, place and points. Without one, or near the end of the race, you watch the leader and drive in the next one.
- If your connection drops, the car keeps driving on your screen while the game reconnects, and you are back in the same race with your place and points. A race that everybody dropped out of waits 20 seconds for them. **Leave** gives up your place at once.

### Driving in a race

Races on wheels have a handling of their own. Free roam and time trials are not affected.

| Move | How |
|---|---|
| Rocket start | Press the throttle just after the **2** in the countdown. Too early and the motor stalls |
| Drift boost | Hold **Drift** (Space, Xbox A or the Drift button) while you steer. The tail swings out at once and the car keeps its speed. Keep steering in for a tight bend, let go of the stick for a long one, steer out to slide almost straight. The sparks turn blue, orange, then purple. Let go for a boost: the later the color, the longer it lasts |
| Trick | Tap **Drift** high up in a jump. Steer to roll to that side, or let go of the stick for a flip or a spin. You get a boost when you land. Over a bump, or just before the landing, the button gets a drift ready instead: keep it held and steer |
| Steer a jump | Steer in the air to bend your flight a little, so a crooked jump still lands on the road |
| Leap | On a straight, hold **Drift** without steering. The car winds up and the sparks turn blue, then orange. Let go to leap over whatever lies on the road, with a boost when you land. Steer before you let go and what you wound up goes into the drift |
| Comeback | Tap **Drift** just as the car gets over a hit, or as soon as it is back on the road after a recovery. You get a boost. Only the first tap counts, so time it |
| Shortcuts | Loose ground beside the road slows you down, but not during a boost or on Monster Tires |
| Slipstream | Stay close behind another car for two to three seconds. Streaks grow at the edges of the screen and the **Slipstream** bar fills. When it is full, you get a boost |
| Boost pads | Drive over the orange strips with arrows |
| Gold cogs | Each one gives a little push and raises your top speed a little, up to ten. A hit makes you drop three |

Computer drivers use the same moves: Easy drivers slide through about half the bends, Hard ones through all of them. Medium and Hard drivers leap and come back with a boost as well.

Every vehicle takes the same bends and laps about as fast, but each is good at something: top speed, a quick launch or tight corners. The words under its name say which. Light vehicles get pushed around more and heavy ones less.

There is no brake button to hit by mistake: **Drift** never slows the car, and reverse still brakes. Trucks have gears of their own in races. Drivers far behind get up to 8 percent more speed. On a touch screen the car holds the throttle by itself. Switch that off with **Auto throttle** in **Settings**. Where you are about to run off the road, **Edge help** bends your line back a little. It never works against you in a shortcut with a boost, and you can switch it off in **Settings** under **Controls**. Hold **V**, or press the left stick in and hold it, to look behind you. Each track has its own **race music**, which speeds up on the last lap. You can turn it off under **Sound**.

### Kitchen Grand Prix

This track is built for races and only opens in race mode. The Kitchen Cup in free roam, its time trial and its best times stay as they were. The road is nearly twice as wide as the Kitchen Cup all the way, with tube barriers that turn a car back along the road instead of stopping it.

| Part | What to do there |
|---|---|
| Chalk Straight | Rocket start, two boost pads near the barriers and the first row of boxes |
| Breadboard Sweep | A long banked left. Then pick a side of the toaster: boxes on the left, a boost pad on the right that lines you up with a ramp into the sink |
| The Sink | Down into the basin and 180 degrees around the running tap. Hold one drift all the way |
| Breadboard Jump | Off the end of the board. Tap **Drift** in the air for a trick |
| Tablecloth Turn | The longest drift of the lap, to the right |
| Cereal Tunnel | Between the packets, with a full row of boxes |
| The Hob | A banked left around the gas ring |
| Peppercorn | The tightest bend, to the right |
| Flour Drifts | Three rollers with a jump on each |

Spilled sugar lies inside the bends. It slows a car down, so it is a shortcut only with a boost to spare.

### Backyard Supercross

A dirt track for races only, dug through the garden, with banked bends and big jumps. The Backyard Scramble in free roam stays as it was.

| Part | What to do there |
|---|---|
| Fence Line | Start and finish in front of the gnomes, with two boost pads and six boxes |
| Compost Berm | 180 degrees to the left. Ride high on the bank, where the boost pad is |
| Veg Patch | A shortcut by the lightning sign, left of the berm and under the beans. The mud is deep and there is no speed pad, so only turn in with a boost to spare |
| The Whoops | Four rollers in a row under a huge picnic table. Skim the tops |
| Sprinkler Turn | One long drift to the right over the mown lawn. Three moles live here. The soil trembles before one pops up. Drive over him then and he throws you high enough for a stunt |
| The Tabletop | A ramp for a stunt through three giant hula hoops, with boxes where you land |
| Flowerpot Bend | A steep brick bank to the left |
| The Mound | Uphill under the washing and over a boost pad |
| Duck Pond | The longest leap of the lap, over a paddling pool. Slow cars fall in, splash through and climb out |
| Splash Slide | You land on a wet water slide with two boost pads, under jets of water |
| Stump Split | Left of the stump for boxes, right for a boost pad and a ramp |
| Sandbox | Wide and to the left. An old tire on a rope swings across the exit |
| The Decking | Three bends high on the boards, then down to the line |

Long grass lies along both edges and inside the bends. It slows a car that is not boosting.

### Red Rock Canyon Run

A race-only track in a canyon of painted rock, wide enough for eight cars side by side with items. One lap runs down Main Street, over the slickrock, around Eagle Bend and through the arch, through the river, into the Lost Mine (pass the pillar on either side), over the High Trestle, past the geysers and over a jump back to town. It opens only in races, in the Speed Cup and the Truck Cup. The rally track of Red Rock Pass stays in free roam and time trials.

### Toybox Grand Prix

A race-only track across the floor of the Playroom, wide enough for eight cars side by side with items. One lap runs over the city rug and its jump, up the stacked picture books, across the quilt on top of the bed, off the Pillow Leap, through the orange loop, into the space fort (pass the ring tower on either side), then over the building brick plate, where a **ball swings** over the road from a crane, and a giant piano back to the rug. On the bed, **Sleepy Bear Pass** leaves the road on the left: a soft shortcut without speed pads that pays off only with a boost of your own. The bear asleep beside it kicks now and then. The piano plays a tune as you drive over it. Right after it a **toy train** crosses the road: its lamps flash and its bell rings before it comes. It opens only in races, in the Speed Cup and the Truck Cup. Playroom Speedway stays in free roam and time trials.

### Flight races

The Flight Cup races planes through hoops on all five courses, against other players and computer pilots.

- Everyone lines up on the runway. Hold the throttle at **Go**, take off and fly the hoops in order. The next hoop is orange and the one after it is blue. The first hoop is also the finish of every lap.
- The small gold hoops with arrows are optional. Fly through one for about two seconds of extra speed.
- Stay close behind another plane for a slipstream. The screen says **Slipstream** while it pulls you along.
- If you miss a hoop, fly back through it, or press **Recover** (R or B) to go back to the last one. That also happens by itself after six seconds, and after a crash. If you miss the same hoop again, you start right in front of it.
- Planes that touch push each other aside. They do not crash into each other.
- The biplane and the paper plane get stronger motors for races, so all planes are about equally fast around a lap. The Swift is faster on straights and the other two turn tighter.
- Planes have no parts to build. Pick one and press **Ready**.

**Computer drivers** take places that no player does. In the lobby, the host picks how many to add, from none to a full grid of eight cars, and how good they are: **Easy**, **Medium** or **Hard**. Medium and Hard take the racing line and carry more speed through bends and jumps. They wear random parts, but these are for show: all levels drive on the factory setup, push harder when a player is ahead and ease off a little when they lead. They score points, and are marked CPU in the results. Your last choice is kept for the next room you host. They run on the Home Assistant machine. In testing they used about a fifth of one processor core and 100 MB of memory while a race room was open. A slower machine gets fewer of them.

### Mystery boxes and items

Rows of bright boxes hang across every race track. Drive through one to get a random item. It opens for about a second, and the box is back a second later. You can carry two items: the second waits in the small frame. Use the first with **E** or **X** on the keyboard, **X** on an Xbox controller, or by tapping its picture on a touch screen. On a shared keyboard, P2 uses **/**.

Hold the button to keep a trap, a mouse or a rubber band **behind your car**. It takes the first hit from there. Let go to use it. To send it the **other way**, such as a banana peel thrown up the road, press **Q** (P2: **,**), hold the stick up as you let go of X, or swipe the picture up.

In **last place** no item is ever wasted: with nobody close enough to use it on, it turns into a **boost**, longer the further behind the leader you are. For everybody else an item just does what it does, and one that needs somebody ahead stays until there is one. The last places get boosts, Monster Tires and rockets rather than traps.

| Item | What it does |
|---|---|
| Turbo LiPo | One huge boost |
| Nitro Can | Three boosts |
| Wind-up Mouse | Runs along the road to the car ahead and bumps it |
| Rubber Bands | Three shots that bounce off the edges of the road, ahead or behind |
| Shrink Zapper | Rare. Shrinks everyone ahead, the leader longest. They lose their items, and you can roll over them |
| Robot Vacuum | Rare. Hunts down the leader, swallows them and spits them out |
| Banana Peel | Drop it or throw it. Whoever hits it spins |
| Giant Marbles | A wide spill that spins up to two cars |
| Shock Spring | A big coil spring that flips up to two cars into the air |
| Bubble Wrap | Blocks one hit within 30 seconds, then pops into a boost |
| Mega Magnet | Pulls you to the car ahead and takes an item and three cogs |
| Monster Tires | Seven seconds of huge tires that shrug off everything and roll over other cars |
| Bottle Rocket | Straps the car to a rocket that flies along the road, past everyone in the way |
| Air Horn | Blasts everything close to you, even the Robot Vacuum |

The further behind you are, the stronger the items. The leader mostly gets things to drop or hide behind. A hit spins the car for about a second, but you keep your direction and some speed, and you cannot be hit again for a moment. Computer drivers use items too: on Easy after a while, on Medium and Hard when it pays off, and Hard drivers steer around everything on the road.

On the race tracks the wheels throw up whatever the floor is made of: chalk, flour, grass, dirt, sand, water, lint or toy bricks. It gets more in a drift or a boost, and bursts out from under the car on a landing.

On the four race tracks something also crosses the road in two places each lap: **oranges** roll over the Kitchen Grand Prix, **robot mowers** drive over the Backyard Supercross and a **tire** swings over its Sandbox, the wind blows **tumbleweeds** over the Red Rock Canyon Run and **tin robots** march over the Toybox Grand Prix. Yellow boards beside the road show what is coming. You can hear them when you are near, and the small map shows them as red dots. Whoever runs into one loses a moment and up to three cogs. Everybody sees them in the same place, and there is always a way past.

The host can switch **Mystery boxes** off in the race lobby. Nothing crosses the road then either. Drift boosts, cogs and boost pads stay. Free roam and time trials never have any of this, so saved times stay fair.

**In the Flight Cup** the boxes hang from balloons along the route, in rows of four. Planes get eight items: Turbo LiPo, Nitro Can, Bubble Wrap, Mega Magnet, Air Horn and Shrink Zapper, and two of their own:

| Item | What it does |
|---|---|
| Paper Dart | Flies after the plane ahead and rolls it over. Bubble Wrap, or something held behind the plane, stops it |
| Party Balloons | Leave them hanging behind you or throw them ahead. Whoever hits them rolls over and loses speed |

A hit costs a plane speed for a moment, but you keep the stick and never fall out of the sky. The buttons are the same as in a car.

## Home screen and lobbies

Free roam takes **sixteen drivers** in a room, races take **eight**, counting every split-screen seat. Full rooms appear disabled in the lobby list. If a shared link leads to a full room, choose another lobby or start a private room. A local second player can join once a seat opens.

Peer movement smooths between updates. Recoveries and course changes take effect immediately. The Performance JSON export includes a network section with recent correction distances in simulation meters.

The game opens on the home screen. Nothing is sent to the server until you pick a lobby.

- **Find a lobby** lists open lobbies with their course and driver count. Type to search by name or course. The list refreshes every few seconds.
- **Start a lobby** takes a name of up to 24 characters, a starting course and a visibility. Listed lobbies can be found and joined by anyone who can open the game. Private lobbies never appear in the list. Share the lobby code or room link from the game menu instead. The host can change this while driving, with **Who can join** under **Online**.
- **Quick play** joins the fullest public lobby that has room, or the open session when nobody is driving.
- **Join with a code** takes the four-letter code of any lobby or race. The code is at the top of the Online tab in the game menu. You can paste a room link here too.

A lobby closes when its last driver leaves. Lobby names are visible to anyone who can reach the game, and the list shows at most 50 lobbies. Links that already include a room open straight into that room. Use **Leave to home screen** in the game menu to come back. On a controller, use the D-pad to move, A to confirm and B to go back.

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

[View split screen in Kitchen Workshop](https://github.com/arobe14039/ridgeline-rc-addon/blob/main/docs/split-screen.jpg)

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

Choose **Apex 27** in the game menu. On Kitchen Workshop, reopen the menu and select **Kitchen Cup start** to line up on the straight. The short suspension travel and low chassis suit smooth roads. Use the trucks for steep obstacles.

Accelerate in 4H, turn and briefly hold **Space**, **Xbox A** or **Drift** to slide the rear tires. Release the brake but keep the throttle and steering on to hold the drift. More steering holds a wider angle. Lift off, straighten or countersteer to regain grip. Braking in a straight line stops the car. Try 4L for slower practice laps. The Apex starts with a limited-slip front differential and a locked rear.

The antenna and wing are cosmetic. The smaller body has its own multiplayer contact dimensions, tow points and magnetic pickup height.

## Crumpet

[View the Crumpet in the kitchen](https://github.com/arobe14039/ridgeline-rc-addon/blob/main/docs/crumpet.jpg)

Choose **Crumpet** in the game menu. It is a made-up British roadster of the 1970s with round rear wheel arches, a recessed black grille, a split rear bumper, eight-spoke wheels, white-letter tires and twin racing stripes over the bonnet and boot. The RC antenna is cosmetic.

It drives like the Apex, with less power and grip. Accelerate in 4H, and turn while tapping the brake to slide. The low body suits roads, the Kitchen Cup and Playroom Speedway rather than rock climbs, so offroad trials are for the trucks. The windshield frame is part of the contact shape.

## Gravel Hare 88

[View the Gravel Hare on the Red Rock Rally](https://github.com/arobe14039/ridgeline-rc-addon/blob/main/docs/whirligust.jpg)

Choose **Gravel Hare 88** in the game menu. It is a made-up rally car with a wide body, canards, side vents, splitter, rear wing, roll cage and a full race livery with made-up sponsors. The RC antenna is cosmetic.

It is made for the Red Rock Rally. It grips dirt better than the Apex and the Crumpet, turns harder at speed and settles quickly after a crest. Hold the throttle out of bends, and turn while tapping the brake to slide. Time trials and laps work on every course. Crawls are for the trucks.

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

Every shock, link, axle and drive shaft moves with the wheels. The garage and the race builder fit them like the other cars.

## Bog Badger 500

[View the Bog Badger on Red Rock Pass](https://github.com/arobe14039/ridgeline-rc-addon/blob/main/docs/tussock.jpg)

Choose **Bog Badger 500** in the game menu. It is a made-up utility four-wheeler on 26 in tires and 14 in wheels. The struts, rear arms, drive shafts and springs move with the wheels, and the handlebar turns with the steering. The RC antenna is cosmetic.

It drives in 4H and 4L like the trucks, with a higher top speed, a softer ride and quicker steering. It may enter every race and offroad trial. The wheelbase is short, so on a sharp crest the belly can touch before the rear wheels climb. Back up and take it with some speed.

## Dirt Cricket 200

[View the Dirt Cricket at the Red Rock Rally](https://github.com/arobe14039/ridgeline-rc-addon/blob/main/docs/nettlewasp.jpg)

Choose **Dirt Cricket 200** in the game menu. It is a made-up two-stroke enduro bike from the 1980s with 21 and 18 in wheels and a long fork with plum gaiters. The RC antenna is cosmetic.

Steer and the bike leans in hard, up to about 60 degrees, with no need for the drift button. Turn and tap the brake to slide the rear wheel, then hold the throttle and the steering to keep it sliding. For a wheelie, keep the throttle on and pull back: the **Down arrow** with **W**, the left stick down, or a slide down on the left of a touch screen. In the air, the same controls tilt it to match the landing. If it falls over, the throttle picks it up, and **Recover** works as usual.

It has no low range or differentials. Time trials and offroad trials work on every course.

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
| Red Rock Pass | Dry Lake strip | Canyon Rings |
| Kitchen Workshop | Countertop strip, Paddock strip | Countertop Rings |
| Playroom Speedway | Playmat strip, Bed Top strip | Bedroom Rings |
| Proving Ground | Test strip | Training Rings |
| The Backyard | Patio strip | Backyard Rings |

Ring trials start from the first runway in each row, except Bedroom Rings, which take off from the Bed Top strip. Each is one lap of the flight race on that course, so it is also the place to practise for the Flight Cup. The gold hoops give extra speed here too. Accept the prompt there or pick the trial in the Drive tab. The clock starts on the take-off run and stops when you fly the first ring again. Fly through the rings in order, from either side. The next ring is orange, and an arrow points to it when it is out of view. If you miss one, fly back through it. After a crash you carry on from the last ring with the clock running. Best runs and ghosts work as in the other trials.

### Balsa Biplane

Choose **Balsa Biplane** in the Vehicle tab for a slower, lighter plane, modeled on a rubber-band balsa flyer. The controls, runways and ring trials are the same as for the Swift A1. It lifts off in about half the distance, turns tighter and has a lower top speed, so it suits learning to fly and the tight ring courses. It sits on its tail and tips level as it gathers speed.

### Paper Plane

Choose **Paper Plane** in the Vehicle tab for the gentlest plane: one folded sheet of A4 carried by a clip-on module with two small propellers, modeled on the DIY kits. The controls, runways and ring trials are the same as for the other planes. It lifts off almost at once, is slower than the biplane and turns tighter. It has no flaps. As on the real kit, one propeller runs faster than the other to steer.

Planes cannot tow, be towed or be picked up by the helicopter.

## Time trials

On Red Rock Pass, Kitchen Workshop, Playroom Speedway or The Backyard, drive a ground vehicle up to the start line. A challenge appears with the fastest time. Press **X** on the keyboard or controller, or tap the button on a phone, to accept. Near the line, X accepts instead of shifting or joining split screen. Player two on a shared keyboard presses **/**. Drive on to ignore it. You can also open the game menu and choose **Time trial**.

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

**Red Rock Rally** is in the valley south of Red Rock Pass. Drive through the gap in the ridge behind Dry Lake, or choose **Red Rock Rally** or **Rally start line** in the Drive tab. The loop is about as long as the Kitchen Cup. Ease off before the crests in the Apex, and use the banked outside of each bend.

**The Copperhead** is in Geyser Basin, east of Red Rock Pass. Drive through the stone arch over the east wash, or choose **Copperhead start line** in the Drive tab. It is about a sixth longer than the rally. Cross the timber bridge, pass the filling station, then hold your speed over the crests and dive under the bridge you just crossed. Off the track, look for the geysers: when one starts to splutter, park on it.

## Golden nuts

Ten golden nuts are hidden on each of the five free roam courses: Red Rock Pass, the Kitchen, the Playroom, the Proving Ground and the Backyard. Drive through one to keep it. Every nut can be reached by any truck; some take a climb, a jump or a look behind something. Aircraft can pick them up too.

The game counts what you found, and the map shows it. After seven on a course the map also circles the last three. Nuts stay out of sight during time trials, offroad trials and races. What you found stays on the device, both halves of a split screen share it, and an account carries it to your other devices.

## Jump board

The board between the cardboard jumps on the Proving Ground shows how far you
flew: from where your last wheel left the ground to where the first one touched
it. Every jump on that course counts, with any land vehicle. Your longest one is
kept in this browser. Feet or meters follow the speed unit in Settings.

## Summit bells

Five summits of Red Rock Pass carry a bell in a log gate. Drive under one to
ring it; everybody nearby hears it from where it hangs. A flag marks
each gate from below. After the fifth, all of them play a tune and the round
starts again. Every off-road truck can climb to every bell.

## Floor piano

The mat in the east of the Playroom, beside the Wall Ride, is a piano with two octaves. A wheel plays the key it rolls onto, so driving along it plays a scale. One key glows gold: roll over it, then over the next one, and you play the song on the board. Other keys may sound in between. After the last key the piano plays the whole song, and the board moves on to the next of four. Everybody in the room can play at once.

## Leaderboards and your name

Every race, offroad trial and ring trial has a leaderboard with the three best drivers. It shows at the start line, before and after a run, and under **Online** in the game menu, where each time also names its vehicle. Leaderboards are shared by every room on this server, private ones included. A driver appears once, with their best time in any vehicle.

The game asks for a name of up to 16 characters before you first join a room. Change it on the home screen or with **Name** under Settings. Your times take the new name. In split screen, player two starts with player one's name and P2, and can change it in their own Settings. There are no passwords: two people who use the same name share one row, and so do your phone and computer if you give both the same name.

The server keeps the times and the ghosts of the top three in the add-on's data folder. They survive restarts and updates and are part of Home Assistant backups. Removing the add-on deletes them. If the server is away when you finish, your time is sent the next time you join. A changed course layout, or a handling change that makes old times unfair, starts a fresh leaderboard.

## Offroad trials

Twenty obstacle courses that ask everything of a vehicle: walls, balance beams, seesaws, boulders, gaps and long climbs, high above the ground, joined by wide, banked bends. Each trial has its own obstacles. Any offroad vehicle may enter: the trucks, the Bog Badger, the Dirt Cricket 200, Tall Order, Cragjack 4 and Dust Baron 52. Drive up to the marker posts and accept the challenge, or pick a trial from the Drive tab of the menu. You start in 4H and can shift to 4L at any time.

| Course | Medium | Hard | Extreme |
| --- | --- | --- | --- |
| Red Rock Pass | Prospector’s Trail | Broken Trestle, Black Gold | Devil’s Ladder, Boiling Point |
| Kitchen Workshop | Chopping Block | Sink or Swim, Spaghetti Junction | Tower of Books, The Big Cheese |
| Playroom Speedway | Toy Box Trail, Marble Run | Shelf Life, Off the Record | Block Party |
| The Backyard | Timber Yard, The Hen House | Frame Twister, Beanstalk | The Widowmaker |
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
- Yellow arrows and blue tape mark the way in the Kitchen and the Backyard.
- The medal at the finish says **Time saved** once your time is on the leaderboard, or why it is not.
- During a run, the bar under the clock shows the best medal you can still earn and the seconds left for it. A fault takes 5 seconds off it, and Platinum with it.
- **Drive** in the menu shows your medals in all trials for the vehicle you are in.
- At the finish a card shows your medal and what the next one takes. Press **X** on the keyboard or controller, or tap the button, to go straight to the next trial on that map you have no Gold in. D-pad left still retries.
- The camera sits a little higher than in free roam, and rises further to keep your vehicle in view on steep ways down.
- Attaching a cable or being lifted cancels the run. If you miss a checkpoint, go back for it or retry.

Orange dots on both maps mark where trials start.

## Garage

Select a ground vehicle in the game menu, then open **Garage** with the toolbar, E or Xbox RB. It works like the build screen before a race, with five reels:

- **Color**: nine paints. The Gravel Hare 88 and the Quick Finch 71 keep their livery, so they have no color reel.
- **Wheels**: the race wheels, and here they also drive differently. Some grip more, others roll faster and slide more. Sand paddles stand taller.
- **Body**: complete kits, shown on your vehicle. They are looks only, except that **Rescue** on a truck adds weight and pulls harder with the winch (68 instead of 46 N) and on tows.
- **Motor**: Factory, Torque, Brushless, Modified and Insane. Insane reaches 2.6 times the factory speed in the trucks and the Bog Badger, and 1.9 times in the cars and the Dirt Cricket 200. Race laps and ring runs with Modified or Insane are timed but not saved, so best times stay fair. Offroad trials save your time with any motor.
- **Setup**: one pick for the ride height, springs, gearing and controls together. Trucks have All-round, Climber, Low and Jumper. Cars have All-round, Low, Sharp and Dirt. The Dirt Cricket 200 has All-round, Low and Jumper.

The line beside the name says what a pick does, and the three bars compare the whole build with the factory vehicle. Swipe a reel, tap its arrows, use the mouse wheel, or use the arrow keys or D-pad. Drag the vehicle or use the right stick to look around it. **Drive** (A or Enter) keeps the build and settles the vehicle on nearby stable ground. **Reset** (Y or R) returns to factory parts. **Cancel** (B or Esc) leaves everything as it was. Each vehicle remembers its last build on this device, separately for each split-screen player.

If you built something in the garage before 1.86.0 that these cards cannot make, it stays on your vehicle and on the reels. The build you had on is **My old**, and builds from the numbered slots are **Saved 1** to **Saved 3**. Players who never used the old garage do not see them.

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
| LB / RB | Previous or next tab, or panel in a race lobby |
| LT / RT | Jump to the previous or next group in a long tab |

On a setting with several values, such as **Front diff**, A opens it, left and right change it, and A again keeps it. B brings the old value back. Moving over a setting never changes it.

**Typing**: press A on a text field for a keyboard on the screen. X deletes, Y adds a space, LT is for capitals, RT for symbols, LB and RB move the cursor, View clears the text or shows a password, ☰ is done and B cancels. A real keyboard still types there too.

In the race lobby B only moves to **Leave**, so nobody leaves by accident. In the car builder and the garage, left and right pick the part, up and down change it, A locks it in, B goes back and Y picks at random.

Two things need more than a controller. Stripe's payment page belongs to Stripe and needs a keyboard, a mouse or a phone. Firefox and Safari need one click, tap or key press before they play sound or go fullscreen.

With a mouse or a finger, use the arrows beside a value. On a TV remote, the arrows and OK reach everything and Back goes back.

The first connected driver in each room hosts it. Open the game menu (Esc or Xbox Menu), select **Course** and pick **Kitchen Workshop**, **Playroom Speedway**, **Red Rock Pass**, **The Backyard** or **Proving Ground**. Everyone in the room moves to the new course. Use the D-pad and A on a controller. Drivers joining later load the current course. If the host leaves, the longest-connected remaining driver takes over. Empty rooms and server restarts reset the course to Kitchen Workshop.

Both trucks start in 4H. Shift with G or Xbox X. Use 4L on the ramps and book steps. The edge of the table triggers recovery. Use R or Xbox B to recover manually.

The kitchen panorama and oak texture are adapted from [Brown Photostudio 02](https://polyhaven.com/a/brown_photostudio_02) and [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01) from Poly Haven, licensed under [CC0](https://polyhaven.com/license). The Backyard's ground, wood, rock, bark, bricks and sky are drawn for this game. Its objects and plants are reduced from Poly Haven's CC0 models and painted over: [Searsia Lucida](https://polyhaven.com/a/searsia_lucida), [Nettle Plant](https://polyhaven.com/a/nettle_plant), [Flower Empodium](https://polyhaven.com/a/flower_empodium), [Celandine 01](https://polyhaven.com/a/celandine_01), [Wooden Broom](https://polyhaven.com/a/wooden_broom), [Painted Wooden Bench](https://polyhaven.com/a/painted_wooden_bench), [Wooden Ladder](https://polyhaven.com/a/wooden_ladder), [Hand Truck](https://polyhaven.com/a/hand_truck), [Rubber Boots](https://polyhaven.com/a/rubber_boots), [Planter Box 02](https://polyhaven.com/a/planter_box_02), [Planter Box 03](https://polyhaven.com/a/planter_box_03), [Hatchet](https://polyhaven.com/a/hatchet), [Handsaw Wood](https://polyhaven.com/a/handsaw_wood), [Folding Wooden Stool](https://polyhaven.com/a/folding_wooden_stool), [Exterior Aircon Unit](https://polyhaven.com/a/exterior_aircon_unit), [Industrial Wall Lamp](https://polyhaven.com/a/industrial_wall_lamp), [Lantern 01](https://polyhaven.com/a/Lantern_01), [Baseball 01](https://polyhaven.com/a/baseball_01), [Cleaner Tin 01](https://polyhaven.com/a/cleaner_tin_01), [Compost Bags](https://polyhaven.com/a/compost_bags), [Dandelion 01](https://polyhaven.com/a/dandelion_01), [Dry Branches Medium 01](https://polyhaven.com/a/dry_branches_medium_01), [Fern 02](https://polyhaven.com/a/fern_02), [Flathead Screwdriver](https://polyhaven.com/a/flathead_screwdriver), [Flower Gazania](https://polyhaven.com/a/flower_gazania), [Flower Ursinia](https://polyhaven.com/a/flower_ursinia), [Football](https://polyhaven.com/a/football), [Garden Gloves 01](https://polyhaven.com/a/garden_gloves_01), [Garden Gnome](https://polyhaven.com/a/garden_gnome), [Garden Hose Wall Mounted 01](https://polyhaven.com/a/garden_hose_wall_mounted_01), [Garden Sprinkler 01](https://polyhaven.com/a/garden_sprinkler_01), [Island Tree 01](https://polyhaven.com/a/island_tree_01), [Leather Cleaner Can](https://polyhaven.com/a/leather_cleaner_can), [Lubricant Spray](https://polyhaven.com/a/lubricant_spray), [Measuring Tape 01](https://polyhaven.com/a/measuring_tape_01), [Metal Toolbox](https://polyhaven.com/a/metal_toolbox), [Metal Trash Can](https://polyhaven.com/a/metal_trash_can), [Moon Rock 03](https://polyhaven.com/a/moon_rock_03), [Namaqualand Boulder 03](https://polyhaven.com/a/namaqualand_boulder_03), [Namaqualand Boulder 05](https://polyhaven.com/a/namaqualand_boulder_05), [Old Tyre](https://polyhaven.com/a/old_tyre), [Outdoor Table Chair Set 01](https://polyhaven.com/a/outdoor_table_chair_set_01), [Periwinkle Plant](https://polyhaven.com/a/periwinkle_plant), [Planter Pot Clay](https://polyhaven.com/a/planter_pot_clay), [Plastic Crate 02](https://polyhaven.com/a/plastic_crate_02), [Potted Plant 01](https://polyhaven.com/a/potted_plant_01), [Potted Plant 02](https://polyhaven.com/a/potted_plant_02), [Propane Tank](https://polyhaven.com/a/propane_tank), [Rubber Duck Toy](https://polyhaven.com/a/rubber_duck_toy), [Rusted Spade 01](https://polyhaven.com/a/rusted_spade_01), [Shrub Sorrel 01](https://polyhaven.com/a/shrub_sorrel_01), [Spray Paint Bottles](https://polyhaven.com/a/spray_paint_bottles), [Spray Paint Bottles 02](https://polyhaven.com/a/spray_paint_bottles_02), [Tree Stump 01](https://polyhaven.com/a/tree_stump_01), [Trowel 01](https://polyhaven.com/a/trowel_01), [Watering Can Metal 01](https://polyhaven.com/a/watering_can_metal_01), [Weed Plant 02](https://polyhaven.com/a/weed_plant_02), [Wooden Bucket 01](https://polyhaven.com/a/wooden_bucket_01), [Wooden Crate 01](https://polyhaven.com/a/wooden_crate_01).

Red Rock Pass's rock and sand are drawn by `tools/draw-surfaces.py`. Its boulders, trees, logs and camp gear are built by `desertkit.js`. Its low plants are Poly Haven's CC0 scans [cheiridopsis succulent](https://polyhaven.com/a/cheiridopsis_succulent), [wild rooibos bush](https://polyhaven.com/a/wild_rooibos_bush), [shrub 02](https://polyhaven.com/a/shrub_02), [flower heliophila](https://polyhaven.com/a/flower_heliophila), [flower gazania](https://polyhaven.com/a/flower_gazania), [crystalline iceplant](https://polyhaven.com/a/crystalline_iceplant), [othonna cerarioides](https://polyhaven.com/a/othonna_cerarioides). `tools/pack-scans.mjs <folder> desert` packs them and `tools/paint-textures.py` paints them. What is solid is cut from the drawn shapes: after changing one in `desertkit.js`, run `node tools/build-desert-tops.mjs`.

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

## The Backyard

A fenced garden turned into an RC park, built from the things people use at home: timber, cinder blocks, pavers, bricks, logs, a pallet, half a tyre, plywood and a lot of dirt. Choose an offroad vehicle for the trials around the edge, or any vehicle for the dirt circuit in the middle.

- **Hog Wallow**: a mud bog between timbers. The right side is deeper as you drive in. Keep moving, because mud drags and slows you.
- **Timber Yard**, **Frame Twister** and **The Widowmaker**: three [offroad trials](#offroad-trials) of planks, cinder blocks, logs and stones. The last one climbs the dirt pile and goes on up.
- **The Rockery** and **Tank Trap**: rocks and a muddy canyon to explore.
- **Splash Zone**: plywood ramps in and out of a paddling pool. The water washes mud off the truck. A visit to the garage does too.
- **Backyard Scramble**: the dirt circuit, with rollers, a tabletop, a mud splash, a double and a washboard.

Three boards are missing from the east fence, and it ends short of both corners. Behind it lies the vegetable garden, almost as large as the yard:

- **Harvest Run**: a dirt race track of 413 units, a little longer than the Backyard Scramble. It winds past the scarecrow, over the potato rows, beside the stream and straight through the glasshouse, in at one door and out at the other. It has a timed lap, a ghost and a leaderboard.
- **The Hen House** (Medium): up the hens' ramp, along their perches, over an egg tray and the nest boxes, with the flock looking on.
- **Beanstalk** (Hard): round the foot of a giant beanstalk, over plant labels, flower pots, turning drums, a leaf that waves and seed trays that give way.
- Hens peck about and run from a truck that comes too close, crows leave the scarecrow, a toy tractor pulls its wagon in circles, the water wheel turns, and three moles look out when nobody is near.

## Playroom Speedway

A bedroom floor of 276 × 252 with an orange stunt track made for the Apex 27. Choose **Apex 27**, open the game menu and select **Mega Drop start** to line up at the gate on the bed.

- **Mega Drop**: the ramp follows the flight of a fast car, so stay on the throttle and keep the wheels straight.
- **The Loop**: a turbo booster fires just before it. Hold the throttle and do not steer. Too slow and the car rolls back down or falls from the top. The camera moves to the side while the car is in the loop.
- **Wall Ride**: a 180° hairpin banked at 35°. The side rails hold the Apex on the deck.
- **Gap Jump**: line up on the straight after the hairpin. The landing pad is twice as wide as the track.
- **Chicane**, **Turbo Straight** and the **Sky Helix**: two turns climb 14 units back to the bed.

[View the Playroom circuit map](https://github.com/arobe14039/ridgeline-rc-addon/blob/main/docs/playroom-map.jpg)

The orange circuit has about 1,573 units of deck. After Turbo Straight, follow the outer circuit before returning to the Sky Helix. The game menu also offers four practice starts. They are optional and do not change the course for other drivers.

- **Whoop Alley** starts just before seven rollers. Keep the wheel straight over the crests.
- **Double & triple** leads through Twin Peaks, banked S-turns and the three hoops of Triple Threat. Use the wider landing areas to line up for the next turn.
- **Vortex climb** sends you through a booster and under the spiral. Climb one full turn, descend Sky Dive and cross four more rollers.
- **Big Air** lines you up for a longer double. Ease off before Snake Run, then follow the track toward the bed.

Yellow map sections mark the widened jumps. Blue strips mark boosters. For a closer look at how the game works, see the [designer’s guide](https://github.com/arobe14039/ridgeline-rc-addon/blob/main/docs/game-architecture.md).

Four cardboard jumps with blue tape stand on the open floor: two in a line on the east side, one on the west side and one in front of the door. The big toys in groups are solid.

Three larger things invite a detour. The **Pit Tent** in the west is a blanket over broomsticks, open at both ends. The **Garage** in the southeast corner has a ramp to its roof: park there, or drive off the open side. The **Marble Run** in the south never stops.

Rails only hold the Apex. Trucks drive over them and are too slow for the loop without the booster. Trucks reach the bed in 4L by **Blanket Mountain** on the south side of the bed. The city rug, the skateboard ramp, the storybook steps, the bean bag and the space under the desk are open for free roaming. The block wall on the rug, the bowling pins and the balls are loose and shared with everyone in the room. Cones, parked toy cars, bricks, crayons, marbles and most block towers are loose too. The host can reset them from the game menu.

### The Games Room

The doorway beside the Wall Ride leads into a second room of the same size, where a game night has been left on the floor.

- **Board Game Boulevard** is its time trials track, about 1,583 units a lap. It starts between two towers of dice and runs past the chess pieces, under a playing card, round the pinball corner and the checkers stacks, along the snake and round the prize wheel. Drive up to the start line or pick it in the Drive tab.
- **Marble Run** and **Off the Record** are its two offroad trials.
- **Top Toy Bowl**: drive down the lane, or push a ball. The pins set themselves up again.
- The bumpers in the pinball corner ring and light up when you touch them.

## Kitchen Workshop routes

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
