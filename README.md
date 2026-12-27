# Crossbow-canyon-
It about towel defense

## Tinyverse

A seamless 3D open world set around one ordinary house and garden, lit like a macro photograph. You are ten times smaller than an ant: a puddle is an ocean, a tree is a mountain, and the house is a country. Twenty-seven places share one map with no loading screens, almost anything solid can be climbed, and nearly all of it can be broken. You start at the wheel of a wind-up tin van on a muddy woodland track, with acorns on the roof to deliver to the little doors hidden in the rocks.

The paths between places are garden paths made for people: over a metre wide, so about sixty of you could lie head to toe across one, with boot prints, puddles and slabs across the lawn. Ant roads are narrower. Worlds saved before the paths were widened still open, and anything built beside a path settles onto the new ground.

Clover Town is a village for people your size, down a lane under the giant grass: timber cottages with leaf roofs and little red strawberry barns on three stone terraces round an acorn fountain, with a river, three footbridges and lamps that light at dusk. Every house has a door that opens and a furnished room inside. Nine people work there through the day and sleep at night. The baker swaps berries, seeds and nectar for bread. The pet keeper lets you adopt a baby insect that follows you, rides on your back when you hurry and digs up treats. The blacksmith makes your tools better, with no workbench of your own. The farmer hoes and picks in a strawberry field you can pick from too, and makes jam. The village guard walks the High Street and puts any place you ask for on your map. The mayor, at the Town Hall, wants something different every day and keeps the list of jobs for the town. The merchant at the General Store buys what you find for clover coins and sells ropes, arrows, armour and gliders, with one thing at half price each day. The village doctor heals every heart for nothing and swaps petals and honey for remedies to carry. The fisherman gives you a rod and grills your catch; you can fish from his jetty or any other water: cast where the dot points, wait for the float to go right under, and pull. The **World** page has a button that takes you straight there. In an older world, whatever you had already built on the village's ground stays, and the village leaves that plot out.

The water is clear and still, dark green in the deep, with the sky and whatever stands beside it mirrored on top. Weeds sway on the bed, leaves drift along, and rings run out from anything that touches the surface. Koi live in the garden pond and the duck lake and nowhere else; some come over to see who is there, and a splash sends them off. The mirror is simpler on the Low preset.

### Play

Open `dist/index.html` in a browser with WebGL 2, or run a local server:

```sh
npm install
npm run dev      # http://localhost:8080, rebuilds on change
npm run build    # writes dist/index.html and dist/game.js
npm test         # plays the built game in a headless browser (needs Playwright); add -- <pattern> for some checks only
```

| Driving | Action | Driving | Action |
| --- | --- | --- | --- |
| W, S | Drive, brake and reverse | A, D | Steer |
| Shift | Race on the wound spring | Space | Hop |
| C | Handbrake | E | Get out; H whistles the van back |
| G | Toot | T | Pick another door |

| On foot | Action | On foot | Action |
| --- | --- | --- | --- |
| WASD, Shift, X | Walk, run, keep running | E | Ride, drink, open |
| Space | Jump; in the air, open the leaf glider | R / T | Feed / follow me or give a job |
| Walk into a surface | Climb it | G | Pick up, put down |
| C, Q | Slide or dive, dodge roll | B or 6 | Build |
| Click, right click | Use held item (hold to break things), block | V | First or third person |
| 1 to 5 | Quick items | Tab, M, J | Bag, map, goals |
| Wheel, E, R while building | Next shape, group, material | Z, X while building | Turn the piece |

Plants are physical. Grass, flowers, ferns and bushes bend away as you brush past, spring back, and shake, rustle and shed bits when hit. Big leaves and flower heads hold you up: they dip under your weight, soften a fall and give your next jump a little extra. Walk into a stalk or a frond to climb up onto its leaf. The van, animals, thrown things and Pop Nuts push plants about too.

Anything the white dot points at can be broken by holding click or the use button: soil, rocks, plants, fences, furniture, the house, trees and your own pieces. A hammer is quickest on stone, a shovel on soil. Big things crack into rough chunks and splinters, and the holes stay. Throw a lit Pop Nut (three from 2 seeds, 2 stone and 1 sap) to take a bite out of everything at once. Plants grow back after a while; soil under the house, on the street and at the water's edge does not dig.

Hit wood to get wood, then build with it. Every shape comes in every material: straight and round walls, doors, arches, round windows, low walls, triangle and half-round gables; square, quarter-circle and triangle floors and stairs; triangle, sloped, half-tube, pointed, cone and dome roofs; posts, logs and boulders. The material decides how long it lasts, and the best hammer you own decides which materials you can use:

| Strength | Material | A wall costs | Hammer |
| --- | --- | --- | --- |
| 1 | Grass, Petal (bouncy) | 2 grass fibre, 2 petals | twig |
| 2 | Mud | 1 clay, 1 grass fibre | twig |
| 3 | Wood | 2 twig wood | twig |
| 4 | Brick | 3 clay | stone |
| 5 | Stone | 3 stone | stone |
| 6 | Tin | 2 scrap | tin |
| 7 | Crystal | 2 crystal, 1 stone | crystal |

Walls snap to the edges of the floor you stand on or look at, roofs snap over your head, and pointing at a finished piece offers the next one along or above. Four round walls make a tower and a cone or dome drops on top. Angry bugs chew through walls: grass goes in seconds, stone holds for a long while, tin and crystal never give, and neither minds a Pop Nut. Point at one of your pieces to upgrade it to the next material on the spot; the old one is refunded. Bases made of blocks in earlier versions load as rounded chunks of the same material.

The flower-pot house beside the starting track holds an explorer's trunk with a leaf cap (hunger and thirst come a third slower), a backpack (often an extra piece from whatever you break), an acorn shield (blocks from the front and sides for little stamina), a twig bow and a dozen arrows. Hold use to draw, aim with the dot, let go to shoot, and walk over the arrows that missed. All of it can be crafted too.

Phones and tablets get a joystick (push to walk, slide well past the edge to run) and buttons that can be moved and resized in Settings. Gamepads work too.

The game keeps itself smooth: it measures how fast the screen can go (again after the first touch, because phones hold a page at 30 pictures a second until then), and when it falls behind it first drops extras such as far plants and lens blur, then a little resolution, then a whole graphics level. A level picked in Settings is where it starts; untick "Adjust to keep it smooth" to pin it. Add `?q=low`, `medium`, `high` or `ultra` to the address to force a graphics preset. The world saves itself in the browser every few seconds; Settings can export it as a code to move to another device.

### How it fits together

| Files | Job |
| --- | --- |
| `layout.js`, `terrain.js`, `caves.js` | Region map, height field, streamed terrain chunks, tunnels |
| `scatter.js`, `flora.js`, `landmarks.js`, `farlands.js`, `kit.js` | Instanced plants and rocks, their models, the large hand-placed structures near and far |
| `decor.js`, `nature.js`, `village.js`, `things.js`, `places.js` | The set-piece kit and its models: boulders, arches, falls and pools; little houses, stalls, bridges and towers; lost human things; and where each one stands |
| `vilmap.js`, `town.js`, `square.js`, `field.js`, `homes.js`, `shops.js`, `clover.js`, `services.js`, `bread.js`, `fish.js`, `herbs.js` | Clover Town: its plan, putting it on the ground, the square with bridges, steps and fountain, the strawberry field, the house kit, the bakery and pet shop, the farmhouse, Town Hall, smithy and homes, the store, clinic and fishing house, and what is baked, caught and dried |
| `people.js`, `folk.js`, `clan.js`, `crew.js`, `jobs.js`, `pets.js` | The villagers' day and work, their sculpted models, what they swap, say and ask for, and the pets you can adopt |
| `van.js` | The wind-up van: springs, grip, mud, chase camera, doors and deliveries |
| `shards.js`, `blocks.js` | Breaking things: the rough chunks the world cracks into, clipping landmark triangles to them, filling in the cut faces, remembering every hole |
| `parts.js` | Building parts: every shape as a set of surfaces, and how each material covers a surface |
| `physics.js`, `player.js`, `hero.js`, `tiny.js`, `gear.js`, `archery.js`, `angling.js` | Signed-distance collision, movement and camera, procedural character animation, the boy's sculpted model, his tools and gear, arrows in flight, fishing |
| `eco.js`, `critters.js`, `ant.js`, `lady.js`, `bee.js`, `cute.js` | Creature behaviour and memory, models and foot placement, and the sculpted animals |
| `events.js`, `env.js`, `fx.js`, `waters.js` | Weather, seasons, humans, dog, bird, colony wars; sky and light; water and particles; koi, drifting leaves and ripple rings |
| `build.js`, `props.js`, `inv.js`, `items.js`, `quests.js`, `save.js` | Snapping, placing, upgrading and merging what you build, vehicles, items, crafting, goals, saving |
| `materials.js`, `sheets.js`, `bake.js`, `pipeline.js`, `quality.js`, `warm.js` | Surface shading, ground and leaf sheets, sharpening, lens blur and other post effects, presets, shader warm-up while loading |
| `ui.js`, `map.js`, `icons.js`, `input.js`, `audio.js` | HUD and menus, map, rendered icons, controls, synthesised sound |

Every model and sound is generated in code. The ground and leaf sheets in `src/tex` are rendered by `tools/textures` and kept in the repository. The only outside asset is the Fredoka typeface.
