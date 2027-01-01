# Final Bell

A 3D fighting game for the browser, in first or third person. Box your way through five opponents, or meet the same five with swords or guns. Both bodies take real damage, a knockout stops time and shows what broke inside, and winning pays prize money to spend in the shop.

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
| H | High kick. Shift + H kicks the leg |
| O | Push kick |
| F | Haymaker, when the bar is full |
| V | First person, third person, TV camera |
| M | See the opponent's muscles, or put the skin back on |
| Esc | Pause |

Phones and tablets get on-screen controls. In the two outside cameras, movement follows the screen instead: D goes right, W goes away from you.

The kind of fight and the camera are picked on the main menu. The camera, first person to begin with, is the same for all three, and V or the Camera button changes it during a fight. Each kind of fight has its own ladder. Menu > Controls lists the keys for all three.

## Swords

J and K cut from either side, L is an overhead, I a thrust, and Shift aims low. Space guards, and a guard raised just in time parries. Nobody gets up from a sword fight.

Every hit opens a wound where it lands: a piece of skin comes away, the muscle shows, and it bleeds. The last cut can take off an arm or a lower leg. Settings > Sword wounds > Cuts only keeps the limbs on.

## Guns

Mouse to aim, left click to fire, right click for the sights, Space to duck behind cover, Shift to run, R to reload, F to slow time when the bar is full. Best of three rounds of 90 seconds, in a container yard at night. Without a mouse, the arrow keys aim, J fires and K uses the sights.

## Money

Purses run from $50,000 to $5 million, more with weapons, with bonuses for knockouts and for finishing early. The shop sells training, gear, swords, guns and gloves. Prices and payouts are in `js/shop.js`.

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

## What broke inside

When an opponent goes down, time almost stops, his flesh turns to glass round the place that was hit, and you see the bone give way. It happens in all three kinds of fight.

- **Fists and feet** crack or cave in what they land on: skull, nose, jaw, teeth, ribs or thigh bone. An ordinary knockdown leaves hairline cracks. The blow that ends the fight breaks the bone.
- **Blades** part the bone along the line of the cut, and a severed limb comes away with its bones in it.
- **Bullets** are followed from the muzzle. His head or chest is laid open so you can watch the bullet go through, then you see the hole it left on the way out.

Enter or a tap skips it. Settings > Slow-motion look inside turns it off.

The shot is in `js/inside.js`. It finds the struck bone under the blow and breaks it there and then, so no two fractures are alike. The skeletons are made by `tools/build_skeleton.py` from the same atlas as the muscles and fitted inside each opponent. They are about 1.3 MB for each fight, fetched while the fighters walk out.

## The picture

Menu > Graphics builds the image up one layer at a time (keys 1 to 7).

1. **Meshes**: sculpted, rigged boxers with facial expressions, gloves, ring, hall and crowd (`js/rig.js`, `js/fighter.js`, `js/arena.js`)
2. **Materials**: light-scattering skin with sweat and bruising, leather, satin, canvas (`js/materials.js`)
3. **Shadows**: two shadow lights whose edges soften with distance (`js/materials.js`)
4. **Bounced light**: light off the canvas and between the fighters, with contact darkening (`js/materials.js`)
5. **Reflections**: the arena's own lights in every glossy surface, plus a mirror pass for the canvas (`js/main.js`, `js/post.js`)
6. **Smoke**: ray-marched haze with light shafts that fighters block (`js/post.js`)
7. **Camera**: depth of field, shutter blur, glare, film response, and a hand-held operator (`js/post.js`, `js/camera.js`)

Blur is off by default and can be turned on under Settings. Quality is automatic by default: the loading screen times a few frames to choose a starting point, then the picture steps down a little at a time if frames take too long, and goes back up if that did not help. The picture always fills every dot of the screen: slower machines give up haze, reflections and shadow softness first, and only then draw the scene with fewer dots and enlarge it along its edges (`STEPS` in `js/main.js`, `ENLARGE` in `js/post.js`).

Settings > Fight speed runs fights at normal, fast (the default) or very fast speed. Opponents do not react any quicker in a faster fight.

## Code

`js/combat.js` is the whole fight simulation. It runs at a fixed 60 steps a second and knows nothing about graphics, so it can be tested on its own. `js/ai.js` holds the opponents' decisions and `js/roster.js` their stats. `js/sword.js` and `js/gun.js` are the other two simulations, built the same way. `js/armed.js` holds weapons and stances, `js/gore.js` wounds and severed limbs, `js/inside.js` the slow-motion view of what broke, `js/gunplay.js` aiming, tracers and bullet holes, and `js/yard.js` the container yard.

```
node test/balance.mjs 40   # simulates bouts, prints win rates for each opponent (add "injuries" for how often each one happens)
node test/injuries.mjs      # checks the injury rules, in a second or so
node test/money.mjs         # checks prize money and the shop's rules
node test/smoke.mjs        # plays a boxing match in Chromium through its own buttons and keys (needs Playwright)
node test/smooth.mjs       # fight speed, steady timing, automatic quality, a sharp picture at every level, and no shader left to build once a fight has begun
node test/weapons.mjs      # the same for swords, guns and the shop (add a folder, then sword, gun or shop, for one part)
```

`node tools/pack_web.mjs` writes `dist/`, the same game with its models stored as JSON, for hosts that refuse `.glb` files. `node test/smoke.mjs dist` and `node test/weapons.mjs dist` test that copy.

## Assets

- Bodies, faces, hair, skin photographs and clothing come from [MakeHuman](http://www.makehumancommunity.org/) and are CC0. `tools/build_fighters.py`, `tools/build_textures.py` and `tools/build_crowd.js` turn that data into the files in `assets/`. The referee's two textures were prepared by hand from the same source.
- Gloves (`tools/build_gloves.py`; `glove_lo.glb` is the same with a cell size of .0105, for shadows and reflections), boots, trunks, canvas, signs and all sound are generated by this project.
- Muscles and bones: [BodyParts3D](https://lifesciencedb.jp/bp3d/), © The Database Center for Life Science, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed here: posed, fitted to these boxers, joined, simplified and thickened. The simplified meshes came by way of [Human Atlas](https://github.com/vinaysingh-05/human-atlas) and the Dagno Anatomy Model.
- [three.js](https://threejs.org/) r180, MIT licence, in `vendor/`.
- The enlarging and sharpening steps follow AMD FidelityFX Super Resolution 1, MIT licence (`vendor/FSR-LICENSE.txt`).
- `assets/skin_fine.jpg` (pores and leather grain) is made by `tools/build_skin_fine.py`.
- League Gothic and Barlow Condensed, SIL Open Font License.
