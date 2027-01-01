# Eggwood

A 3D browser game for phone and computer. Chop fruit trees, run the fruit home before a rival bonks you, feed your egg, hatch pets, and get strong enough to open 17 forest zones.

It is inspired by the Roblox game "Chop a Tree and Grow an Egg" but has its own name, world, characters and code. The world and characters are modelled in code and every sound is made in code. The axes, the pets, the animals you ride, the store, its beaver and his dog are the exceptions: they come from pictures supplied by the owner of this repository.

## Play

Open `dist/index.html` in a browser.

| | Computer | Phone |
|---|---|---|
| Move | WASD or arrows | drag on the left side |
| Look | move the mouse (drag it in third person) | drag on the right side |
| Zoom in and out | wheel, − and +, or the − and + buttons | pinch with two fingers, or the − and + buttons |
| First or third person | V, the eye button, or zoom all the way in | the eye button |
| Chop | hold click (or J) | hold the axe button |
| Bonk, trap, jump | F, R, Space | buttons |
| Ride or hop off | G | tap the animal at the bottom |
| Do what the card says (train, take egg, open the store, upgrade, pat the dog) | E | tap the card |
| Shops, pets, index, eggs, map, trade | B, P, I, N, M, T | buttons |

## The buttons

**Home** and **Forest** at the top take you there and back, unless you carry fruit. On the left: settings, map, first or third person, what is new, the store, the index of pets, and what you own. On the right: your goal, Christmas gifts, your eggs and your pets. At the bottom: the tools you carry. Everything grows and shrinks with the screen (`--k` in `src/style.css`), and the tests check that no button covers another on six screen sizes.

## The egg

The sign over every egg shows its level (1 to 21), its XP and its mutations. Fruit gives XP at once. The **egg machine** beside the nest gives XP every second, wherever you are; its sign sells the next level. Every level is another machine: 17 of them, from a candle to a little sun. The board on the other side shows the chance of every rarity right now. From level 2 you can take the egg: it goes into your basket (12 fit), a new egg is laid, and you hatch it when you like. An egg keeps every kind of mutation you feed it. For up to an hour after you leave, the egg keeps getting half of its XP.

## The workout

Stand next to the bench at home and you lie down and train by yourself: a rep every 1.15 seconds, no tapping, also while a menu is open. Walk away, jump or press Stop to end it. It does not start while you carry fruit, and after you stop it waits until you have walked away. The bench has ten levels (upgrade it on the panel or in the store under Upgrades):

| Bench | Weight | Strength a rep |
|---|---|---|
| Wood | 10 lb | x1 |
| Stone | 25 lb | x1.5 |
| Copper | 45 lb | x2 |
| Iron | 100 lb | x3 |
| Steel | 250 lb | x4 |
| Gold | 500 lb | x5 |
| Ruby | 1,000 lb | x6 |
| Crystal | 2,500 lb | x7 |
| Magma | 5,000 lb | x8 |
| Star | 10,000 lb | x10 |

The wooden bench gives as much a rep as one swing of your axe, so a better axe helps here too. The numbers are `BENCHES` and `REP` in `src/data.js`; the benches, bars and the coach are made in `src/gym.js`.

Your whole body grows with your strength: arms, chest, back, legs and height. At about 10 thousand your sleeves rip, at about 650 million your shirt bursts. Rivals train on their own benches and grow too.

## The Timber Store

Bucky the beaver runs it and his dog Scout lives in front of it (`src/folk.js`). Bucky looks at you, blinks, talks, laughs, waves, and thanks you when you buy something, also on the store screen (`src/bust.js`). Scout walks about, sniffs, sits, barks, runs up to greet you, and likes to be patted.

## Chopping

Every hit carves a real bite out of the trunk, at the height you aim at in first person, and you can see the rings of the wood inside. Some trees hide a surprise: cut about a third of the way through and they burst open as golden, candy and so on, with fruit to match. Every player meets a golden tree early on (about the 2nd they chop), then a candy one (about the 5th).

Trees grow taller and thicker on every map: about 7 m in the first zone, about 21 m in the last.

Every tree also has a rarity. The rarer it is, the bigger it grows and the more XP its fruit gives. It takes more chopping too, but always pays off:

| Rarity | Size | XP | Health | Chance |
|---|---|---|---|---|
| Common | x1 | x1 | x1 | 58% |
| Uncommon | x1.2 | x1.5 | x1.2 | 23% |
| Rare | x1.4 | x2.5 | x1.5 | 11% |
| Epic | x1.7 | x4 | x1.9 | 5% |
| Legendary | x2 | x8 | x2.4 | 2% |
| Mythic | x2.3 | x15 | x3 | 0.7% |
| Cosmic | x2.6 | x30 | x3.8 | 0.22% |
| Primal | x2.9 | x60 | x5 | 0.08% |

Special trees (golden, candy and so on) are at least Uncommon, Rare or Epic, so rare trees are a little more common than the table says. Uncommon and better trees carry a sign, and rivals leave Epic and better ones to you. **Index > Trees** shows the real chances. The table is `TREES` in `src/data.js`.

## Axes

**Everything is free for now.** Axes, animals, speed trails, bonkers, upgrades, bear traps and everything in the Christmas Shop cost nothing. To bring all the prices back, set `free` to `false` in `SALE` at the top of `src/data.js` and build again. Strength still opens the zones.

There are 18 axes in the Timber Store and the Holly Axe in the Christmas Shop. Each one is a 3D shape made from its picture, with its own aura: a glow that hugs the axe, small things that drift off it (leaves, snowflakes, embers, stars, bubbles) and a burst when it hits a tree. You can go back to any axe you own.

Two are Epic and have an ability. The Cloverwood Axe has x15 strength, chops 35% faster and has a 10% chance to collect double fruit. The Maplewood Axe has x22 strength, chops 42% faster and lands twice as many Crits.

## Pets

There are 36, four to five for each of the first five rarities and four for each of the last three, and four more in the Christmas gift boxes. Each of the 36 is a full 3D model made from its picture, with bones, so it breathes, looks around, wags its tail, twitches its ears, flaps its wings and hops. Each is a file of its own in `pets/`, fetched when it is needed. The menus show the pictures themselves. The four Christmas pets are modelled in code (`src/critters.js`).

Older saves had other pets. `WAS` in `src/data.js` says which new pet each of those became: always one of the same rarity that earns at least as much.

## Animals to ride

There are 13 in the Mount Shop, from the goat to the Clockwork Bear, and the Yule Reindeer in the Christmas Shop. Each one is a full 3D model made from its picture, with bones, so it walks, gallops, looks around, swings its tail and flaps its wings. Each is a file of its own in `animals/`, fetched the first time it is needed, so they do not slow down the start of the game.

To make one from a new picture (Python with numpy, scipy, opencv-python-headless, pillow, numba, xatlas, fast-simplification, torch, safetensors, easydict, tqdm and plyfile):

```
export ANIMALS=work                          # work/pic/NAME.png and NAME_m.png (white where the animal is)
python3 tools/animals/shape.py NAME          # the 3D shape, with Microsoft's TRELLIS model (MIT licence); no graphics card needed
python3 tools/animals/paint.py NAME          # makes it light enough for a phone and paints it with the picture
python3 tools/animals/bones.py src/animals NAME   # bones, and the file for the game (first describe it in tools/animals/spec.py)
python3 tools/animals/look.py sheet.png NAME      # look at it from all sides
```

A pet is made the same way, with `SPECS=petspec TRI=5000 TEX=768` in front of `paint.py`, and `SPECS=petspec python3 tools/animals/pets.py src/pets NAME` in place of `bones.py` (describe it in `tools/animals/petspec.py`).

`tools/animals/trellis_cpu.py` says which downloads the first step needs. The original pictures are not in this repository because they are large.

## Trading

Open **Trade** on the left, or walk to the Trading Post beside the fountain. You can put up to 6 pets and eggs on the table.

- **With people:** everybody who has the game page open at the same time is listed there, and walks about in your village with a name tag. Ask them, both put things on the table, and both say yes. If one side changes something, both yeses are taken back and the other side has to wait 3 seconds before saying yes again. This uses the page's `room` capability, so it works on the published page, for signed-in people who may open it. Opened as a plain file, the game still works, with villagers only.
- **With villagers:** five of them, with new things every 10 minutes. They take a fair offer, and pay more for the pet they love.

There is no server that checks trades: each page keeps its own save, and a page that somebody has changed could cheat. Trade with people you know.

## Christmas event

Runs by itself from 1 December to 7 January, or any time from **Settings > Christmas event**. Snow covers the village and most zones, some trees turn to chocolate, and a sleigh drops presents. Feeding chocolate fruit to your egg and catching presents earns chocolate for the Christmas Shop: Santa Hat, Candy Cane, Gingerbread House, Holly Axe, Yule Reindeer and Gift Boxes with 4 Christmas pets. What you buy stays with you after the event.

## Work on it

```
npm install
npm run build            # src/ -> dist/
npm run dev              # rebuilds as you edit, on http://localhost:8080
npm test                 # plays the real game in a headless browser, in thirteen parts, three at a time
npm test -- screen       # one part (the list is at the top of tools/playtest.mjs)
npm test -- pace 45      # a robot plays 45 game-minutes and prints the pace
npm run balance          # quick economy simulation
```

`npm test` needs Playwright with Chromium installed.

| File | What is in it |
|---|---|
| `src/data.js` | every number: zones, eggs, pets, prices, goals |
| `src/game.js` | the rules, rivals, hatching, weather, camera |
| `src/actors.js`, `src/trees.js` | movement and carrying; chopping, falling and fruit |
| `src/show.js` | the look of a chop: bites' wood colours, dust, splinters, light bursts and titles |
| `src/axes.js`, `src/axes/` | the axes: pictures, shapes and auras (`tools/axes.py` makes the shapes) |
| `src/animals.js`, `src/animals/` | the animals you ride: loading, walking and galloping, and one file for each |
| `src/pets.js`, `src/pets/` | the pets: how they move, what floats over them, their pictures in the menus, and one file for each |
| `src/hands.js` | first person: your hands, the tool and how it swings |
| `src/market.js`, `src/stalls.js`, `src/shops.js` | the separate shops: rules, stalls in the village, screens and the welcome back card |
| `src/trails.js` | the ribbon of light behind you |
| `src/trade.js`, `src/tradeui.js` | trading: the rules both sides follow, and the screens |
| `src/warmers.js` | the 17 egg machines |
| `src/xmas.js` | the Christmas event: decorations, shop items, chocolate, sleigh |
| `src/ui.js`, `src/style.css` | screen display, store, pets, map, settings |
| `src/world.js`, `src/land.js`, `src/mats.js`, `src/pipeline.js` | ground, sky, water, grass, light and picture |
| `src/flora.js`, `src/chars.js`, `src/critters.js`, `src/egg.js`, `src/village.js` | the models |
| `src/quality.js` | how sharp and how detailed the picture is, and the automatic setting |
| `src/fx.js`, `src/audio.js` | particles and sound |

Progress is saved in the browser. The More menu has a save code for moving to another device.
