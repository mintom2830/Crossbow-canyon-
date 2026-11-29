# Crossbow-canyon-
It about towel defense

## Doodle Playground (index.html)

A 4-player free-for-all on a huge 130 m page of notebook paper, starring the Classic Doodle model. Fall off the edge of the page and you lose a life.

- Play vs 3 bots (easy, normal or hard), a practice range, or online: Quick match, private rooms with a 4-letter code, bots fill empty seats.
- Three lives each, sudden death at 2:10 (the ink ring closes in), time up at 4:00, last one standing wins.
- Online play uses the claude.ai page's `room` feature: the room's host runs the match and decides every hit; other players send their controls, predict their own doodle and see everyone else interpolated. If the host leaves, the next player takes over.

Source lives in `src/` (`core.js` rules, physics, bots; `gfx.js` 3D; `vm.js` first person: camera, hands, weapons; `app.js` input, HUD, networking; `main.js` loop; `page.html` layout). Run `python3 tools/build.py` to rebuild `index.html`.

### First person (the default; T or Settings switches to the third-person view)
- The camera sits at your doodle's eyes (1.32 m, 0.92 m crouched): full turn left and right, look up and down to 83°, a 90° horizontal field of view you can change. Head bob, breathing, sprint, crouch, jump and landing dips are all scaled by the "Head bob, sway" and "Screen shake" settings.
- Your hands and weapon are drawn in their own pass with their own field of view, low on the right, so they never poke into walls and never cover the crosshair. They are cartoon gloves on sleeves in your colour, one skinned mesh per arm: shoulder, elbow (two-bone IK), wrist, three fingers and a thumb, gripping points on each weapon.
- Three weapons (1, 2, 3 or the wheel): the finger gun (your right hand, never needs reloading), the pen blaster (fast, a 24-shot ink cartridge) and the pencil rifle (slow, hard-hitting, a scope, 4 shots, the sharpener crank works the action). Each has its own damage, speed, spread, recoil, zoom and sound.
- Weapon handling: sway behind your look, a walking figure eight, spring-damped recoil that climbs a little and settles, raised on sprint, lowered at walls, dips on landing. Aim down the sights (right mouse) lines the sight up with the crosshair. Reload (R): the left hand pulls the cartridge and slots a new one in, or turns the crank. F looks your weapon over.
- Shots leave from your eyes along the crosshair (drawn from the muzzle), so they go where you aim. A hit marker, a red crosshair over a rival, and an arc showing where a hit came from.
- Moving: Shift sprints (8.6 m/s), C crouches (lower, steadier, smaller to hit; you stand when there's headroom).
- On a computer the first click captures the mouse; Esc lets it go and pauses. Phones: drag the right side to look (the shoot button turns you too), aim, reload, swap and duck buttons, the stick pushed fully forward sprints. Controllers: right stick looks, LT aims, RT fires, X reloads, Y swaps, B crouches, L3 sprints. Aim assist helps on touch and controllers (Settings).
- Online, everyone sees you as your full doodle: weapon in hand, aiming where you look, crouching, sprinting, reloading, switching and flinching when hit.
- The third-person camera stays where you put it (drag, right-drag or Z/C to turn it). Following your doodle can be switched on in Settings.
- Auto aim (lock-on): pulling the trigger locks on to the rival nearest your aim, and a rival who shoots you, or whom you hit, gets locked too. Your shots then go to them (leading where they run) and the view keeps them on your crosshair wherever they go; swiping or the shoot button can't pull it off them (a big mouse move pauses it for a moment).
- Shots leave marks on everything: cracked ink holes on walls, books, trees, crates and erasers, ink blots on the page, chips flying off. Crates and the big erasers are breakable cover: shoot them enough and they crumble (you can walk through where they stood), then they come back. Q (or the lock button on phones) locks on or lets go.
- Tall pieces: the tower has a second tier at 9 m (ground pad to the roof, roof pad to the top), the big books and notebooks have a second level, a lift beside each big book rides from the ground to the top, and the corner pencil cups stand 6.3 m tall.
