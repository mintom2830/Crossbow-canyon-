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
| Crouch | C | down arrow | right stick click or D-pad down |
| Reload, pause | R, Esc | reload, pause | X, Menu |

A phone held upright turns the game sideways by itself. Settings has graphics levels, look speed, view angle, volume, motion blur, camera shake and aim assist. On "Automatic" the game times a few frames behind the loading screen to pick a level for the device, then holds the frame rate while you play by lowering its resolution first and dropping effects after that. Running straight ahead turns into a sprint, and an empty gun reloads, by themselves.

## Graphics levels

| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Scene, finished picture (lines) | 600, 760 | 820, 1000 | 1080, 1300 | 1620, 2160 |
| Sun shadow map | 2048 | 2048 | 4096 | 8192 |
| Surface textures | 512 | 768 | 1024 | 1024 |
| Relief (displacement) | off | off | 8 steps | 16 steps |
| Ambient occlusion, contact shadows | off | on | on | on |
| Screen-space reflections, sunlit haze | off | off | on | on |
| Anti-aliasing | FXAA | FXAA | 4x MSAA | 4x MSAA |

The scene is scaled up to the finished picture with a sharpening step, so a lower scene resolution does not look blurred. Motion blur is off unless it is switched on in Settings.

All levels share the scanned materials, baked bounce light, eye adaptation and filmic tone mapping. The map is split into blocks that are skipped when out of view, and thin trim is left out with distance.

## Test

    NODE_PATH=$(npm root -g) node tools/test.mjs

Plays the real game in headless Chromium (needs Playwright) and checks movement, hook, glide, brake, weapon, barrier, grenades, healing, water, destruction, capture, respawn, match end and a full round of bots.

## Code

`src/town.js` builds the map, `render.js` draws it, `physics.js` and `destruct.js` handle collision and breaking, `player.js`, `bots.js` and `combat.js` the fight, `game.js` the match rules, `hud.js` the display, `audio.js` the recorded sound with distance, echo and walls in the way, `life.js` birds and dust, `viewmodel.js` the arms and gun, `character.js` and `gait.js` the soldiers and their recorded strides, `gi-solve.js` the bounced light (worked out by a helper thread, `gi-worker.js`, after a house falls), `stage.js` loads and assembles everything. `tools/` holds the scripts that packed the assets. Hero, team and tuning values are in `src/core.js`.

## Credits

- Material and sky scans: [Poly Haven](https://polyhaven.com), CC0
- Models, all [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Each was simplified, recoloured or re-dressed for this game:
  - Soldiers: [Tactical Response Officer](https://sketchfab.com/3d-models/tactical-response-officer-9b918aa9aa4d48dab690e7d5b218a335) by liamoliphant
  - First-person arms and their animation: [fps smg9 animated](https://sketchfab.com/3d-models/fps-smg9-animated-e77e2cd81dc048b998fd4652da644eb0) by DJMaesen
  - Crates and barrels: [Crates](https://sketchfab.com/3d-models/crates-bf812d98bfd3449f9a6daf75540174c8) by DJMaesen
  - Ivy: [Ivy](https://sketchfab.com/3d-models/ivy-d8991bd2a8c84e96b15a721a833bd4c3) by Daniel Gryningstjerna
  - Climbing rose, flowers: [Rose bush](https://sketchfab.com/3d-models/rose-bush-3f97dc47b0fd4b1382f169d2f1d3b309) by RosticOstafi
  - Cypress: [Cypress tree](https://sketchfab.com/3d-models/cypress-tree-249d8cb553a8469e9d645713f8e96ed1) by ElectroNick
  - Café set: [Tables And Chairs](https://sketchfab.com/3d-models/tables-and-chairs-7193b868ef684578afd230a59ef9be8f) by OfekDavid
  - Parasol: [White outdoor Umbrella](https://sketchfab.com/3d-models/white-outdoor-umbrella-d6c9705a4f8e421ea473196ab9910088) by Ngo.Phuoc.Truong
  - Chalkboard: [Chalk Board Asset](https://sketchfab.com/3d-models/chalk-board-asset-24e5f32fcf544b57a47729330529e13c) by WaajaaH
  - Street lamp: [Victorian Street Lantern](https://sketchfab.com/3d-models/victorian-street-lantern-4c23a8c8d15c45118c4879e3712eb5b7) by Shaddy
  - Bench: [Bench Wooden 01](https://sketchfab.com/3d-models/bench-wooden-01-1400c9340d5049589deb43601462ac55) by randombug
  - Bicycle: [Rusty Bicycle](https://sketchfab.com/3d-models/rusty-bicycle-08d23d386ea54399bf56e5f01a392674) by Piotr "Pjot" Dyderski
- Walking, jogging and running: averaged from recordings in the [Carnegie Mellon University motion capture database](https://mocap.cs.cmu.edu), by way of the [CMU-Mocap-SOMA](https://huggingface.co/datasets/kakakim/CMU-Mocap-SOMA) conversion. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. The flat-out sprint is the fastest recording with a longer reach and more lean.
- Sounds: recordings from [Freesound](https://freesound.org) by way of FSD50K, all CC0: Adam_N, Anthousai, BMacZero, BeeProductive, Brokenphono, Cribbler, Frankie01234, IJerry2595I, KieranKeegan, Marregheriti, RutgerMuller, SamsterBirdies, SuperPhat, Unopiate, Yoyodaman234, akennedybrewer, benjaminharveydesign, bolkmar, callumgrgbrrgbrvb, creapersound, dADDoiT, danhelbling, deathnsorrow, klangfabrik, ldezem, michorvath, minian89, moosegravy, northern87, samueljustice00, thearxx08
- The gun was modelled for this game.
- [three.js](https://threejs.org), MIT, licence in `vendor/`
- Barlow Condensed, SIL Open Font License, in `fonts/`
