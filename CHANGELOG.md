# Changelog

What changed in each version of Tiiny People 3D, newest first. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

Tiiny People 3D began as a copy of Tiiny People 8.4. What came before is in
[that project's changelog](https://github.com/0xStian/tiiny-people/blob/v8.4/CHANGELOG.md).

## [0.9.1] - 2026-12-22

The first version on GitHub.

Tiiny People 3D is a small town that runs by itself, in a real 3D world. Every choice its people make is a question to an
AI model on your [Tiiny](https://tiiny.ai/), every word they say is written by one, and nothing is scripted. You watch it
from above, or you walk among them. The trailer and the pictures are on [the front page](README.md).

**To start it:** `git clone https://github.com/0xStian/tiiny-people-3D` (or unpack the source code at the bottom of this
page), then `python3 tiiny_people.py` in its folder. It takes Python 3.8 or newer, a browser, and a Tiiny. Without a Tiiny
a town runs on stand-in minds: it builds and grows, and nobody talks. For a machine that is always on, there is a
container image: `docker compose up -d`.

### What is in it

- **A land with heights.** Hills, mountains, rivers that run downhill, lakes and the sea, in five climates and four
  seasons, with sun, rain, snow, storm and fog. Uphill is slower, a cliff is a wall, and whoever stands high sees further.
- **A town built before your eyes.** From tents round a fire to houses of brick with a wall round them: scaffolds go up,
  roofs are tiled, windows are lit in the evening, and the years show on the walls. A city can take on a lighthouse, a
  mill, a school or a bathhouse.
- **People like nobody else.** Each has a face, a build, clothes and a nature. They work with tools in their hands, dance
  at a feast, bow their heads at a grave, and their faces show how they are. Sheep, dogs, a cat, wolves, deer and a bear
  live there too.
- **Inside the houses.** Look into any of them from above: the roof fades away, and there is the room with whoever is in it.
- **Walk among them.** Lead one of them and see through her eyes, with the mouse, the touchpad or the keys alone. Go in by
  the doors, and talk to anyone as long as you like.
- **The whole life of Tiiny People 8.4.** They make friends, quarrel, marry, raise children and grow old. They vote on
  customs, fill offices, keep feasts, tell tales and carve their town's story in stone. Something happens every day, and
  every past moment can be watched again.

The versions before this one (0.1 to 0.9) were never published. What each of them brought is in
[the changelog](CHANGELOG.md).

New since 0.9: flaws found while filming the trailer from close by, and graves worth standing at. The engine stays as it
was (1004).

### Changed

- **The project has a home of its own,** [github.com/0xStian/tiiny-people-3D](https://github.com/0xStian/tiiny-people-3D).
  The welcome page and **Settings** lead there, `compose.yaml` takes the image published there, and the front page is new.
- **The graves.** A slab of stone (round, pointed or with shoulders) with a sign (a sun, a tree or a star) and lines cut
  into it, before it a bed of earth with stones round it, and on the bed flowers in the colour they wore. In winter a
  wreath of fir leans at the stone. Until now it was a grey block before a coloured slab.
  (The lighter picture keeps the plain stone, its bed is earth now.)
- **Waterfalls.** Water that falls comes down in threads, white where they break and clear between them, ragged at the
  sides. Until now it was a white sheet, from far away a white slab on the mountain.
- **The lanterns of a feast** are paper with a light in it: brightest in the middle, a dark ring above and below, after
  dark a glow round each, and light on the ground under every string. Until now they were flat bits of colour.

### Fixed

- **Everyone has a stone of their own.** The graveyard has fifteen spots. From the sixteenth death on, a stone stood
  exactly in another: the two flickered, and only one could be pointed at. Now they stand side by side.
- **Doorways one could walk through but not see through.** In houses of brick or stone (from their second size on), in
  the tavern and in the school, the plaster or panelling of the room ran on across the open door: whoever walked in went
  through what looked like a wall. The doorway is open now, and from the street one sees who sits at the table.
- **An axe is swung.** Axe, pick, hoe, stake and hammer moved up and down with the arms but stayed upright, so that a
  blow never fell. Now the tool goes up behind the head, over, and down before the feet, and the leading hand slides
  down the handle with it.
- **No more slits of sky in a mountain at the edge of the land.** The land beyond the edge is drawn with a wider net, and
  between the two nets narrow gaps stood open (up to four metres high on a mountainside).
- **Earth and straw on a slope** (a flower bed, the ground round a pen) broke up into fine noise where the ground curves.
  They show clods and stalks there too.
- **No more dark dashes on the walls of a room.** Indoors at eye level, fine dashes stood on walls, window panes and
  curtains alike: thin edges of the house's outer walls, which one looks exactly along, came through the wall before
  them. Everything built had been drawn a hair nearer than it is, so as not to be lost in the ground; now the ground is
  drawn a hair further off instead, and nothing comes through a wall.
- **Foam, ice and spray no longer glow in the dark.** They got more light at night than anything else that is white. Now
  they are as bright as snow beside them would be, and take on the colour of the evening.

### Checked

- **Unit tests:** 785 tests, all passing on Python 3.14. `tests/run.py` is new: it runs them several at a time.
- **In a browser** (without a graphics card): all 25 checks of the table pass, and `setupcheck.py`, 647 points in all.
  In four lanes at once 21 of the 26 passed at the first go. In the other five, a check had measured before a slow
  picture was there; they wait for it now, and pass beside others too. Seven points are new: a stone for each of the
  dead, nothing drawn nearer than it stands, the lanterns, the land's edge, what is white on the water, tools that come
  down, open doorways.
- **Before and after:** the same views at the same moments in 0.9 and now: an open door in the evening, the tools, the
  graves in summer and in winter, a waterfall, a mountain at the edge of the land, ice after sunset, a feast after dark,
  a lane at night, the town from its tower by day, the valley at night.
- **For your computer** nothing changes: a feast after dark has 2.02 million triangles as before, and without a graphics
  card the first picture is there after 6.0 seconds as before.
- **On GitHub,** with every change: the unit tests on Python 3.8 to 3.15 on Linux, and on macOS and Windows; the
  container image, built and run with Docker.
- **Not tried** with this version: a real graphics card, and a real Tiiny (a town of 0.4.1 ran on one for six of its
  days).

## [0.9] - 2026-12-22

The other half of the new picture: what people have built, what they grow, and the animals they live with. Walls are of
bricks, boards and stone one could count, the forge and the shop stand open to the street, wheat goes in waves in the
wind, and a building's card shows the building itself. Whoever walks goes round the table and the fire instead of
through them. The engine stays as it was (1004): every world's past plays the same.

### Changed: the buildings

- **Walls and roofs with depth.** Bricks lie in courses with mortar between them; boards have grain, logs have ends,
  plaster is a little uneven between the beams of its frame; thatch lies in layers, tiles overlap. Dirt sits at the foot of a
  wall, and moss grows on old roofs in patches.
- **Some stand open to the street.** In the smithy one sees the fire under its hood, the anvil and the tools on the
  wall. The store sells over a hatch, with goods on the shelves behind it. The mill has a bread oven, the workshop a
  double door, the shrine a figure in its niche.
- **Windows of glass.** By day the sky is in them, and behind them one sees into a room with curtains; of an evening
  its lamp is on.
- **What stands about:** lanterns of iron and glass, a kettle on its chain at the healer's, straw in the pens, beds of
  earth in the gardens, ivy on the old ruins, lilies and bent reeds at a pond. Flags fly in the wind, and hang when
  there is none.

### Changed: fields and animals

- **One sees what grows.** A field bears wheat, cabbages, pumpkins or sunflowers, plant by plant, from the first
  green to the harvest; each keeps to its own. The soil lies in furrows and runs out raggedly into the grass, where
  it was a slab with an edge. Some fields have a scarecrow.
- **Animals in one piece,** modelled as the people have been since 0.8: the sheep in their fleece (and shorn), the
  dog, the cat, the mice, wolves, the fox, the bear, the deer and the stag. They do what they did, and look like it.

### Changed: cards and walking

- **A building's card and a place's card show it in 3D,** as it looks at that moment, in its season and its weather,
  from the side one sees it best from. While the card is open the picture is drawn anew every few seconds. By night
  it is lighter than the night is, so that there is something to see.
- **Walking goes round things.** In a room she goes round the table, the bed and the hearth; out of doors round the
  campfire and the stones people sit on. A click on the far side of them is enough: she finds the way.

### For your computer

- **Less to draw than 0.8, although there is more to see.** Counted in the same eight views at 1920 × 1080: up to
  1.60 million triangles in a picture, where 0.8 had up to 1.66 and 0.6.1 up to 2.14. A wedding seen from among fourteen
  people round the fire, the most I have found, takes 1.95 million (0.8: 2.08, 0.6.1: 2.02). What pays for it is in the
  shadows: far off, a tree throws the shadow of a plainer tree, and a house that of its walls and roof alone.
- **The lighter picture,** for browsers without the computer's graphics card, looks as it did.

### Fixed

- **A mountain in the lake that was nowhere to be seen.** The water mirrored land beyond the edge that had long faded
  into the air (since 0.8).
- **Rain fell against the wind, and the clouds went against their own shadows.** Rain, clouds, smoke, grass, trees and
  flags now all go the same way.
- **Tufts of grass that stood in doorways.**

### Not in this version (later)

- **Supper at home and evenings by the hearth.**

### Checked

- **Unit tests:** 785 tests, all passing on Python 3.14. The engine is the one of 0.8.
- **In a browser** (without a graphics card): all 25 checks of the table pass, and `setupcheck.py`, 640 points in all.
  In four lanes at once 22 of the 26 passed at the first go; `people3d.py`, `assemblycheck.py`, `foundingcheck.py` and
  `landcheck.py` pass alone, as they are. Four points are new: round the town's fire and round the anvil on foot, and
  the 3D picture on a building's card and on a place's.
- **Walking round things:** in every room of a town that has every kind of building, a way was looked for to each place
  one can click on: none leads through anything. A few beds and seats stand so closely that one comes to within a metre
  or two of them.
- **Before and after:** the same views at the same moments in 0.8 and now, by day, at dusk, at night, in winter, in rain
  and storm, at someone's eyes, from above and in the lighter picture.
- **Flickering:** every kind of building and every room searched again for faces that lie in the same place. One was
  left that one could have seen, on the shrine; it is mended.
- **Without a graphics card** a picture takes as long as in 0.8 (226 thousandths of a second, before 221), and the
  first one is there as soon (after 6.1 seconds, before 5.9).
- **Not tried:** a real graphics card (how smoothly it runs), a real Tiiny (nothing in what is asked of it has
  changed), Python 3.8 itself (every file was only read as 3.8 reads it).

## [0.8] - 2026-12-22

A new picture. The people are modelled anew, from their faces to their fingers. Trees have trunks, branches and leaves
that move in the wind, grass stands in blades, the sky has clouds with light and shade in them, the water mirrors the
shore, and fires burn. The engine stays as it was (1004): every world's past plays the same, and everyone keeps their
colours, their hats and their clothes.

### Changed: the people

- **A body in one piece,** in a person's proportions, where there were cones and balls joined together. Shoulders,
  elbows and knees bend and do not come apart; a skirt goes with the legs under it and falls over the knees of whoever
  sits; cloaks, aprons, belts, boots and folds are part of the clothes.
- **Heads with a face:** brow, nose, lips, chin and ears, drawn twice as fine as before. The moods are the same as
  ever, and so are the portraits on the cards, which show the same people.
- **Hair and beards** as somebody wears them: long, in a bun, in a tail, bobbed, short.
- **Hands with fingers that hold.** They close round the axe, the pick, the hammer, the hoe, the rod, the lantern, and
  the second hand is on the handle too. The tools, the basket, the lute and the loads are modelled anew.
- **They move as before, and stand firmer:** the feet stay on the ground when someone bends down and do not slide
  when someone walks. Out of doors most sleep on their side; whoever sleeps in a bed is tucked in.

### Changed: land, sky and light

- **Trees and bushes:** oaks, birches with white bark, pines and willows with trunks that fork and crowns one can see
  into. The garden trees, the giant tree and the bee tree are of the same kind. In autumn the leaves come down spray by
  spray, and twigs are left.
- **Grass in blades** wherever you look at the ground from close by, with flowers in patches; ferns stand in the shade
  of the woods, and willowherb where a wood opens.
- **The sky:** clouds with a bright and a shaded side, more of them the worse the weather; the glow round a low sun; stars and the band
  of the Milky Way. Far hills pale into the air before them.
- **Shadows as far as you see.** They used to end not far away. The shadows of the clouds drift over the land.
- **Water** is calmer and less blue, mirrors the sky and the far shore, and no pattern repeats in it. The wind ruffles
  it in patches, and the sun lays a path of sparks on it.
- **Mountains** have ridges and gullies on their steep faces, and rock is rough wherever there is any: boulders, the
  quarry, the cave, the standing stones.
- **Fire burns:** flames that lick up and part, sparks, embers. It used to be orange cones.
- **Windows** have a frame, a sill, casements with bars, panes set back in the wall and shutters with slats. A candle
  lights a room at night that has no hearth.

### For your computer

- **No more to draw than 0.6.1 had at the most.** Counted in the same eight views at 1920 × 1080: up to 2.14 million
  triangles in a picture in 0.6.1, up to 1.39 in 0.7, up to 1.66 now. Beside 0.7 it is more in seven of the eight, and
  about twice as much at someone's eyes. Beside 0.6.1 it is less in six; in a small town it is more (1.10 to 1.51 at
  someone's eyes, 1.15 to 1.18 from above). The most I found is a wedding seen from among fourteen people round
  the fire: 2.08 million, where 0.6.1 had 2.02. In such a crowd only the four nearest are made in full.
- **If it is too slow, the page leaves things out by itself, the least first:** grass and leaves become fewer, then
  shadows are drawn anew with every third picture only, and only then the picture is made of fewer pixels. A step that
  does not help is taken back. Settings says what is left out (**How it runs**); **Always sharp** leaves nothing out.
- **The lighter picture,** for browsers without the computer's graphics card, looks as it did, but for its water.

### Fixed

- **A picture that turned sharper and less sharp every minute** on a computer that could just not hold the sharper one
  (since 0.7). It waits longer before each new try.
- **Flickering.** Two faces of different colours lay in exactly the same place and shone through each other in turn: on
  the frames and shutters of every house, the gates of the wall, the school's floor, a bridge's ramp, beds, hearths and
  building sites. A program has now searched every kind of building and every room for such places.
- **Seen from someone's eyes, progress bars and names showed through houses** and through the town's wall.
- **Mountains beyond the edge of the land** stood half transparent in the haze.
- **Boulders and little stones stuck to sheer rock faces.**
- **In the rooms:** toes came through the blanket; a child in a grown-up's bed lay in its middle, far from the pillow;
  rooms upstairs were dark at night; a yellow board stood in the opening of the smithy.
- **A square of bare earth** lay round the town's fire. It is a ring now, where people stand and sit.

### Not in this version (later)

- **Next:** walls and roofs with depth, fields where one recognises what grows, smoother animals, buildings and places
  in 3D on their cards, and going round tables and the campfire instead of through them.
- **Supper at home and evenings by the hearth.**

### Checked

- **Unit tests:** 785 tests, all passing on Python 3.14. The engine is the one of 0.7.
- **In a browser** (without a graphics card): all 25 checks of the table pass, and `setupcheck.py`, 636 points in all.
  In four lanes at once 22 of the 26 passed at the first go, 631 of the 636 points. `landcheck.py`, `check_page.py`
  and `assemblycheck.py` pass alone, as they are; `walkcheck.py` read the view before a turn had come to its end, and
  waits for that now. `fixcheck.py` has two more points: what is left out where a computer is slow, and that **Always
  sharp** leaves nothing out.
- **Before and after:** the same views at the same moments in 0.7 and now, by day, at dusk, at night, in winter, at
  someone's eyes, from above and in the lighter picture.
- **Flickering:** every kind of building in one town and every room in another searched for faces that lie in the same
  place: none is left that one could see.
- **Without a graphics card** a picture takes as long as in 0.7 (222 thousandths of a second, before 206). The first
  one comes about a second later than in 0.7 (5.7 seconds, before 4.4), because the faces take longer to model.
- **Not tried:** a real graphics card (how smoothly it runs, and how large the difference to 0.7 is), a real Tiiny (nothing
  in what is asked of it has changed), Python 3.8 itself (every file was only read as 3.8 reads it).

## [0.7] - 2026-12-22

Walking among them is steered anew: on a laptop it was hard to do. Now the keyboard alone is enough, and so is the
touchpad alone. The ground, the shores, the rock and the light of the night are drawn anew, a good many flaws of the
picture are mended, and your graphics has about half as much to draw above the town, and a quarter at someone's eyes.
The engine stays as it was (1004): every world's past plays the same.

### Changed: walking among them

- **Go there with a click.** Click the ground, and she walks there by herself, round water, houses, trees and rocks,
  and out of the house she is in. Click someone, and she walks up to them and the talk begins; a house, and she goes
  in by its door; a tree, a rock, a place, and the bar offers what can be done there. What a click would go to is
  marked as the pointer moves over it.
- **Look round with a drag, or with two fingers on the touchpad.** Dragging now pulls the picture along, as on a map
  (it used to turn her head the way the pointer went; the panel has the choice).
- **The keys alone are enough.** **A** and **D** turn her, as **←** and **→** do (they used to step aside): a tap a
  little, held down faster and faster. **W** and **S** walk, **Shift** with **A** and **D** steps aside, **R** and
  **F** look up and down, and **Space** keeps her walking without a key held, for the many touchpads that sleep while
  a key is down.
- **A click no longer catches the mouse.** That was the hard part: one click, and the pointer was gone. **M** holds
  the mouse now, as in games, and **Esc** or **M** lets it go.
- **She walks at a walking pace, whatever the town's speed.** On Auto she used to go at whatever speed the town had
  just then: about 10 metres a second in the middle of a test walk, and 22 at the most. Now it is about 4, and at 2×
  and 4×, where the town's time passes faster, too; inside a house it is half of that. On Auto the town takes its time
  while you walk in it.
- **No more stopping for the world.** The page may be six steps ahead of it (it was two, and she stood still until
  the world had caught up), and she slows down before it is more.
- **A panel says how to walk** the first time, and goes by itself; **H** brings it back. In it you choose how fast she
  turns and what a drag does.
- **Over her shoulder with the wheel,** or two fingers apart and together, as well as with **V**; the camera flies
  down to her eyes and up again instead of jumping, and she is led through the middle of a door she makes for.
- **On a phone** a tap goes there, as a click does. The card of whoever is led no longer covers the bar with **Walk** in
  it.

### Changed: the picture

- **The ground.** Grass that is lush here and thin there, forest floor, bare earth with pebbles, rock in layers and
  cracks, sand and gravel at the water, running raggedly into one another, where there were coloured tiles smoothed
  into each other. Trails are worn into it and wind a little; paved ways are set stone by stone with moss in their
  joints (both used to be straight strips laid on top). The earth lies bare round houses, trees and clay pits.
- **The light of the night** lies on what is round a fire, a lit window, a door's lantern: ground, walls, trees and
  people. It used to be a flat disc that every slope cut into hard edges. And the night is less blue: grey walls
  shone royal blue in it.
- **Only what is seen is drawn.** Trees, grass and ground are kept by squares of the land: those out of sight cost
  nothing, and trees far off have fewer faces. In a highland town of fifty buildings that is 0.53 million triangles
  at someone's eyes (it was 1.93), and 1.1 million above the town (2.0).

### Fixed

- **A river that ran through its own lake.** Where a river has filled a hollow, the world lets it step down through
  the still water, and it was drawn as a ribbon on a dam in the middle of the lake, with white falls. It ends where it
  comes to that water, and falls into it there.
- **The shore's sand** ended in a saw of triangles, and rainbow-coloured smears lay along the rivers.
- **Rocks on a steep face** stuck out of it like shelves; they lie in the slope. **Clay** was an orange plate; it is
  lumps in a dug place. **The lily pond** and **the hot spring** were discs; they are small waters with banks of their
  own, and no tree stands in the middle of one.
- **The string of a wall that is only marked out** ran through the air and the ground beside its stakes. It goes from
  stake to stake.
- **Progress bars, signs of sleep and names were drawn through hills.** What a hill hides is hidden.
- **The haze over land nobody has seen yet** had hard edges on the map.
- **The ground under one's feet lost its pattern** at someone's eyes in the very middle of a tile (seen without a
  graphics card).
- **The lighter picture:** a head no longer shows through its hair, arms join the shoulders, the snow lies in patches
  as wide as in the full picture.

### Not in this version (later)

- Trees, grass, water, people and buildings themselves are drawn as before: their turn comes next.
- **Supper at home and evenings by the hearth.**

### Checked

- **Unit tests:** 785 tests, all passing on Python 3.14; one of them now also holds the pace of a town on Auto
  while somebody walks in it.
- **In a browser** (without a graphics card): all 25 checks of the table pass, and `setupcheck.py`, 634 points in
  all. In four lanes at once 20 of the 26 passed at the first go. `assemblycheck.py`, `fixcheck.py` and `lobby.py`
  pass alone, as they are; `wildcheck.py` and `check_page.py` now wait until the picture is there, `land3d.py` knows
  that a river ends in its lake, and `walkcheck.py`, which has 13 more points (the keys alone, pointing alone, the
  help), no longer runs past its own marks.
- **By hand, in the browser here:** a click on the ground, on a house, on someone; the mouse held with **M**; two
  fingers apart and together on a touchpad; on a phone a tap, a drag, two fingers, the pad.
- **What is drawn,** counted in the same four views before and after: 1.93 to 0.53 million triangles at someone's eyes,
  2.02 to 1.12 above the town, 1.81 to 0.93 for the whole land, 2.00 to 0.91 from close by.
- **Lakes and rivers,** on 180 new lands: 107 have a waterfall as a place of their own; in 8 of them it is now the
  river's fall into its lake, one or two tiles beside where it was.
- **Not tried:** a real graphics card (how smoothly it runs, and the flight down to someone's eyes), a real Tiiny (nothing
  in what is asked of it has changed), Python 3.8 itself (every file was only read as 3.8 reads it).

## [0.6.1] - 2026-12-22

A town could stand still for good with "The Tiiny answered 400: … choice needs 2..255 criteria, got 1", and starting
the program again did not help. A town that stopped that way goes on where it stood as soon as this version opens it.
Tiiny People 8.4.1 has the same fix. The engine stays as it was (1004): every world's past plays the same.

### Fixed

- **The town that stopped for good** ([issue 1 of Tiiny People](https://github.com/0xStian/tiiny-people/issues/1),
  here since 0.1). In the evening a few inhabitants are offered ambitions to choose from, and after a few weeks a
  single one is often all that is left: in eight test towns, 11 of the 14 offers between day 21 and day 30, and every
  one of the towns met one. The town asked the Tiiny to choose among that one, the Tiiny refuses a choice of one, and
  the same question was asked again every two seconds while the town stood still. Where there is one thing to choose,
  it is now taken without a question: an ambition, a place to settle, a custom to propose. (In a town whose
  inhabitants only choose and do not speak, an evening with a single custom on offer used to pass without a proposal.)
- **No refused question holds a town for good any more.** What the whole town waits for (where the founders settle,
  what someone sets its heart on, what is bought from a peddler, the trade of a young one who comes of age, whether a
  stranger may stay) is asked three times when the Tiiny answers with an error. Then it is settled by who the
  inhabitants are, as in a town without a Tiiny, and the town goes on. A Tiiny that is off, locked, loading or busy
  with another app is waited for, as before.
- **A browser that hangs up** (a page that is closed at the wrong moment, a phone that goes to sleep) no longer leaves
  a long error in the terminal: nothing went wrong.

### Not in this version (later)

- **Supper at home and evenings by the hearth**, announced as 0.6.1, come later: this fix went first.

### Checked

- **Unit tests:** 785 tests, all passing on Python 3.14. Thirteen are new; ten of those fail on 0.6 with the error
  above, one with the error in the terminal. The stand-in Tiiny now refuses a choice of one, as the real one does: it
  used to answer it, which is why no test saw this.
- **The whole program:** a town with one ambition left stood still in 0.6 (the same question seven times in 14
  seconds), also after a restart. The same world opened with 0.6.1 went on at once.
- **In a browser** (without a graphics card): all 25 checks of the table pass, 599 points in all; 23 of them at the
  first go, `walkcheck.py` (27 of 27) alone, and `lobby.py` (22 of 22) once it no longer asked that no land at all
  touches the edge of an island's map: one island in eleven has a piece of coast there, and one of those had been
  drawn. `setupcheck.py` 22 of 22.
- **Not tried:** Python 3.8 itself (every file was only read as 3.8 reads it), and a real Tiiny.

## [0.6] - 2026-12-09

You can walk among them: as the one you lead, at her height, through the town, into the houses, and talk with
whoever you meet for as long as you like. A new engine (1004): a step walked by hand is a choice of hers that the
world takes like any other, so the past plays the same.

### Added

- **Walk.** While you lead someone, the bar has **Walk**: the camera goes to her eyes, her card goes, and she is no
  longer in the picture (you are her). **W A S D** or the arrow keys walk her, the mouse looks round (a click on the
  picture holds the pointer for that; dragging works too), **V** looks over her shoulder, **Esc** goes back above
  the town (**Stop walking** in the bar does too). A line at the top says what the keys do, or why she does not walk
  just now.
- **As one of them.** She walks as fast as the world walks anyone there: half a tile (four metres) a second on open
  ground at the usual speed, half that in the forest, slower over rock, through a ford and uphill, slower still with
  a fever; faster at 2× and 4×. She does not walk into the water, up a slope too steep, through the town's wall or
  off the edge of the land: the page knows the steps the world allows round her. Tree trunks, stumps, rocks and the
  walls of houses are in her way; she slides along them. Others make way for her.
- **The world follows her, a step at a time.** Whenever she comes into another tile the page tells the world, and
  the world walks her there as it walks anyone (trails wear in under her feet, places are found, a fever slows her).
  The page is never more than two steps ahead of the world; a step the world would not take, she takes back.
- **Into the houses through the door.** Coming to the door of a house, a workshop, the store, the tavern …, it opens
  for her: its walls and its roof stay (from outside it looks as before), its door stands open, and inside is its
  room with whoever is in it (the smith at the forge, the weaver at the loom, whoever sleeps in a bed), lit by its
  fire of an evening. A ceiling keeps the sky out of the room. Going away, it closes behind her. Over her shoulder in
  a room, the camera stays in the room.
- **E does something with what is in front of her.** Someone: a talk with them at once. A tree, a rock, berries, a
  fishing spot, a building, a place, the ground: what a click offers (cut wood here, take from the store, build a
  field here …), in the bar; the number keys pick one. **What now?** in the bar shows everything she could do.
- **Talk as long as you like.** While you walk, a talk has no last line but yours: the four-line limit is off, and
  the other answers every line (the chat model, as that inhabitant). Of a long talk the models are given its first
  two lines and the latest twelve. It ends when you say **End the talk** or walk away (**Esc** first leaves the field
  you type in; **Enter** brings you back to it), and it is weighed and remembered like any talk. What the other says
  is over their head; what she says is in the bar, and over her head when you look over her shoulder. When someone
  comes over to talk with her, she stops, and they speak first.
- **They notice her.** Whoever stands about looks up for a moment as she comes by.
- **On a phone:** a pad for the thumb walks her (half pushed, half as fast), a drag on the picture looks round, and
  a round **E** button does what E does.
- When her body takes over (she eats or sleeps by herself, runs from wolves) or she is at something you chose (the
  world walks her to the tree, to the store …), the camera goes with her; a step puts work, sleep or a talk aside.
  What can't be left half done (raising a child, herding sheep, what an incident asked of her) is seen through first.

### Changed: the world (engine 1004)

- **A step walked by hand** (`{"bot", "intent": "walk", "to": [x, y]}`): the tile she is in on the page. The world
  takes it when she is the one led, her body has not taken over, she is at nothing that can't be left half done, and
  the tile is at most five steps away (round a house it can take that many). A step under way towards the same tile
  goes on where it was, so a way across corners or uphill takes what it takes for anyone. Where she was walked to she
  stands three minutes, then the walk is over. Nothing is told of a step: it is not a choice the story needs. Walking
  off ends a talk on both sides, as a talk ends. The bell does not call her away from a walk.
- **While you walk, the town keeps the pace you set**, also while she stands between two steps (otherwise it waits
  at the usual speed for your choice), and she is not left to herself after a minute and a half without a choice.
- A world from before is given the new rule (`play.walk`) when it is opened; its past plays as it was.

### Fixed

- **Build … here** on free ground (a click while you lead someone, or E) did nothing in a world of 8.0 and later: it
  offered each kind once for every place the world suggests ("Build a field@40,11 here") and the world refused those.
  It offers each kind once now, and builds it where you pointed, if something of that kind can stand there.
- **Lines in small letters.** On the Tiiny the chat model wrote a long talk all in small letters ("i share when it is
  needed. not when you ask for proof."). A line that comes so begins each sentence with a capital now, and "i" is "I".

### Not in this version (later)

- The stairs and the upper floor of a house of two floors (who sleeps upstairs stays out of sight when you walk in),
  bumping into furniture, seeing out of the windows.
- **Supper at home and evenings by the hearth** (moved from 0.5 to "0.5.1") come next, now as **0.6.1**: the version
  numbers go forward.

### Checked

- **Unit tests:** a new `tests/test_walk.py` (15): steps and their timing (two across corners take three minutes,
  sent one at a time as the page sends them), what is refused (water, the edge, a cliff, too far, not led, the body,
  a child being raised, sheep being herded, an incident's task, away), walking away from work, sleep and the
  assembly, another choice putting the walk aside, a talk ended by walking off on both sides and held when someone
  comes over, the bell, the ground as the world walks it (`walk_view` against `reach`), the past played again from
  the record; the server (only the newest step waits, what she could do while walked, the pace, not left to herself,
  `/api/walkmap`); a typed talk of nine lines while walking, a long talk shortened for the models, lines in small
  letters. All of them on Python 3.14 and 3.8.
- **In a browser** (without a graphics card): a new check, `walkcheck.py`, 27 of 27: walking at the world's pace with
  the world following, the water's edge, the back wall of the smithy, in at its door to the smith at the forge, over
  her shoulder in the room, out again, the pace kept, a talk begun with E and seven lines answered, walking away from
  it, glances, back above, the full picture, a phone with the thumb pad; only the name "Tiiny People 3D" reaches the
  (stand-in) Tiiny. And the whole table again, as the camera, the bar, the buildings and the talks changed: `people3d.py`
  23 of 23, `town3d.py` 29 of 29, `inside3d.py` 18 of 18, `land3d.py` 22 of 22, `wildcheck.py` 34 of 34, `lookcheck.py`
  27 of 27, `check_page.py` 66 of 66, `firststart.py` 12 of 12, `foundingcheck.py` 16 of 16, `playcheck.py` 16 of 16,
  `placescheck.py` 14 of 14, `talescheck.py` 17 of 17, `hardcheck.py` 41 of 41, `growthcheck.py` 20 of 20,
  `livescheck.py` 10 of 10, `meetcheck.py` 19 of 19, `hostcheck.py` 21 of 21, `fixcheck.py` 29 of 29, `lawcheck.py` 22
  of 22, `workscheck.py` 29 of 29, `lobby.py` 22 of 22, `assemblycheck.py` 14 of 14, `landcheck.py` 23 of 23.
  `showcheck.py` was 27 of 28 in the round: watch mode once left a talk before its end (the check does not say for
  what); alone again it was 28 of 28, and stayed with the talk to its end. Nothing of 0.6 touches watch mode.
- **What a picture takes** (without a graphics card, the town of `walkcheck.py`, 1280 × 800, measured on 2026-12-10):
  in the lighter picture 173 ms at her eyes against 272 ms from above; in the full picture 963 ms against 1,003 ms
  (the same 1.8 million triangles: nothing is left out at her eyes). She walks as fast either way: a slow picture
  moves her in fewer, longer steps. Not tried: a graphics card.
- **On a Tiiny:** a new probe, `longtalkprobe.py` (a town made for it, nobody's own world): a typed talk of twelve lines
  with one inhabitant. All twelve answered, 2.9 s an answer on average (the longest 5.4 s), 9.9 words an answer (the
  longest 19), short and in his manner ("You talk too much." as a goodbye); a little repetitive (the fire and the
  stones came back several times); weighed at the end in 1.5 s. The Tiiny was left as it was found.

## [0.5] - 2026-12-09

The houses can be looked into. Only the picture changed: the world goes on as it was (no new engine).

### Added

- **Look inside.** A building's card has **Look inside**: the camera comes close, the roof fades away, the walls that
  stand between you and the room come down to the knee (with a gap where the door is), and the room shows, with what
  is in it and who. **Close it up** brings the roof back. Coming close with the camera opens the building you have
  come to by itself, and going away closes it. One building at a time.
- **A room for every kind that has walls:**
  - a timber house: one room, a bed for two and two small ones at the back, a stove, a table laid with bowls and
    bread, a chest, shelves of pots;
  - a brick house: a hearth room with a fireplace and a pot over the fire, and behind a low wall the room to sleep in;
  - a house of two floors: downstairs the hearth, the table and the stairs up along the back wall; upstairs the
    beds, a wardrobe and a candle. While someone sleeps there it shows upstairs, otherwise downstairs, and its card
    has **Upstairs** and **Downstairs**;
  - a shelter: its three beds, chests, a bench, a table with a candle; a hut and a lodge: their beds, a stove, a
    table, books on a shelf or axes on the wall;
  - the store: the counter under its hatch with the scales, and what it holds, each good in its place, the more of
    it the more the store has;
  - the workshop: the long bench with its vise, tools on the wall, a sawhorse, timber, a grindstone, its fire;
  - the smithy: the forge under its hood with the bellows, the anvil on its block, the tub, tongs and hammers on the
    wall, coal and ore;
  - the weaver's hut: the loom with the cloth growing on it, the spinning wheel, rolls of cloth in every colour, a
    table to cut at; the healer's hut: a bed for the ill, the pot over the fire, jars and a mortar, herbs drying;
  - the tavern: two long tables with benches, mugs and candles, the bar with its barrels, the hearth, stairs up;
  - the mill: the millstones under their hopper, sacks of flour, the oven in the wall, loaves on a board; the
    school: rows of desks and benches, the teacher's table, the board, a stove, books.
- **Who is where.** Whoever sleeps at home lies in a bed under a blanket (a child in a child's bed first), with the
  sign of sleep over the head and no longer over the roof. Whoever works there is at the work: the smith at the anvil
  or the forge, hammer in hand; the weaver sitting at the loom or the wheel. Whoever else is in it sits by the fire or
  at the table, on a chair, a stool or a bench (a new way to sit). Their names and signs are held over their heads, a
  floor up where the room is.
- **The fire lights the room** of an evening and in the cold: the hearth, the stove, the forge, the oven.
- Something set against a wall that is cut down is no higher than the wall now: a wardrobe is a chest of drawers
  then, tall shelves low ones, timber lies instead of standing, a chimney ends at its mantel. The smithy's open front
  and the store's hatch are openings, seen from inside; a mill's sails go with its roof.

### Not yet (planned for this stage, moved to 0.5.1)

- **In the world: a meal at home together of an evening, and an evening by the hearth when it is cold.** They would
  fill the rooms of an evening; as it is, the houses are mostly empty by day, and at night their people are in bed.
  They change the world (new choices for the minds), so they come with their own tests, a balance run and a short
  probe on a Tiiny, in 0.5.1.

### Checked

- **In a browser** (without a graphics card): a new check, `inside3d.py`, 18 of 18 (a family asleep in its beds
  upstairs, the hearth downstairs, closing up, opening by coming close, every kind with a room, the smith and the
  weaver at work by day, the full picture, a phone). And the whole table again, as a building is drawn by new code
  now: `people3d.py` 23 of 23, `town3d.py` 29 of 29, `land3d.py` 22 of 22, `wildcheck.py` 34 of 34, `lookcheck.py`
  27 of 27, `check_page.py` 66 of 66, `firststart.py` 12 of 12, `foundingcheck.py` 16 of 16, `playcheck.py` 16 of
  16, `placescheck.py` 14 of 14, `talescheck.py` 17 of 17, `hardcheck.py` 41 of 41, `growthcheck.py` 20 of 20,
  `livescheck.py` 10 of 10, `meetcheck.py` 19 of 19, `hostcheck.py` 21 of 21, `showcheck.py` 28 of 28, `fixcheck.py`
  29 of 29, `lawcheck.py` 22 of 22, `workscheck.py` 29 of 29; alone, as always: `lobby.py` 22 of 22,
  `assemblycheck.py` 14 of 14, `landcheck.py` 23 of 23.
- `landcheck.py` notes what the page says of the one who walks off to look around from the moment the page has the
  town. That walk is over in about four seconds, and the check used to start looking for it after six; on 0.4.4 it
  caught the walk only by a hair (with the check slowed a little by notes of its own, it missed it there too).
- **What a picture takes** (without a graphics card, a town of 51 buildings): 155 to 156 ms with nothing looked
  into, as in 0.4.4; with a house looked into, 126 ms against 128 ms closed in another view. The first picture comes
  as soon as before (3.9 to 4.5 s).
- Not tried: a graphics card, a real Tiiny (nothing new is asked of it).

## [0.4.4] - 2026-12-09

A wedding is no longer put off because one of the two is at work in a workshop.

### Changed: the world

- **When the bell rings for a wedding, the two whose wedding it is lay down work at a workshop too.** The bell stops
  the town's work (in the fields, in the forest, on a building, on the wall) so that everyone can choose whether to
  come; but whoever was at the kiln, the weaver's, the smithy or the healer's finished the piece first, and on the
  evening of its own wedding that was the bride or the groom as well: one of the two stayed by the kiln, the
  gathering began without them, and the wedding was put off to another evening (found by `hardcheck.py`, which
  failed so twice in the round of 0.4.3). Now the two lay their work down; nothing is lost, as the materials are
  only taken when a piece is done. Everyone else still finishes the piece, as at any gathering. Tiiny People 8.4,
  which this version began from, has the same flaw.
- **Engine 1003.** No rule was added: a world made before is given this from the moment 0.4.4 opens it; its past is
  shown from its hourly snapshots, and the moments between them may come out a little differently.

### Changed: the checks

- `town3d.py` looks at three points under the ridge of a roof under snow and takes the brightest. From the folder of
  0.4.3 it missed by one shade: the one point it looked at had moved a little with the ground beside the river, onto
  the roof's slope away from the sun.

### Checked

- 757 unit tests on Python 3.14 and 3.8, one of them new: whoever of the two is at the kiln when the bell rings for
  their wedding lays the bricks down and comes, and they are wed that evening, while whoever else is at a workshop
  goes on. (The new test fails on the engine of 0.4.3.) No balance run: the change touches only the evening of a
  wedding.
- In a browser (without a graphics card): `hardcheck.py` 41 of 41 (the couple whose wedding was put off in the round of
  0.4.3, one of them at the kiln, is wed at its feast now), `town3d.py` 29 of 29, `check_page.py` 66 of 66.

## [0.4.3] - 2026-12-09

The rivers, drawn anew. Only the picture changed: the world, its rivers and every town go on as they were (no new
engine, and a world of 0.4.2 opens as it was).

### Changed: the picture

- **A river runs along a smooth course, between its banks.** Until now its water was laid from tile to tile, and in
  every turn of a river it stuck out over the bank in spikes and corners; in the lighter picture (a computer whose
  browser draws without a graphics card) a river even broke up into pieces with land between them. Now the page
  makes a course of the tiles the world keeps for a river (a line that rounds the corners of its steps), cuts the
  river's bed into the land along it and lays a bank on either side, low at the water's edge. Its water is level
  across the river and falls along it; where the river drops a man's height or more, the water keeps its level up
  to the edge and goes down within a few steps, white. The water is cut off along the river's edge, so that edge is
  as smooth in the lighter picture as in the full one, and the bed is deep enough right up to it that the bank
  nowhere shows through. Where a river runs into a lake or a pond it comes down to that water's level, and its banks
  end there.
- **The ripples keep running.** They were pushed along a river a little further every second the page was open:
  after a few minutes the ripples in a bend were pulled out of shape, and after an hour the water there was smeared
  flat. Now two layers of ripples are carried along by turns, each for three seconds, and a river looks the same
  after an hour as after a minute. (So do the white water where it drops and the water of a lake.)
- **The banks keep off the tile beside a river,** where the world's own height holds and a house or a tree stands.
  The middle of such a tile now lies on average 0.18 m from the world's own height (0.4.2: 0.25 m), in the lighter
  picture 0.31 m (0.43 m).
- **A jetty beside a river ends in the middle of the stream;** out on a lake it is six planks long, as before.
  (Since 0.4.2 a jetty is founded only at still water; a world made before may have one by a river.)

### Checked

- **The land code by itself** (outside the browser), over 48 new lands (three shapes, eight seeds, two amounts of
  water), with the full and with the lighter picture's ground: it never fails; at none of about 26,000 points of a
  running river does the bank show through its water; every tile of a running river has water over its middle;
  no tile beside a river lies under its water; no hole in a river's bed is deeper than 2 m.
- **Pictures** of a copy of a six-day town that was run on a real Tiiny (its file is not touched), before and
  after: a bend just after the page was opened and when it has been open an hour, the falls, a ford with stepping
  stones, where the river runs into a pond, the lighter picture.
- **What a picture takes** (without a graphics card, the same town and view): the lighter picture 83.5 ms (0.4.2:
  80 to 83 ms), the full one 648 ms (636 to 644 ms). The water is laid in 5,500 pieces in the lighter picture
  (5,300) and 7,400 in the full one (5,300).
- **In a browser** (without a graphics card), every check that looks at the land, the water, the town or its people,
  and the page's general ones: `landcheck.py` 23 of 23, `lobby.py` 22 of 22, `showcheck.py` 28 of 28, `town3d.py`
  29 of 29, `land3d.py` 22 of 22, `people3d.py` 23 of 23, `wildcheck.py` 34 of 34, `lookcheck.py` 27 of 27,
  `check_page.py` 66 of 66, `firststart.py` 12 of 12, `foundingcheck.py` 16 of 16, `playcheck.py` 16 of 16,
  `placescheck.py` 14 of 14, `talescheck.py` 17 of 17, `growthcheck.py` 20 of 20. `hardcheck.py` 38 of 41, twice:
  the wedding it prepares was put off, because when the bell rang one of the two was on the way to fire bricks at
  the kiln, and the bell does not stop work at a workshop; the gathering began without them, as the world does when
  one of the two has not come. That is a flaw of the world, older than the fork (Tiiny People 8.4 has it too), and
  nothing to do with the rivers: it is mended next. Not run again, as they look at nothing that changed:
  `assemblycheck.py`, `hostcheck.py`, `fixcheck.py`, `lawcheck.py`, `workscheck.py`, `livescheck.py`, `meetcheck.py`.
- The unit tests were not run again: nothing of the world changed.

## [0.4.2] - 2026-12-09

Nobody walks on a steep mountain any more. This is a rule of the world, so it holds for worlds made from now on
(engine 1002); a world made before keeps its ways.

### Changed: the world

- **Nobody can stand where the land rises more than one in two** (`relief.face`, 50%). Until now the world looked
  at each step by itself (none steeper than 60%), and that let people cross the face of a cliff sideways, one easy
  step after the other: in a town of six days they stood on faces of 120 to 190%, rested there and began a
  building there. The slope that counts now is the one the land has at a tile's middle (across it, from the tiles
  on either side), which is how it is drawn: the foot of a cliff is part of its face. A mountain is a wall. In 18
  new lands the steepest ground anyone can get to is a slope of 50% and the highest place 37 m up (before: faces of
  up to 729%, and 49 m); 89% of the land can be walked (before: 96%).
- **Stone and ore lie where they can be got at.** Most of the rock is out of reach now. On the rock of the land's
  largest piece boulders lie 2.2 times as thick, and each holds 54 stone (before: 30); ore is found only there. On
  the steep faces boulders lie as they always did, for the eye.
- **A jetty wants still water** (`relief.still`): a lake, the sea, or a river that lies no more than two metres
  over them. A town of 0.4.1 founded one beside the first tile of a stream, up in the rocks, with its boat on stone.
- **The cave and the crag keep their place in a land.** Both used to lie on rock that is out of reach now. Where
  no rock can be reached that would do, the cave opens in a rock face beside ground that can (whoever goes there
  stands before the face), and the crag is the highest ground that can. Of 24 lands 23 have a cave (with the new
  rule alone: 14) and all have a crag (22).
- **Engine 1002. A world made before keeps the rules it was made with:** it is given neither of the two (its
  people have been up on the faces, have built there and found places there), its past plays exactly as it was,
  and its people go on walking as they did. Versions before 0.4.2 do not open a world made by 0.4.2.

### Changed: the picture

- What lies on a tile that a deep-trodden or a paved way runs over (a hive, a bush, a boulder) is drawn beside the
  way, not in the middle of it. (Seen in a town of six days: a beehive stood in the middle of its street.)

### Checked

- 756 unit tests on Python 3.14 and 3.8, three of them new: nobody stands where the land lies steeper than one
  in two, not at the foot of a cliff either, and a world from before walks as it did; a jetty is founded at still
  water; every place of a land can be walked to, and a land keeps its crag and (all but one of twelve) its cave. `test_every_land_can_be_lived_on` also asks now that the land lies no steeper than the rule wherever one
  can get to, and that at least twelve boulders are within reach. One test counted on two people ending their free
  time side by side by a chance of the land: it puts them side by side itself now.
- **Balance:** 15 towns of stand-in minds (five kinds of land, three seeds each), forty days, under the rules of
  0.4.1 and of 0.4.2. People alive 23.3 and 23.8, buildings 43.9 and 43.6, houses 11.7 and 12.0, fields 8.6 and
  8.6, walls closed 13 and 11 of 15, bridges 7 and 7, places found 8.8 and 8.2; nobody died and nobody was stuck in
  either. (The towns of a seed are not the same towns: the land's stone lies elsewhere. Three towns of 0.4.2 had
  more hours of hunger, with 120 to 170 food in their stores: stand-in minds at the smithy eat late, and every land
  has ore within reach now.)
- **Where people stand:** in a copy of a six-day town that was run on a real Tiiny with 0.4.1, people stood on
  faces of up to 189% (seen hour by hour), and 13% of the land they could walk lay on faces steeper than 60%. In a
  new town of eight days the steepest ground anyone stood on is 50%, and the highest 22 m.
- **In a browser** (without a graphics card): every check of the table was run again, because each makes its
  world on a land that now differs, and all 23 pass: `people3d.py` 23 of 23, `town3d.py` 29 of 29, `land3d.py` 22
  of 22, `check_page.py` 66 of 66, `firststart.py` 12 of 12, `lobby.py` 22 of 22, `showcheck.py` 28 of 28,
  `playcheck.py` 16 of 16, `foundingcheck.py` 16 of 16, `landcheck.py` 23 of 23, `growthcheck.py` 20 of 20,
  `assemblycheck.py` 14 of 14, `hostcheck.py` 21 of 21, `fixcheck.py` 29 of 29, `placescheck.py` 14 of 14,
  `lawcheck.py` 22 of 22, `workscheck.py` 29 of 29, `livescheck.py` 10 of 10, `hardcheck.py` 41 of 41,
  `talescheck.py` 17 of 17, `lookcheck.py` 27 of 27, `wildcheck.py` 34 of 34, `meetcheck.py` 19 of 19. Three were
  changed for what happens on their new lands: `playcheck.py` clicks a tree that nobody stands at (a click on
  someone means that someone), `livescheck.py` looks for the bench's own notice (another work was finished the
  same evening), `talescheck.py` looks at the lost child while it is still out there (it was found sooner).
  `placescheck.py` is what showed that lands had lost their caves. `check_page.py` and `hardcheck.py` failed an
  item beside another check and passed alone.
- Not tried: a real town on a Tiiny under the new rule (nothing the models are asked changed: the places they are
  offered are the ones that can be reached, as before).

## [0.4.1] - 2026-12-09

Mended after a look at the pictures: the town's wall, ways over water, bridges, and what else of the kind turned up.
Nothing of the world changed (engine 1001); worlds open as they are.

### Fixed

- **The town's wall stood the wrong way round.** A wall follows its town, stepping in and out with it, but each of
  its stretches was set along one of two directions by where it lay in the box round the town: so most of a real
  town's wall stood as slabs side by side, with gaps between them. A stretch now runs from the tile before it to
  the tile after it; where the wall turns a corner its two halves meet at a post; a tower and a gate reach out to
  the tiles beside them; the battlements stand on the outer side everywhere. (As old as the 3D wall, 0.3. The
  prepared town of `town3d.py` had a wall along its box, which is why no check saw it.)
- **A paved way ran on under the water** where it crosses a river at a ford. It crosses on slabs of stone a little
  over the water now, on piers that let the river through; a trodden way crosses on stepping stones. Whoever walks
  a paved ford walks on its stones.
- **Whoever crossed a bridge waded through the water under its planks.** They walk on the planks now (people and
  animals), and boards lead from either end of the bridge down to the bank, where there was a step of a metre.
- **Trees grew through the wall,** and through a building that stands on a tile of forest (a woodcutters' lodge).
  Where the town has built, the forest is cleared.
- A street lantern could stand in the water (on a ford). It is left out there.
- A field beside a river reached out over the water. It ends where the water begins, and so do its rows.
- The steps before the door of a house on a river's bank led down into the water. They end at a step just over it.
- On steep ground a gap could show under the wall: it reaches a metre and a half deeper into the ground.

### Found, and not changed here

- The world may found a jetty beside the first tile of a stream, high in the rocks: its boat then lies on stone.
  Where an outpost may stand is a rule of the world, not of the picture: mended in 0.4.2, for worlds made from
  then on.

### Checked

- `town3d.py` has four more checks and passes 29 of 29: the wall's corners (as many posts as the plan has turns),
  a paved ford with someone standing on its stones, stepping stones under a trodden way, someone on a bridge's
  planks. The checks that look at what was touched were run again: `land3d.py` 22 of 22, `people3d.py` 23 of
  23, `growthcheck.py` 20 of 20, `check_page.py` 66 of 66, `lookcheck.py` 27 of 27, `wildcheck.py` 34 of 34.
- 753 unit tests on Python 3.14 and 3.8.
- Looked at in the full picture, before and after: the wall of a town of 32 on all its sides (82 tiles, 44 of them
  corners), its four paved fords, the fields and a house on the river's bank, and every outpost of two towns.

## [0.4] - 2026-12-09

The people. Whoever lives in the town is drawn as a person now: with a build, a face, hair and clothes of their own,
walking, working and resting as people do. The animals are animals, what lives beside the town is back (birds, a
deer, butterflies, fireflies, a fish that rises), and the faces in the cards are drawn from the same figures. Houses
cannot be looked into yet: that is 0.5. Worlds of 0.2 and 0.3 open as they are; the engine is unchanged (1001).

### Added: the people in 3D

- **Human figures** (`static/js/3d/people.js`), each put together from a body, a head with a face, hair, arms and
  legs in two pieces, hands and feet, and set anew for every picture by how they stand, walk or work. All share the
  same shapes (one shape drawn many times), so a town of forty costs little more than a town of ten.
- **How one looks comes from the world,** and is the same every time: a she or a he, a child (two thirds the
  height), grown or old (white or grey hair, a stoop, shorter steps); a height of their own between about 1.5 and
  1.8 m; slight or broad; one of six skins and six colours of hair; hair worn long, in a bun, in a tail, bobbed or
  short (some old men are bald), a beard on one man in four and on the old men. A she wears a dress, a he a tunic
  and trousers, in the colour that has always been theirs; some wear a belt or an apron; sleeves are long in winter
  and whenever it is cold.
- **What they have and what they are known for:** the cloak, scarf and hat that were made or given, each in its
  colour; a smith's leather apron, a healer's white one, a builder's, a stonecutter's, a weaver's; a farmer's straw
  hat. A trader and a peddler come in a straw hat with a pack and a pot on the back, a traveller and a stranger in
  a grey cloak, the bard with a lute.
- **Faces** painted for the moment: the mouth, eyes and brows of each of the 25 moods the town knows (a tear when
  grieving, a blush when glad, heavy lids when tired or in a fever), eyes shut in sleep, the mouth opening and
  closing while they speak.
- **Walking:** where someone is drawn follows where they are a little behind, which rounds the corners of a way
  from tile to tile; the feet keep step with the ground covered, at whatever speed the town runs; they turn to
  where they walk, lean into a slope and lift the knees going up, and step aside when two come within a pace of
  each other. Children at play and racers run.
- **At work:** an axe (for wood), a pick (stone, ore, clay) and a hoe are swung in both hands in time with the
  sound of the work, a hammer in one (at the workshop and the smithy, on a building site, paving, on the wall); a
  gatherer bends down to the basket; a fisher holds the rod, standing or sitting; a founder drives in a stake;
  whoever herds the sheep home walks with a shepherd's staff. Tools of stone and of iron have heads of their own.
  A lantern is held up by whoever guards the store or searches the forest at night, a torch at the cave's mouth.
- **What they carry** is on the back once it is a load: logs, a stone or ore, a basket of food, a sheaf of reeds
  or herbs, clay, wool, a roll of cloth, bricks, iron bars, a jar of remedy; a bucket of water in the hand of
  whoever runs to a fire.
- **At rest:** sitting (by the fire, by the water, whittling, with picked flowers, looking up at the stars), lying
  down asleep, swimming, skating in long glides, dancing at a feast with their arms up, a hand moving while they
  talk, heads bowed at a grave, hugging themselves when they freeze, a hand over the eyes up on a lookout, a wreath
  on the heads of the two who marry.
- **Names, spoken words, thoughts and the small signs** sit over each head at its real height: lower over a child,
  over someone sitting, over someone asleep. A click finds a person at their real size. The name of someone who is
  out of sight behind a building is written faintly, and their sign is left out (it used to float over the roof).
- **The world maker** shows the founders as people where they would start.

### Added: the animals

- **Animals as animals** (`static/js/3d/animals.js`), each from a body, four legs, a neck, a head with snout and
  ears and a tail, in its own measure: sheep in their wool (bare after shearing) and their lambs, grazing with the
  head down, walking with the legs across in step, lying down to sleep; the dog, wagging; wolves at a run; the
  bear; the fox.
- **Mice at the store** (up to five, running round it) while it has them, and **the town's cat**, sitting before
  the store, once a trader has brought one.
- **What lives beside the town, on the page only** (`static/js/3d/wild.js`), as Tiiny People 8.4 had it and with
  the same timings: flocks of birds across the picture by day (crows, gulls or doves; in autumn often geese in a
  wedge), a deer or a stag grazing where meadow meets forest, which looks up when someone is near and is off into
  the trees when they come closer; butterflies over the meadow on a dry day in spring and summer; fireflies where
  the trees begin on a summer night; a fish that leaps where the water is open.

### Added: faces from the same figures

- **Portraits** (`static/js/3d/busts.js`): the row of faces on the left, the portrait on someone's card, the small
  faces beside names in the story and in the lists are the head and shoulders of the figure that walks through the
  town, with the mood it has. Each is drawn once and kept until the one it shows looks different. Where a browser
  cannot draw 3D at all, the flat faces of Tiiny People are drawn as before.
- `checks/people3d.py`: the people in 3D in a browser, a prepared town at noon and late at night.

### Changed

- `static/js/3d/things.js` no longer draws figures or animals: it keeps the ways, the fires, the lanterns and the
  smoke.
- Seen from afar, people are drawn at least 30 points tall (0.3: 26) and at most 3.2 times life-size (0.3: 3.6).
- **In the lighter picture** (a browser that draws without a graphics card) a person's shapes have about half as
  many faces, and from a way off (while a person is under about 42 points tall) each is a figure of fewer parts: no
  hands, feet or face, arms and legs in one piece. Measured here on a town of 32 people: a picture takes 0.22 s
  with them and 0.205 s without (7% more), and the first picture of the page comes after 4.0 to 4.6 s where 0.3
  took 3.5 s.
- A portrait is drawn in seven thousandths of a second without a graphics card, and a row of faces a few at a time
  between other things, so that it never holds the page up.
- `static/sheet.html`, the sheet of the 2D version's models, still shows the round creatures.
- For the checks: `shown.folk` says how each person is drawn; `shown.beasts` lists the animals that are in the
  picture (0.3 listed every animal of the world); `shown.hidden` who is out of sight behind a building.

### Not in this version yet

- The inside of a house (0.5): whoever is at home is out of sight, and whoever sleeps there is a "zz" over the roof.
- Hair and clothes do not move in the wind, and neither do flags, cloth on a line and a moored boat.
- Planting and harvesting have no movement of their own: on a field everyone hoes.
- The picture on a building's card and on a place's card, and the model sheet, are still the 2D version's.

### Fixed

- **The Town card** threw an error when its town was closed while the card was being brought up to date (seen on a
  watching device; as old as the card). It leaves what stands there now.
- **Stepping aside** counts for children at play, for people in a ring and for whoever sits by the water too (their
  places were worked out after everyone had stepped aside, so two could stand in each other), and a step aside is
  kept for a moment, so that whoever stands in a knot of people finds room in it.

### Checked

- 753 unit tests on Python 3.14 and 3.8 (none new: the world itself did not change).
- In a browser without a graphics card (so: the lighter picture, except where a check asks for the full one):
  the new `people3d.py` 23 of 23; `town3d.py` 25 of 25, `land3d.py` 22 of 22, `check_page.py` 65 of 65 (66 when the
  one who talks has a friend by then), `firststart.py` 12 of 12, `lobby.py` 22 of 22, `showcheck.py` 28 of 28,
  `playcheck.py` 16 of 16, `foundingcheck.py` 16 of 16, `landcheck.py` 23 of 23, `growthcheck.py` 20 of 20,
  `assemblycheck.py` 14 of 14, `hostcheck.py` 21 of 21, `fixcheck.py` 29 of 29, `placescheck.py` 14 of 14,
  `lawcheck.py` 22 of 22, `workscheck.py` 29 of 29, `livescheck.py` 10 of 10, `hardcheck.py` 41 of 41,
  `talescheck.py` 17 of 17, `lookcheck.py` 27 of 27 (0.3: 24 of 27; butterflies, the fish and the fireflies are
  there now), and two that were not run for 0.3: `wildcheck.py` 34 of 34 and `meetcheck.py` 19 of 19.
- **What the round turned up.** The error of the Town card above. The page named every animal of the world as
  drawn, wherever the camera looked: it names those in the picture now, as `wildcheck.py` expects. Two checks
  looked after a fixed moment for something that the page, about a second slower to its first picture, no longer
  showed by then: `lawcheck.py` waits for the day's notice now, and `assemblycheck.py` looks for the proposal by
  itself instead of taking whoever is heard first. Beside another check, five checks failed one item each and
  passed it alone ([which, and why](checks/README.md#with-the-3d-picture-04)): they want the machine to themselves.
- Looked at in the full picture: a town of 32 people on its 61st and 62nd day (a wedding in a storm, woodcutters at
  work, a street from close by), and a sheet of every look, pose, tool, load and animal.
- Not tried: a computer with a graphics card (this one has none: how smoothly people walk is for such a computer to
  show, and `movecheck.py`, which measures it, was not run), a phone other than a browser's stand-in for one, and a
  real town on a Tiiny: nothing the models are asked changed in this version.

## [0.3] - 2026-12-09

The town. Every building is a structure of its own now: put together from what it is built of, built before your
eyes, standing on the land as the land lies, lit at night and showing its years. The people are still plain
stand-ins (simple figures): they are 0.4. Worlds of 0.2 open as they are; the engine is unchanged (1001).

### Added: the town in 3D

- **Every kind of building as a structure** (`static/js/3d/structures.js`): shelter, store (flat roof, striped
  awnings, crates by the door: the fuller the store, the more), workshop (stone, a slate roof, a chimney), smithy
  (open to the front, the forge glowing inside, an anvil and a tub of water before it), kiln (a dome of brick on a
  footing of stone, course by course), weaver (wattle and thatch, dyed cloth on a line), well (its roof, windlass
  and bucket), meeting place (the fire in its ring of stones, stones and logs to sit on, the bell on its post),
  healer (a green thatch, herbs under the eaves, a pot over a fire, a bed of herbs), shrine (a stone house on a
  plinth, a light in its niche, a flame in a bowl before it), monument (with the slab its words are carved into),
  tavern (two floors in a timber frame, its sign, benches), pen (fence, gate, lean-to, trough), garden, orchard
  (stakes, then trees; blossom in spring, fruit where it has some, bare in winter), lookout tower, bench, hut,
  cairn, and out on the land the jetty (planks on posts, a boat, nets on a rack), the lodge (trunks stacked beside
  it, an axe in the block) and the quarry (the rock cut back in steps, dressed blocks, a crane).
- **Houses in their three kinds**: of timber (a frame with braces, plaster in the climate's colour between), of
  brick with a chimney, of two floors with a garden behind a white fence; door and shutters in the builder's
  colour. Each has its own shape from its own number, as in Tiiny People 8.4: which way the ridge runs, how steep
  the roof is, how many windows and where, a porch, a round window under the gable, at which end the chimney
  stands, a stovepipe on a timber house. A house that is being raised grows its brick course by course, or its
  second floor with the roof off, inside a scaffold.
- **The great works in their three stages**: the lighthouse (plinth and first ring; the tower, white with red
  bands; gallery, lamp room and cap, and two beams that go round at night), the mill (a ground floor of stone with
  the oven; a storey of timber and the roof; the sails, which turn with the wind, a chimney, bread on a board by the
  door), the school (floor and low walls; walls, windows and roof; the bell in its little tower and a board by the
  door), the bathhouse (a basin of warm water; pillars; the roof, with steam drifting out from under it).
- **Sites**: marked out with stakes, string and a flag in the founder's colour while what they need is brought,
  the logs and stones that have come lying beside them; then the walls inside a scaffold with a ladder, the rafters,
  the roof from one end. A new building pops up; a finished one gets its moment and a few sparks.
- **On the land as it lies**: a footing of stone under every building takes up the slope (a site may fall up to
  2.5 m to the tile beside it), steps lead down from the door where the ground falls away, and what stands round a
  building stands on the ground as it is. Every door looks towards the middle of the town, and whoever is at a
  building stands before its door. "Look" aims at the middle of something tall, not at its foot.
- **What things are made of**: brick in courses, standing boards, logs, thatch in layers, roof tiles, dressed
  stone, worked out for every point of the picture from where it lies on the building, and fading to one colour
  from afar. (Not in the lighter picture.)
- **Wear and what gathers round a home**, by the rules of 8.4: damp and moss at the foot of a wall, moss on an old
  roof, ivy or a creeper up a corner, a mended board on a timber wall, a trade's sign on an iron arm; a woodpile, a
  bench, flower boxes, pumpkins, a snowman where a child lives, and something of the trade of whoever lives there
  (nets, an anvil, a basket of yarn, a sheaf, a chopping block, a dressed stone, a sawhorse, a crook).
- **The town's customs**: every door and shutter in the colour it has agreed on, a lantern at every door, flowers
  at the windows, the flag over the meeting place and on the wall's towers.
- **Night**: the windows of whoever is up are lit (a workshop's with the glow of its fire), the tavern's and a hut's
  of themselves; lanterns at doors, at the tavern, at a bridge's head, at the gate, on the jetty; watch lights in
  the towers; the forge, the kiln's mouth and the mill's oven glow by day too.
- **Smoke and steam**: from a brick house's chimney and from the workshops all day (more while someone works
  there), from a timber house's stovepipe of an evening and in winter, from the tavern from dusk on; steam from the
  bathhouse, the healer's pot and the hot spring. It drifts with the wind.
- **Fire, flood**: a building on fire burns from its roof under dark smoke, and its walls are black with soot until
  it fades; what a flood has damaged has planks ready and a rope with a red rag before it.
- **The wall** tile by tile along the land: stretches with battlements and a walk behind them, gates with an arch,
  open leaves and a lantern, towers with watch lights and a flag (the town's, or its founder's colour), scaffolds
  where it rises, stakes and string where it is only marked out. **Bridges** on posts with a rail on either side
  and two lanterns at their head. **Graves** with their stones and flowers. **The land's places** (the nine kinds)
  with steam over the hot spring.
- **A feast** hangs coloured lanterns on a string from pole to pole round the fire. **What the town keeps** lies
  by its fire: an old thing on a flat stone, the glowing stone of a fallen star (and the star where it came down,
  in a scorched ring).
- Snow lies on roofs, walls' tops, fields and ways as it lies on the land.
- `checks/town3d.py`: the town in 3D in a browser, a prepared town with every kind of building in every state.

### Fixed

- **Trails and paved ways were not drawn at all in 0.2** (their faces looked down, so the picture left them out;
  only the lanterns beside them showed). They lie on the land now: a trodden way fading out into the grass, a paved
  one with its stones and a kerb.

### Changed

- `static/js/3d/things.js` no longer builds anything: `structures.js` (what each building is put together from)
  and `buildings.js` (setting it into the land, lights, the wall, graves, places) took that over. `kit.js` knows
  what things are made of (`MADE`).
- The fire of the meeting place burns low by day and high when the town has gathered.
- The grass stands in smaller, lighter tufts: beside a house the tufts of 0.2 were as large as its windows.
- Old roofs carry fewer patches of moss than in 8.4 (five at the most, not seven): from above, a town of old
  houses looked spotted.

### Not in this version yet

- The people's looks, tools and loads; the animals' looks; the mice at the store and the town's cat; what lives
  beside the town on the page only (birds, a deer, butterflies, fireflies, a fish that rises). They are 0.4.
- The inside of a house (0.5): whoever sleeps at home is a "zz" over the roof.
- Flags, cloth on a line and a moored boat do not move in the wind yet.
- Faces, portraits, the model sheet and the picture on a place's card are still the 2D version's.

### Checked

- 753 unit tests on Python 3.14 and 3.8 (none new: the world itself did not change).
- In a browser without a graphics card (so: the lighter picture, except where a check asks for the full one):
  the new `town3d.py` 25 of 25; `land3d.py` 22 of 22, `check_page.py` 66 of 66, `firststart.py` 12 of 12,
  `lobby.py` 22 of 22, `showcheck.py` 28 of 28, `playcheck.py` 16 of 16, `foundingcheck.py` 16 of 16,
  `landcheck.py` 23 of 23, `growthcheck.py` 20 of 20, `assemblycheck.py` 14 of 14 (by itself: 13 of 14 beside
  another check), `hostcheck.py` 21 of 21, `fixcheck.py` 29 of 29, `placescheck.py` 14 of 14 (0.2: 13),
  `lookcheck.py` 24 of 27 (0.2: 21; the three left look at butterflies, a fish and fireflies), and four that were
  not run for 0.2: `lawcheck.py` 22 of 22, `workscheck.py` 29 of 29, `livescheck.py` 10 of 10, `hardcheck.py` 41 of
  41, `talescheck.py` 17 of 17. Two were changed for the 3D town (`lawcheck.py`, `workscheck.py`:
  [what and why](checks/README.md#with-the-3d-picture-04)).
- Three towns grown by stand-in minds for 61 to 76 of their days (32 to 39 people, 56 to 65 buildings, walls,
  a lighthouse, a mill; summer and deep winter) looked at in the full picture: that is where the missing ways were
  found. The lighter picture of the largest takes a quarter of a second to draw here (0.2's small town: 0.14 s).
- Not tried: a computer with a graphics card (this one has none), a phone other than a browser's stand-in for one,
  and a real town on a Tiiny: nothing the models are asked changed in this version.

## [0.2] - 2026-12-09

The land. A world has heights now, they matter to whoever lives there, and the page draws land, water, sky and
plants in 3D. The town's buildings and its people are plain stand-ins in this version (blocks with roofs, simple
figures): they are 0.3 and 0.4.

**A world made with 0.1 cannot be opened** (its land has no heights), as 0.1 said. Engine 1001.

### Added: a land with heights (the world)

- **Every tile has a height** (`town/relief.py`), kept with the world and never worked out again: valley floors,
  hills up to about 17 m, rocky slopes, mountains up to about 110 m; lake beds under the water. A tile is 8 m wide.
- **Rivers run downhill.** Each is a line from its spring to a lake, the sea, another river or the land's edge, with
  a water surface that never rises on its way, lying in the lowest line of its valley and never over its banks. It
  can be waded on a straight, calm reach with a bank on either side. Where it drops two metres or more from one
  tile to the next there is a waterfall; a land's place "a waterfall" is at its largest (a land without such a
  drop has none: in 40 lands tried, 33 had one), and its cave lies at the foot of a rock face.
- **Walking knows the slope.** A metre climbed adds half a world minute, a steep way down a little; a slope steeper
  than 60% is no way at all. People walk in eight directions, without cutting a corner past water, a building or
  the wall. Where the founders arrive, where sheep graze and where someone steps aside, no one ends up on a ledge
  that no way leads down from.
- **Seeing knows it too.** Whoever stands high sees further, up to 24 tiles, and a ridge hides what is behind it:
  finding places, exploring, the crag and the lookout tower use it (a passer-by notices at most three tiles more
  than on level ground: seeing far is for whoever looks around).
- **Building wants level ground**: a house some, a field and a great work more, what stands out on the land less;
  a bridge and a jetty want low banks. A cliff that closes the town's ring stands in for that stretch of the wall.
- **Where to settle.** The three places offered to the founders have soil for fields a short walk from the middle
  and level ground to grow on, where the land has such places. And a town that runs out of room, or has no soil
  near, lays out what it builds further off (before, a town founded where no soil lay near never had a field, and
  one on a narrow shore stayed a handful of huts: both were seen in the first runs of this version).

### Added: the 3D picture (the page)

- **The land** from its heights: ground that runs smoothly from tile to tile, uneven where it is rough, coloured by
  what lies there, by its slope (rock where it is too steep for grass), its height, the season, drought and snow
  (on high ground first); a shore of the climate's own colour; trails and paved paths lying on it; fields with
  their rows.
- **Water**: lakes and the sea at their level, rivers running down their beds, white where they drop, with spray
  at a waterfall; waves, the sky's colour in it and the sun on it; ice along the shores in winter; a flood stands
  higher.
- **Sky and light**: the sun and the moon move with the town's clock (the sun higher in summer, the evening earlier
  in winter, as the light of 8.4 has it), the moon in its phase, stars; shadows; clouds that close in when the
  weather turns; rain, snow, fog, lightning; the gold of an evening, the blue of a night; fires and lit doors throw
  light on the ground.
- **What grows**: oak, birch, pine and willow by the world's climate, a few to every tile of forest (a tree the town
  counts is a small stand: a third of it is felled with every four logs), in leaf by the season, bare in winter,
  bending in the wind, with snow on them; berry bushes, reeds, herbs, boulders, ore, clay; grass in tufts and
  flowers in spring.
- **A camera that turns**: drag to move, the right mouse button or Shift to turn and tilt, the wheel or a pinch
  from the whole land down to the height of a roof; Q, E, R, F and N; two buttons at the bottom right. "Look",
  watch mode, the tour, the film and the map from far above work as they did (they come closer than in the flat
  picture, where a person was drawn four times larger than life).
- **The world maker** shows a land in 3D before it is made; the welcome page drifts over one.
- **The lighter picture** for a browser that draws 3D without a graphics card: found out by itself, said in
  Settings, and to be chosen there (Settings → How it runs → The 3D picture; `/?quality=low`, `/?quality=high`).
- **The page's files are sent packed, and only when they changed**: the 3D library is 2.1 MB as it lies in the
  folder and 0.4 MB over the wire, once.
- `checks/land3d.py`: the 3D land in a browser.

### Changed

- `static/js/world.js` draws the town in 3D (`static/js/3d/`); the playhead and what is written over heads moved
  out of it unchanged (`motion.js`, `talk.js`). Every other part of the page talks to it as before.
- On a land with heights a bridge is worth building for 70% of the way it has to save on a flat one (steps across
  corners make every way round shorter). Of 90 places to settle tried, 28 had water worth bridging (Tiiny People
  8.4 on the same lands: 29).
- The page never asks for a flat world, whatever it is sent.

### Not in this version yet

The 2D picture showed these, and 0.2 does not; they come back with the houses (0.3) and the people (0.4):

- the buildings' own looks: house shapes, wear, moss and signs, scaffolding, smoke, lit windows, the great works
  in their stages, garlands at a feast;
- the people's looks, the tool in a hand, the load on a back; animals are a body and a head;
- what lives beside the town on the page only: birds, a deer, butterflies, fireflies, a fish that rises;
- the pictures of what an incident leaves: a fallen star's stone, the town's treasures, mice and the cat.

Faces, portraits, the model sheet and the picture on a place's card are still the 2D version's.

### Checked

- 753 unit tests (15 of them new, for the land's heights) on Python 3.14 and 3.8.
- **Do towns still thrive?** Fifteen towns with stand-in minds, three on each of the five lands, thirty of their
  days each: nobody died and 48 children were born, nobody was stuck on a way, all fifteen became towns (between day
  5 and day 21) and nine became cities; they had 35 to 43 buildings and 6 to 8 fields, twelve had closed their wall
  and two had built a bridge. (That is half of what was planned: thirty towns over 45 days.) A minute of such a town
  takes 3.4 to 6.4 ms to work out; of a town of 16 on the largest land 3.8 to 7.3 ms, against 2.5 to 4.1 ms in Tiiny
  People 8.4. The fastest a town runs, a minute lasts 40 ms.
- In a browser without a graphics card (so: the lighter picture): the new `land3d.py` 22 of 22; `check_page.py` 65
  of 65, `firststart.py` 12 of 12, `lobby.py` 22 of 22, `showcheck.py` 28 of 28, `playcheck.py` 16 of 16,
  `foundingcheck.py` 16 of 16, `landcheck.py` 23 of 23, `growthcheck.py` 20 of 20, `assemblycheck.py` 14 of 14,
  `hostcheck.py` 21 of 21, `fixcheck.py` 29 of 29; `placescheck.py` 13 of 14 and `lookcheck.py` 21 of 27, where
  every failure is something this version does not draw yet. Four of them were changed for the 3D picture, and the
  other browser checks were not run ([checks/README.md](checks/README.md) says which, and why).
- **On a Tiiny** (2026-12-09, as "Tiiny People 3D"): the founders of three worlds with heights asked where to
  settle, and builders where to build; then a new town with full minds and its page for 12 minutes (founded after 26
  s, the first shelter marked out at 10:34 of its first morning). The device was left as found both times ([device
  notes](docs/DEVICE_NOTES.md#a-land-with-heights-probed-on-2026-12-09-as-tiiny-people-3d)).
- **Not tried:** a computer with a graphics card (this version was built on a machine without one: the pictures were
  looked at, how smoothly it runs was not measured), a phone's browser, and a large world of 96 tiles in the
  browser.

## [0.1] - 2026-12-08

The fork. Tiiny People 3D begins: the town runs as in Tiiny People 8.4 and still looks as it does there. What makes
it 3D comes with the next versions.

### Changed (against Tiiny People 8.4)

- **A name of its own.** The program is Tiiny People 3D, on the page and to the device: the Tiiny counts its work
  under that name, apart from Tiiny People's, and each of the two takes the other for another app (a town stands
  still while the other's is using the Tiiny).
- **A folder, a port and files of its own.** Worlds are kept in `~/.local/share/tiiny-people-3d/`; the page is on
  port 8781; a saved world ends in `.tiinypeople3d`; what the page keeps in the browser is kept under its own name.
  Nothing of Tiiny People's is renamed, moved or read.
- **Worlds of its own.** A world's file says which program it is a world of. Tiiny People 3D opens only its own, and
  says so plainly for a world of Tiiny People (brought in, or lying in the folder); Tiiny People refuses a 3D world
  as one made by a newer version. Engine numbers count from 1000.
- **The container** is built on the machine it runs on (`docker compose up -d --build`): there is no published image.

### Added

- **three.js 0.187.0** (MIT) in `static/vendor/three/`, as its makers published it and checked against the
  registry's checksum: the library the 3D world will be drawn with. Nothing is fetched from the internet, nothing
  is installed. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

### Removed

- What Tiiny People kept for its own past: renaming the folder of its first name, counting what a device had
  counted under that name, opening world files saved under it, and the check of the change of name.
- Opening worlds made by Tiiny People, and the check that ran older worlds on.
