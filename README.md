# Eggwood

A 3D browser game for phone and computer. Chop fruit trees, run the fruit home before a rival bonks you, feed your egg, hatch pets, and get strong enough to open 17 forest zones.

It is inspired by the Roblox game "Chop a Tree and Grow an Egg" but has its own name, world, characters and code. The world, characters and animals are modelled in code and every sound is made in code. The axes are the one exception: they come from pictures supplied by the owner of this repository.

## Play

Open `dist/index.html` in a browser.

| | Computer | Phone |
|---|---|---|
| Move | WASD or arrows | drag on the left side |
| Look | move the mouse (drag it in third person), wheel to zoom | drag on the right side |
| First or third person | V, the eye button, or zoom all the way in | the eye button |
| Chop | hold click (or J) | hold the axe button |
| Bonk, trap, jump | F, R, Space | buttons |
| Hatch, open store | E | tap the card |

## Chopping

Every hit carves a real bite out of the trunk, at the height you aim at in first person, and you can see the rings of the wood inside. Some trees hide a surprise: cut about a third of the way through and they burst open as golden, candy and so on, with fruit to match. Every player meets a golden tree early on (about the 2nd they chop), then a candy one (about the 5th).

## Axes

There are 18 axes in the Timber Store and the Holly Axe in the Christmas Shop. Each one is a 3D shape made from its picture, with its own aura: a glow that hugs the axe, small things that drift off it (leaves, snowflakes, embers, stars, bubbles) and a burst when it hits a tree. You can go back to any axe you own.

Two are Epic and have an ability. The Cloverwood Axe has x15 strength, chops 35% faster and has a 10% chance to collect double fruit. The Maplewood Axe has x22 strength, chops 42% faster and lands twice as many Crits.

## Christmas event

Runs by itself from 1 December to 7 January, or any time from **More > Christmas event**. Snow covers the village and most zones, some trees turn to chocolate, and a sleigh drops presents. Feeding chocolate fruit to your egg and catching presents earns chocolate for the Christmas Shop: Santa Hat, Candy Cane, Gingerbread House, Holly Axe, Yule Reindeer and Gift Boxes with 4 Christmas pets. What you buy stays with you after the event.

## Work on it

```
npm install
npm run build            # src/ -> dist/
npm run dev              # rebuilds as you edit, on http://localhost:8080
npm test                 # plays the real game in a headless browser, in four parts
npm test -- screen       # one part: robot, features, christmas or screen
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
| `src/hands.js` | first person: your hands, the tool and how it swings |
| `src/xmas.js` | the Christmas event: decorations, shop items, chocolate, sleigh |
| `src/ui.js`, `src/style.css` | screen display, store, pets, map, settings |
| `src/world.js`, `src/land.js`, `src/mats.js`, `src/pipeline.js` | ground, sky, water, grass, light and picture |
| `src/flora.js`, `src/chars.js`, `src/critters.js`, `src/egg.js`, `src/village.js` | the models |
| `src/quality.js` | how sharp and how detailed the picture is, and the automatic setting |
| `src/fx.js`, `src/audio.js` | particles and sound |

Progress is saved in the browser. The More menu has a save code for moving to another device.
