# Crossbow Canyon

A third-person battle royale that runs in the browser, on phones and desktop. You and 39 computer players drop from a sky ferry onto a red-rock canyon island. Loot weapons, harvest materials, build cover, and outlast the storm.

It is a solo game with no online play. Matches take about six minutes.

## Run it

There is no build step. Serve the folder with any static file server and open it:

```
npx serve .
```

or `python3 -m http.server`, then visit the address it prints. Opening `index.html` straight from disk will not work, because browsers block modules loaded from files.

## Controls

| Action | Keyboard and mouse | Touch | Controller |
| --- | --- | --- | --- |
| Move, look | WASD, mouse | Left thumb, right thumb | Sticks |
| Sprint | Shift | Push the stick far | Left stick click |
| Fire, aim | Left click, right click | Red button, or fires on its own | Right and left trigger |
| Jump, crouch | Space, B or Ctrl | Arrow buttons | A, right stick click |
| Reload, open or take | R, E | Buttons | X |
| Weapon slots, pick | 1 to 5, ` | Tap the slot | Bumpers, Y |
| Build mode | Q | Brick button | B |
| Wall, ramp, floor, roof | Z, X, C, V | Teal buttons | D-pad left, right, down for the first three |
| Change material | F | Material button | D-pad up |
| Map, dance, drop item | M, T, G | Tap the minimap | Back (map) |

## Code

Everything is made in code: models, textures, sound and music. The only library is [three.js](https://threejs.org), kept in `js/vendor`.

| File | What it does |
| --- | --- |
| `js/main.js` | Loading, menus, match flow, frame loop, lighting |
| `js/terrain.js` | Map shape, towns list, sky, water, grass |
| `js/world.js` | Building pieces, props, collisions, ray casts |
| `js/rules.js` | Fighters, damage, building, loot, storm, sky ferry |
| `js/bots.js`, `js/nav.js` | Computer players and their route finding |
| `js/player.js` | Camera and input |
| `js/items.js`, `js/avatar.js` | Weapons and items, characters |
| `js/hud.js`, `js/fx.js`, `js/audio.js` | On-screen display, particles, sound |
| `js/core.js` | Difficulty levels and storm timing, the first place to look when tuning |

## Licences

three.js is MIT licensed. Lilita One and Barlow Semi Condensed are under the SIL Open Font License. The texts are next to the files.
