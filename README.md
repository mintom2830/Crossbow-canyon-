# Toss Tycoon 3D

A 3D third-person throwing game: the farther you throw, the more money you make.

Open `index.html` in any browser (phone or desktop). It is a single self-contained file:
no install, server or internet connection needed.

## How to play
1. Tap (or press Space) to lock in the **angle**. Watch the dial at the bottom, or your thrower's pointing arm.
2. Tap again to lock in the **power**.
3. Your thrower winds up (knee lift and lean back), strides forward and whips it over the top. The camera holds on the
   follow-through for a moment, then chases your throw down the field as it flies, bounces, tumbles and rolls.
4. You earn money for every meter. Grab floating gold coins in the air for bonus cash.
5. Spend money in the **Shop** on better things to throw and upgrades.

The red **BEST** flag on the field marks your record.

## Things to throw
Rock → Baseball → Football → Frisbee (glides) → Rubber Chicken (super bouncy) → Pocket Rocket (has thrust) → Tiny UFO.
Each one also pays a bigger money multiplier.

## Real physics on landing
Everything you throw is a real tumbling object with its own shape, weight, spin, bounce and grip on the grass:
a lumpy rock tumbles and flops onto a flat side, a baseball rolls smoothly, a football bounces wildly end over end,
a frisbee rolls on its edge and falls flat, the rubber chicken flails and bounces, and the rocket skids on its side.

## Everything breaks
Land hard and things **break**, up to 3 times per throw (all except the baseball, which is tough). Real parts snap off and tumble away across the grass:
- **Rock:** the knob cracks off and chunks fly; the rock gets smaller each time.
- **Football:** the laces snap off, then it pops and goes flat (and stops bouncing so much).
- **Frisbee:** the white rim pops off and rolls away like a hoop, then plastic chunks crack out.
- **Rubber chicken:** a leg pops off, then both wings, then the head (with feathers everywhere).
- **Pocket rocket:** fins snap off, then the nose cone and nozzle blow off in little explosions.
- **Tiny UFO:** lights pop out, then the glass dome shatters and the little alien falls out, then it gets dented.

## Test mode (everything free)
For now the shop is in **test mode**: every throwable and every upgrade costs $0, so you can try everything right away.
To bring back the real prices, set `FREE_MODE = false` at the top of `src/main.js` and run `npm run build`.

## Upgrades
Arm Strength, Aerodynamics, Springy Ground, Cash per Meter, Boost Pads (launch you forward when you land on them),
Slow Meter (easier aiming), Lucky Charm (better jackpots). Progress saves automatically in your browser.

## Jackpot
Every throw has a **25% chance** (about 1 in 4) to hit the jackpot. When it does, a slot-machine reel spins and multiplies
that throw's money by x3, x5, x10, x25, x50 or even x100, with coin rain and fireworks. The **Lucky Charm** 🍀 upgrade
makes the big multipliers (x25 and up) more likely.

## Get buff
Every upgrade makes your thrower more muscular: Arm Strength grows the muscles the most, and every other upgrade adds a bit.
When you leave the shop after upgrading, your thrower flexes while the muscles grow. As your muscle level rises you unlock new looks:
**Rookie** (t-shirt and cap) → **Athlete** (tank top) → **Pro** (red tank top, headband, wristbands) → **Titan** (shirtless with abs and a champion belt).
The shop shows your current muscle level and the next look.

## Development
The game source is in `src/` (`main.js` uses [three.js](https://threejs.org)). `index.html` is generated from it:

```sh
npm install
npm run build   # bundles src/main.js + three.js into index.html
```
