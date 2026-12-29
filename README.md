# Eggwood

A 3D browser game for phone and computer. Chop fruit trees, run the fruit home before a rival bonks you, feed your egg, hatch pets, and get strong enough to open 12 forest zones.

It is inspired by the Roblox game "Chop a Tree and Grow an Egg" but has its own name, world, characters and code. Everything you see is modelled in code and every sound is made in code, so there are no asset files.

## Play

Open `dist/index.html` in a browser.

| | Computer | Phone |
|---|---|---|
| Move | WASD or arrows | drag on the left side |
| Look | drag the mouse, wheel to zoom | drag on the right side |
| Chop | hold click (or J) | hold the axe button |
| Bonk, trap, jump | F, R, Space | buttons |
| Hatch, open store | E | tap the card |

## Work on it

```
npm install
npm run build            # src/ -> dist/
npm run dev              # rebuilds as you edit, on http://localhost:8080
npm test                 # plays the real game in a headless browser
npm test -- pace 45      # a robot plays 45 game-minutes and prints the pace
npm run balance          # quick economy simulation
```

`npm test` needs Playwright with Chromium installed.

| File | What is in it |
|---|---|
| `src/data.js` | every number: zones, eggs, pets, prices, goals |
| `src/game.js` | the rules, rivals, hatching, weather, camera |
| `src/actors.js`, `src/trees.js` | movement and carrying; chopping, falling and fruit |
| `src/ui.js`, `src/style.css` | screen display, store, pets, map, settings |
| `src/world.js`, `src/land.js`, `src/mats.js`, `src/pipeline.js` | ground, sky, water, grass, light and picture |
| `src/flora.js`, `src/chars.js`, `src/critters.js`, `src/egg.js`, `src/village.js` | the models |
| `src/fx.js`, `src/audio.js` | particles and sound |

Progress is saved in the browser. The More menu has a save code for moving to another device.
