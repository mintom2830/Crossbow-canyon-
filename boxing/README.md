# Final Bell

A first-person 3D boxing game for the browser. You see the fight through your own eyes, and both bodies take real damage. Five fights to the title, with knockdowns, a ten count, slow-motion replays, a corner between rounds and judges' cards.

## Play

```
node serve.mjs        # then open http://127.0.0.1:8080/
```

There is no build step. Any static file server works; opening `index.html` straight from disk does not, because browsers block modules on `file://`.

| Key | Does |
| --- | --- |
| W, S | Step in, step back |
| A, D | Circle left, circle right |
| J, K | Jab, cross |
| L, I | Hook, uppercut (short range) |
| Shift | Hold with a punch to hit the body |
| Space | Guard (add Shift for a low guard) |
| Q, E | Slip left, slip right |
| C | Duck |
| F | Haymaker, when the bar is full |
| V | First person, over the shoulder, TV camera |
| M | See the opponent's muscles, or put the skin back on |
| Esc | Pause |

Phones and tablets get on-screen controls. In the two outside cameras, movement follows the screen instead: D goes right, W goes away from you.

## Getting hurt

Every clean punch lands somewhere: nose, eye, brow, temple, jaw, ribs, liver or stomach. Damage adds up there, and it lasts.

| Injury | What it does |
| --- | --- |
| Broken nose | Eyes water, blood runs, wind comes back slower |
| Cut brow | Bleeds into the eye. The doctor stops the fight if it gets bad enough |
| Swollen eye | Closes that side's view. An opponent stops seeing punches from there |
| Broken jaw | Head shots daze faster |
| Cracked rib | Less wind, and body shots hurt more |
| Cracked skull | One more clean shot can end it |
| Concussion | Double vision and ringing ears. Enough of it, and a knockdown means passing out |

If you pass out, the screen goes black while the referee counts. You wake up part way through and have to get up from there. An opponent who is out cold is not counted; the referee waves it off. Between rounds you can pick ice, the cutman, water or rib work.

All of the rules are in `js/combat.js`. How it looks on the body is in `wounds()` in `js/fighter.js` and the skin shader in `js/materials.js`. What it is like from inside is `senses()` in `js/main.js`.

## Under the skin

Every opponent has real muscles, tendons and bones. Menu > Muscles is an anatomy chart: his right side shows the surface muscles, his left side the deep ones, and 26 names point to them. Turn him by hand, zoom in, pick a name to light a muscle up, or have him shadowbox and watch them work. **M** shows the muscles during a fight.

- The shapes come from an anatomical atlas and are fitted to each boxer's own body by `tools/build_muscles.py`. The rectus abdominis and latissimus dorsi are modelled by that script, and the face muscles are drawn onto each boxer's own head.
- `js/muscles.js` works out how hard each muscle is pulling from the pose. Working muscles swell and redden, and on normal skin they show through as ridges and strands.
- The muscles are a separate download of about 5 MB, fetched the first time they are shown.

## The picture

Menu > Graphics builds the image up one layer at a time (keys 1 to 7).

1. **Meshes**: sculpted, rigged boxers with facial expressions, gloves, ring, hall and crowd (`js/rig.js`, `js/fighter.js`, `js/arena.js`)
2. **Materials**: light-scattering skin with sweat and bruising, leather, satin, canvas (`js/materials.js`)
3. **Shadows**: two shadow lights whose edges soften with distance (`js/materials.js`)
4. **Bounced light**: light off the canvas and between the fighters, with contact darkening (`js/materials.js`)
5. **Reflections**: the arena's own lights in every glossy surface, plus a mirror pass for the canvas (`js/main.js`, `js/post.js`)
6. **Smoke**: ray-marched haze with light shafts that fighters block (`js/post.js`)
7. **Camera**: depth of field, shutter blur, glare, film response, and a hand-held operator (`js/post.js`, `js/camera.js`)

Quality is automatic by default: it lowers the resolution first, then the quality level, when frames take too long.

## Code

`js/combat.js` is the whole fight simulation. It runs at a fixed 60 steps a second and knows nothing about graphics, so it can be tested on its own. `js/ai.js` holds the opponents' decisions and `js/roster.js` their stats.

```
node test/balance.mjs 40   # simulates bouts, prints win rates for each opponent (add "injuries" for how often each one happens)
node test/injuries.mjs      # checks the injury rules, in a second or so
node test/smoke.mjs        # plays the game in Chromium through its own buttons and keys (needs Playwright)
```

`node tools/pack_web.mjs` writes `dist/`, the same game with its models stored as JSON, for hosts that refuse `.glb` files. `node test/smoke.mjs dist` tests that copy.

## Assets

- Bodies, faces, hair, skin photographs and clothing come from [MakeHuman](http://www.makehumancommunity.org/) and are CC0. `tools/build_fighters.py`, `tools/build_textures.py` and `tools/build_crowd.js` turn that data into the files in `assets/`. The referee's two textures were prepared by hand from the same source.
- Gloves (`tools/build_gloves.py`), boots, trunks, canvas, signs and all sound are generated by this project.
- Muscles and bones: [BodyParts3D](https://lifesciencedb.jp/bp3d/), © The Database Center for Life Science, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed here: posed, fitted to these boxers, joined, simplified and thickened. The simplified meshes came by way of [Human Atlas](https://github.com/vinaysingh-05/human-atlas) and the Dagno Anatomy Model.
- [three.js](https://threejs.org/) r180, MIT licence, in `vendor/`.
- League Gothic and Barlow Condensed, SIL Open Font License.
