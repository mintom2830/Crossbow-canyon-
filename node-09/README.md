# Node 09

A first-person movement shooter for the browser. Three against three: burst out of a breach pod high in the ring wall, hook and glide through an Italian hill town, and take the node in the square before the blue team does. Walls, roofs and whole houses break.

## Run it

    cd node-09
    node tools/serve.mjs 8080

Open http://localhost:8080. There is no build step and nothing to install.

## Controls

| | Keyboard and mouse | Touch | Gamepad |
|---|---|---|---|
| Move, look | WASD, mouse | left thumb, right thumb | sticks |
| Fire, aim | left, right button | auto fire or the fire button, aim button | RT, LT |
| Jump, jets, wall glide | Space (hold) | double arrow (hold) | A |
| Hook | E | anchor | LB or RB |
| Vector brake | Shift | turn arrow | B |
| Downburst, at 100 | X | number button | Y |
| Reload, pause | R, Esc | reload, pause | X, Menu |

A phone held upright turns the game sideways by itself. Settings has graphics levels, look speed, view angle, volume, motion blur, camera shake and aim assist. On "Automatic" the game lowers its resolution when the frame rate drops.

## Test

    NODE_PATH=$(npm root -g) node tools/test.mjs

Plays the real game in headless Chromium (needs Playwright) and checks movement, hook, glide, brake, weapon, barrier, grenades, healing, water, destruction, capture, respawn, match end and a full round of bots.

## Code

`src/town.js` builds the map, `render.js` draws it, `physics.js` and `destruct.js` handle collision and breaking, `player.js`, `bots.js` and `combat.js` the fight, `game.js` the match rules, `hud.js` the display, `audio.js` the synthesised sound. Hero, team and tuning values are in `src/core.js`.

## Credits

- Material scans (plaster, stone, roof tiles, brick, planks): [Poly Haven](https://polyhaven.com), CC0
- [three.js](https://threejs.org), MIT, licence in `vendor/`
- Barlow Condensed, SIL Open Font License, in `fonts/`
