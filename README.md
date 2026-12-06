# Crossbow Canyon

A 3D crossbow shooting game set in a red-rock desert canyon. Targets stand down the
canyon from 18 m out to 560 m. **The farther the target you hit, the more money you make.**
Spend it at the Trading Post on stronger crossbows and gear, then reach for the far targets.

## The shooter

You watch your marksman from over the shoulder. Each shot plays out in full:

- **Ready:** the crossbow is shouldered and follows your aim. The weapon box says *Ready*.
- **Shooting:** the string snaps forward, the crossbow kicks up, and the bolt leaves the tip.
- **Loading:** the shooter lowers the crossbow, pulls the string back to the latch, reaches
  over the shoulder for a bolt from the quiver, lays it on the rail and brings the crossbow
  back up. The weapon box says *Loading…* until the crossbow is ready again.

The Canyon Repeater is cocked with one pump of its lever, and the Thunder Ballista is wound
back with a crank. Looking through the scope switches to the sight.

## Play

Open `index.html` in a modern browser (it loads three.js from a CDN, so it needs an internet
connection). No build step.

## How it pays

A bullseye is worth `5 + 0.5·d + 0.02·d²` dollars at distance `d` metres, so payouts grow
fast with distance:

| Distance | Bullseye |
|---------:|---------:|
| 18 m | $20 |
| 100 m | $255 |
| 320 m | $2,213 |
| 560 m | $6,557 |

Outer rings pay less (red 60%, blue 40%, black 25%, white 15%); a Perfect X pays 150%.
Hitting in a row builds a streak bonus of up to ×2. The moving target pays ×1.5, and a
golden target appears now and then that pays ×3 for 22 seconds.

## Controls

| Desktop | Phone / tablet | Action |
|---|---|---|
| Mouse (or arrow keys / WASD) | Drag | Aim |
| Click or Space | Fire | Shoot |
| Hold right-click, or Q | Scope | Look through the scope |
| Hold Shift | Hold Steady | Hold your breath to steady the sight |
| B | Shop | Trading Post |
| 1–5 | | Switch to an owned crossbow |
| C | | Bolt cam on or off |
| M | | Sound on or off |
| Esc or P | Pause | Pause and settings |

## Skills

- **Drop:** bolts fall over distance. Aim above far targets using the marks under the crosshair
  (each long mark is 1°).
- **Wind:** watch the flags down the range and aim into the wind.
- **Sway:** the sight drifts, more when zoomed. Hold your breath for a steady moment, but not
  for too long.
- A miss near a target tells you how far high, low, left or right you were.

## Shop

Crossbows: Pine Crossbow (start), Hunter Crossbow, Canyon Repeater, Steel Arbalest,
Thunder Ballista. Gear: Rangefinder, Wind Gauge, Steady Grip, Turkey Fletching, Lucky Spurs,
Marksman Brace, Ballistic Sight.

Progress is saved in your browser.
