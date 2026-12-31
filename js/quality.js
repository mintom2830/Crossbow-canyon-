// Trades detail for smoothness, but only when it helps. Every step lightens all kinds of load at once, pixels, triangles
// and passes, because one phone runs out of one and the next of another. A phone in low-power mode is held at 30 fps
// however little it draws: if even a big step wins no time, everything goes back to how it was.
export const STEPS = [ // what nobody misses goes first; sharpness is given up last
  { scale: 1 },
  { scale: .95, lite: 1, env: 2, refl: .8, shadow: .75 },
  { scale: .90, lite: 2, env: 4, refl: .7, shadow: .67, ahead: 5, ao: 0 },
  { scale: .84, lite: 2, env: 4, refl: .6, shadow: .67, ahead: 5, ao: 0, plain: true, crowd: .7 },
  { scale: .76, lite: 3, env: 6, refl: .55, shadow: .5, ahead: 4, ao: 0, plain: true, crowd: .55 },
  { scale: .67, lite: 3, env: 6, refl: .5, shadow: .5, ahead: 4, ao: 0, plain: true, crowd: .45 },
  { scale: .58, lite: 3, env: 8, refl: .5, shadow: .5, ahead: 4, ao: 0, plain: true, crowd: .35 },
  { scale: .50, lite: 3, env: 8, refl: .5, shadow: .5, ahead: 4, ao: 0, plain: true, crowd: .3, msaa: 0 },
];
const LAST = STEPS.length - 1;
export class Governor {
  constructor(apply, level = 0) { this.apply = apply; this.level = level; this.target = 16.7; this.done = false; this.trial = null; this.base = 0; this.bad = 0; this.good = 0; this.ups = 0; this.rest(1500); }
  rest(ms) { this.hold = ms; this.acc = this.cnt = 0; }
  frame(ms) {
    if (this.off || ms > 1500) return; if (this.hold > 0) { this.hold -= ms; return; }
    this.acc += Math.min(ms, 120); this.cnt++; if (this.acc < 900 || this.cnt < 3) return;
    const avg = this.acc / this.cnt, slow = Math.max(19, this.target * 1.14), T = this.trial; this.acc = this.cnt = 0; this.trial = null;
    if (T?.up) { if (avg > slow) { this.ups = 9; this.set(T.from); } return; } // more detail was too much after all
    if (T && avg > T.was * .93) { // no quicker for it
      if (!T.deep && this.level < LAST) { this.trial = { ...T, deep: true }; this.set(Math.min(LAST, this.level + 3)); return; }
      this.set(T.from); this.done = true; this.base = T.was; this.bad = 0; return;
    }
    if (this.done) { this.bad = avg > this.base * 1.25 ? this.bad + 1 : 0; if (this.bad < 3) return; this.done = false; } // it was fine and no longer is: a phone running hot
    if (avg > slow) { this.good = 0; if (this.level < LAST) { this.trial = { from: this.level, was: avg }; this.set(Math.min(LAST, this.level + (avg > 45 ? 3 : avg > 30 ? 2 : 1))); } }
    else if (this.level && this.ups < 2 && avg < slow * .92 && ++this.good >= 14) { this.good = 0; this.ups++; this.trial = { up: true, from: this.level }; this.set(this.level - 1); }
  }
  set(l) { this.level = l; this.apply(l); this.rest(700); }
}

// The graphics menu. Automatic starts from what suits the device and lets the governor trim it; the others are fixed.
export const LEVELS = {
  low: { fine: 0, pixels: .85e6, refl: .28, msaa: 0, envEvery: 4, shadow: 1024, shadowFar: 1024, ao: 0, plain: true, ahead: 5, crowd: 40, crowdHi: 3, crowdNear: 6 },
  medium: { fine: 1, pixels: 1.35e6, refl: .42, msaa: 2, envEvery: 2, shadow: 1536, shadowFar: 1536, ao: 1, plain: false, ahead: 6, crowd: 72, crowdHi: 6, crowdNear: 9 },
  high: { fine: 2, pixels: 2.3e6, refl: .5, msaa: 4, envEvery: 1, shadow: 2048, shadowFar: 2048, ao: 1, plain: false, ahead: 7, crowd: 150, crowdHi: 16, crowdNear: 20 },
  ultra: { fine: 3, pixels: 5.2e6, refl: .75, msaa: 4, envEvery: 1, shadow: 4096, shadowFar: 3072, ao: 1, plain: false, ahead: 9, crowd: 150, crowdHi: 26, crowdNear: 30 },
};
