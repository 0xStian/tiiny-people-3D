<div align="center">

# Tiiny People 3D

**A small town that lives on your Tiiny, in a world you can walk through.**

A few strangers light a fire in an empty valley. From then on every choice is theirs: where to live, what to build,<br>
whom to befriend, what to vote for. Each one is made by an AI model on the [Tiiny](https://tiiny.ai/) on your desk.<br>
You watch a camp become a walled town. Or you walk in and talk to them.

[![Tests](https://github.com/0xStian/tiiny-people-3D/actions/workflows/ci.yml/badge.svg)](https://github.com/0xStian/tiiny-people-3D/actions/workflows/ci.yml)
[![Python 3.8+](https://img.shields.io/badge/python-3.8%2B-3776AB?logo=python&logoColor=white)](#start-it)
[![Nothing to install](https://img.shields.io/badge/dependencies-none-2ea44f)](#start-it)
[![MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

</div>

https://github.com/user-attachments/assets/adf46d3c-c7fd-4460-b3fe-dfdc6fc71f73

<div align="center">

*The trailer: a minute and a half, with a narrator and music. The player starts muted, so turn the sound on.<br>
Every picture in it was drawn by the game; the scenes are staged, and finished like a film.*

</div>

## The game in pictures

The game as it draws itself, in towns it was tested with. Nothing is touched up; where people stand was set for some of
them.

<table>
<tr>
<td width="50%" valign="top"><img src="docs/images/3d-town.jpg" alt="A town from above on a summer evening: brick houses round a fire, fields, sheep in their pens, a forest at its edge, and a stone wall with towers that climbs over the hills"><br><b>A walled town on a summer evening.</b> Nineteen people live here. The paths are where they walk most.</td>
<td width="50%" valign="top"><img src="docs/images/3d-feast.jpg" alt="After sunset the whole town dances round a high fire with arms raised, under paper lanterns on strings"><br><b>A wedding.</b> The town dances round its fire under paper lanterns, each in the colour that is theirs.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/images/3d-people.jpg" alt="An evening before a small brick house with a blue door: a man plays the lute and a child dances to it, two people talk, a woman in a straw hat carries logs home on her back"><br><b>An evening before the house.</b> No two people look the same, and what they carry is what they are at.</td>
<td width="50%" valign="top"><img src="docs/images/3d-inside.jpg" alt="A house of two floors, looked into at night: the family is asleep upstairs, and a candle burns on the table"><br><b>Look inside.</b> The roof fades away, and there is the room with whoever is in it.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/images/3d-autumn.jpg" alt="A town behind its wall in autumn: a gate stands open, fields and houses, and behind them a forest in yellow, orange and red"><br><b>Autumn.</b> The last harvest before the snow, and the gate still stands open.</td>
<td width="50%" valign="top"><img src="docs/images/3d-winter.jpg" alt="A town at dusk in winter: snow on the roofs, long blue shadows, a frozen lake, a forest white with frost"><br><b>Winter.</b> The lake is frozen, food runs short, and on some nights there are wolves.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/images/3d-lake.jpg" alt="A young town by a wide lake in evening light: timber houses on the shore, a well, a pen with sheep, a field of vegetables"><br><b>Another land, another town.</b> This one settled by a lake. A stranger waits by the fire to ask whether she may stay.</td>
<td width="50%" valign="top"><img src="docs/images/3d-mill.jpg" alt="A windmill of stone and boards with an oven in its side and loaves on a table before it, on a meadow under a mountain"><br><b>The mill and bakery,</b> one of the four great works a city can take on.</td>
</tr>
</table>

## What it is

A game you mostly watch. You make a world: its land, its climate, and the four to sixteen people who arrive in it. Then
it runs by itself, day and night, for as long as you let it.

- **Nobody is scripted.** The world lists what someone could do right now: cut wood, start a house by the water, make up
  after a quarrel, go home and sleep. A decision model on your Tiiny gives each its odds, and one is taken. A Tiiny
  makes about one such choice a second.
- **Every word is written by another model:** what they plan in the morning, what they say to each other, what they
  think back on at night, the names they give their houses, the town's chronicle.
- **The world is simple and strict.** People get hungry and cold. A storm sets back what is half built, wolves come on
  winter nights, and a town that eats more than it gathers goes hungry. The land counts too: uphill is slower, a cliff is
  a wall, a ridge hides what lies behind it.
- **Nothing leaves your home.** No cloud, no account, no key to buy, nothing to install: the program is Python's
  standard library and a page in your browser.

## From a camp to a walled town

<table>
<tr>
<td width="50%" valign="top"><img src="docs/images/3d-day-1.jpg" alt="Day 1: a meadow between forests, two small shelters, a third and a store being built, ten people"><br><b>Day 1, a camp.</b> Ten founders, two shelters, and a store half built.</td>
<td width="50%" valign="top"><img src="docs/images/3d-day-7.jpg" alt="Day 7: seven houses, shelters, fields and a tavern round a fire place, with a lookout tower above them"><br><b>Day 7, a village.</b> The first houses of their own, fields, a store, a tavern and a lookout.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/images/3d-day-18.jpg" alt="Day 18: more and larger houses, a smithy, a kiln, gardens, and a stone wall with a gate that climbs over the hill behind the town"><br><b>Day 18, a town.</b> A smithy, a kiln, a well, and a wall that follows the hill.</td>
<td width="50%" valign="top"><img src="docs/images/3d-day-40.jpg" alt="Day 40: fourteen houses, most of them of brick with two floors, paths between all of them, the wall with its towers"><br><b>Day 40.</b> Nineteen people, fourteen houses, most of them of brick by now.</td>
</tr>
</table>

*The same place four times. Nobody planned any of it. (This town ran on stand-in minds, which decide by rules and
chance.)*

- **They build.** Shelters first, then a store, fields, workshops, houses of timber and of brick, and a wall that
  follows the town over the hills. A camp becomes a village, a village a town, a town a city, and a city can take on a
  lighthouse, a mill, a school or a bathhouse.
- **They live together.** They make friends, quarrel, make up, marry, raise children and grow old. Everyone who dies
  gets a stone of their own, with flowers in the colour they wore.
- **They decide.** Every evening a bell rings, and whoever comes to the fire can propose a custom. The others say what
  they make of it, and then they vote.
- **Something happens every day.** A bard sings the town's past, a peddler comes by, a child is lost in the forest, a
  bear raids the berries, a star falls. If you want hard times, there are fevers, floods, fires and blizzards.
- **Everything is kept.** Wind the town back to any moment, watch its whole past as a film, or read the chronicle it
  wrote.

## Walk among them

![Walking as Nefa on the beach: Koro stands before her, the bar holds their talk, and a field to say more](docs/images/3d-walk.png)

*You are Nefa, on the beach with Koro. (The lines in this picture were written for it. In a town on a Tiiny, the answers
are the model's own.)*

- **As one of them.** Lead someone and press **Walk**: you see through her eyes. Click where she should go, or use the
  keys. She keeps to a walking pace, whatever the town's speed, and goes round trees and houses, never into the water or
  up a cliff.
- **Talk as long as you like.** Walk up to anyone and type what you want to say. They answer every line in their own
  manner, and remember the talk.
- **In at the door.** A house opens when you come to its door, and inside are its room and its people. From above you can
  look into any house as well: the roof fades away.
- **Or stay in the sky.** Send rain, leave a crate of food by the fire, ask someone a question, ask the town about its own
  past. They notice, and make of it what they will.

## The Tiiny does the thinking

| For | Kind of model | The one it was built with | NPU share |
|---|---|---|---|
| every choice | a decision model | `PelaAI/KnowLine-4B-Gen5.5` | 17% |
| plans, talk, thoughts, names, the chronicle | a chat model | `Qwen/Qwen3-8B` | 28% |
| remembering | an embedding model | `Qwen/Qwen3-Embedding-0.6B` | 1% |
| voices, if you want them | a voice model | `Supertone/supertonic-3` | 0% |

Any model of the right kind works, and a missing one can be fetched from the welcome page. The town loads its models
when they fit and gives them back when it stops. When another app needs the Tiiny, the town stands still, says why, and
goes on by itself afterwards.

## Start it

```
git clone https://github.com/0xStian/tiiny-people-3D
cd tiiny-people-3D
python3 tiiny_people.py
```

(No git? **Code**, then **Download ZIP** at the top of this page, and unpack it. On Windows the last line is
`py tiiny_people.py`.)

Your browser opens the welcome page (`http://localhost:8781/`). **Tiiny** (top left) finds your device and shows which
model does each job; **A new world** opens the world maker, which shows your land in 3D before you create it.

You need a Tiiny on your network with the first three models above, Python 3.8 or newer, and a browser. Nothing is
installed, and nothing is fetched from the internet: the one library made by others, three.js, lies in the folder
([what it is and under which licence](THIRD_PARTY_NOTICES.md)).

- **No Tiiny?** It still runs. A world can be made with stand-in minds, which decide by rules and chance: the town
  builds, grows and gets through its winters, and nobody talks. On a computer that knows no Tiiny, the world maker
  chooses that for you.
- **Watch it from the sofa.** The start also prints an address for the other devices in your home. A phone or a tablet
  can watch the town live; only the computer that runs it changes things. There is no password: `--local` keeps the page
  to this computer, and [SECURITY.md](SECURITY.md#who-can-reach-the-page) says what each choice means.
- **On a machine that is always on** (a home server, a NAS, a Raspberry Pi): `docker compose up -d` in the project's
  folder. More under [In a container](docs/GUIDE.md#in-a-container).

## Looking around

| To | Do this |
|---|---|
| move over the land | drag |
| turn and tilt the view | drag with the right mouse button, or hold Shift and drag; **Q** and **E** turn, **R** and **F** tilt, **N** sets the view as it was |
| come closer, go further | the mouse wheel, or pinch. From far above, the land becomes a map with its names |
| look inside a house, a workshop, the tavern … | **Look inside** on its card, or come close |
| walk as the one you lead | **Walk** in the bar. Then click where she should go, or **W** and **S** to walk, **A** and **D** to turn, **Space** to keep walking; drag to look round, **E** for what is in front of her, **V** to look over her shoulder, **H** for all of it, **Esc** to go back above |

**If it is slow:** the page draws with your computer's graphics card. When that can't keep up, it leaves things out by
itself, grass and leaves first, sharpness last (Settings says what). In a browser without a graphics card (hardware
acceleration switched off, a remote desktop) it gives a lighter picture, drawn a few times a second. **Settings → How it
runs → The 3D picture** lets you choose.

## Where it stands

This is version 0.9.1, the first one on GitHub. It was built and tried on Linux, in a browser that draws without a
graphics card, and for the most part with stand-in minds. If something looks wrong or runs badly on your computer,
please [open an issue](https://github.com/0xStian/tiiny-people-3D/issues) and say which graphics card and which browser
you have. On macOS and Windows its unit tests pass, and nobody has used it there by hand yet.

Next in line: supper at home and evenings by the hearth, watch mode as cinema, sound in the land.

## Beside Tiiny People

Tiiny People 3D began as a copy of [Tiiny People](https://github.com/0xStian/tiiny-people), the same town seen from
above in 2D. Both can live on one computer and use one Tiiny:

- **Its own name on the device.** The Tiiny is told "Tiiny People 3D", so its statistics count the two apart. While one of
  them uses the Tiiny, a town of the other waits.
- **Its own folder, port and files.** Worlds are kept in `~/.local/share/tiiny-people-3d/`, the page is on port 8781
  (Tiiny People: 8780), and a saved world ends in `.tiinypeople3d`.
- **Worlds do not move between the two.** A 3D world has a land of another kind. Each version says so when it is given a
  world of the other, and leaves the file as it is.

## Read on

- **[The guide](docs/GUIDE.md):** everything on the page and in the world. It was written for Tiiny People 8.4; its first
  chapter says what is different in 3D, and the pictures after that one still show the 2D look.
- **[Device notes](docs/DEVICE_NOTES.md):** what a Tiiny does when asked, measured while Tiiny People was built.
- **[Checks](checks/README.md):** how all of it is checked, in a browser and on a device.
- **[Changes](CHANGELOG.md)**, **[contributing](CONTRIBUTING.md)**, **[security](SECURITY.md)**,
  **[third-party notices](THIRD_PARTY_NOTICES.md)**.

## About

Tiiny People 3D is an independent project made for Tiiny owners. It is not affiliated with or endorsed by Tiiny; "Tiiny"
belongs to its owner. The code is under the [MIT licence](LICENSE); three.js is under its own MIT licence.

The pictures and the trailer show test towns, which ran on stand-in minds. The guide's 2D pictures show Quietcombe, a town
that ran on one Tiiny for 87 of its days in Tiiny People; its words are the models' own.

In the trailer, the narrator is a computer voice (Kokoro 82M, Apache License 2.0), and the orchestra is played with the
samples of VSCO 2 Community Edition (CC0). The music and the sounds were made for it. Its letters are Cinzel and
Cormorant Garamond (SIL Open Font License).
