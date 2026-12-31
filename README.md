# Crossbow-canyon-
It about towel defense


## Acqua Alta

A speedboat chase that runs in the browser. Outrun the police launches, shove
them into walls and other boats, and jump the iron bridges. There are five
places to race through and six boats to drive.

### Play it

The game is plain HTML, CSS and JavaScript with no build step. It loads
JavaScript modules, so open it through a small web server and not by
double-clicking the file:

```
python3 -m http.server 8000
```

Then visit http://localhost:8000. It needs a browser with WebGL 2.

| | Phone | Keyboard | Gamepad |
|---|---|---|---|
| Steer | Drag left or right | Arrow keys or A and D | Left stick |
| Boost | Hold the dial | Space, Shift, Up or W | A or right trigger |
| Brake | | Down or S | B or left trigger |
| Pause | Pause button | P or Esc | |
| Mute | Speaker button (menu and pause) | M | |

### The boats

Pick one on the title screen with the arrows, the arrow keys or a swipe. The
game remembers your choice.

| Boat | Kind | Good at | Watch out for |
|---|---|---|---|
| Rosso di Sera | Mahogany runabout | A bit of everything | |
| Lampo Blu | Offshore racer | Speed | Slow to turn |
| Dogaressa | Water limousine | Long boosts, takes hits well | Average speed |
| Zanzara | Water scooter | Tight steering, small gaps | Hits hurt more |
| Argento Vivo | Record hydroplane | Top speed, long jumps | Fragile |
| Nonna Pina | Harbour tug | Shoving launches | Slowest |

Handling numbers for each boat are in the `FLEET` list in `js/fleet.js`.

### The places

Tap a picture on the title screen. The game remembers your choice.

| Place | What it is like |
|---|---|
| Canal Grande | Venice at noon: brick and plaster palaces, stone bridges, washing lines |
| Burano | Low, brightly painted houses in the evening sun |
| Carnival night | Venice after dark, with string lights, lit windows, masks and confetti |
| Amsterdam | Brick gables, bare trees and bicycles in falling snow |
| Floating market | Wooden stilt houses, palms, lanterns and fruit boats |

Each place is one entry in the `MAPS` list in `js/towns.js`.

### Settings

The sliders button on the title screen, or Settings in the pause menu.

- **Graphics:** Automatic, Low, Medium, High or Ultra. Automatic starts from
  what suits the device and lowers the detail when the game runs slowly.
- **Motion blur**, **Camera shake** and **Show frame rate** can be switched on
  or off.

### How it is put together

The canal, houses, bridges and boats are built by the code while you play, so
every run is different. The wall, wood and stone surfaces, the skies, the people
and their movements come from files in `assets/`. Every sound is generated.

| File | What it does |
|---|---|
| `js/main.js` | Start-up, menu, settings and the frame loop |
| `js/game.js` | Boat handling, floating, damage, police, traffic, pickups, scoring |
| `js/camera.js` | Chase, jump, takedown and menu cameras |
| `js/track.js`, `js/city.js` | The canal, and the city blocks that stream in along it |
| `js/facade.js`, `js/props.js` | House fronts, bridges, cafes, laundry, plants |
| `js/towns.js`, `js/weather.js` | The five places, snow and confetti |
| `js/crowd.js`, `js/props3d.js` | The people, how they move, and what they wear and carry |
| `js/fleet.js` | The six boats you can drive, and how each one handles |
| `js/boatkit.js` | Shared parts for boats: hulls, rails, seats, engines, lettering |
| `js/boats.js` | Police launches, traffic, the helicopter, ramps and pickups |
| `js/water.js` | Water surface, wakes and foam |
| `js/particles.js` | Spray, smoke and fire |
| `js/render.js` | Shadows, reflections, bloom, motion blur, colour grade |
| `js/quality.js` | Graphics levels, and the automatic one |
| `js/textures.js`, `js/assets.js` | Surfaces, and loading them |
| `js/audio.js` | Engine, sirens, effects and music |

### Credits

- People: [MakeHuman](http://www.makehumancommunity.org) core graphical assets
  (CC0).
- Movements: the data used in this project was obtained from mocap.cs.cmu.edu.
  The database was created with funding from NSF EIA-0196217.
- Surfaces and skies: [Poly Haven](https://polyhaven.com) (CC0).
- `vendor/` holds [three.js](https://threejs.org) (MIT licence). `fonts/` holds
  Yesteryear and Barlow Condensed (SIL Open Font License).
