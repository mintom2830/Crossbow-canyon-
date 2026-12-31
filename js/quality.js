// Trades detail for smoothness, but only when it helps. A phone in low-power mode is
// capped at 30 fps however little it draws, so a step that wins no time is undone.
export const STEPS = [1, .86, .74, .64, .56, .5, .45];
export class Governor {
  constructor(apply) { this.apply = apply; this.level = 0; this.done = false; this.trial = null; this.rest(1500); }
  rest(ms) { this.hold = ms; this.acc = this.cnt = 0; }
  frame(ms) {
    if (this.done || ms > 1500) return; if (this.hold > 0) { this.hold -= ms; return; }
    this.acc += ms; this.cnt++; if (this.acc < 900 || this.cnt < 3) return;
    const avg = this.acc / this.cnt; this.acc = this.cnt = 0;
    if (this.trial) { const { from, was } = this.trial; this.trial = null; if (avg > was * .93) { this.set(from); this.done = true; return; } }
    if (avg <= 20.5 || this.level >= STEPS.length - 1) return;
    this.trial = { from: this.level, was: avg }; this.set(Math.min(STEPS.length - 1, this.level + (avg > 45 ? 3 : avg > 30 ? 2 : 1)));
  }
  set(l) { this.level = l; this.apply(l); this.rest(700); }
}

// The graphics menu. Automatic starts from what suits the device and lets the governor trim it; the others are fixed.
export const LEVELS = {
  low: { fine: 0, pixels: .72e6, refl: .28, msaa: 0, envEvery: 4, shadow: 1024, shadowFar: 1024, ao: 0, plain: true, ahead: 5, crowd: 40, crowdHi: 3, crowdNear: 6 },
  medium: { fine: 1, pixels: 1.15e6, refl: .42, msaa: 2, envEvery: 2, shadow: 1536, shadowFar: 1536, ao: 1, plain: false, ahead: 6, crowd: 72, crowdHi: 6, crowdNear: 9 },
  high: { fine: 2, pixels: 2.3e6, refl: .5, msaa: 4, envEvery: 1, shadow: 2048, shadowFar: 2048, ao: 1, plain: false, ahead: 7, crowd: 150, crowdHi: 16, crowdNear: 20 },
  ultra: { fine: 3, pixels: 5.2e6, refl: .75, msaa: 4, envEvery: 1, shadow: 4096, shadowFar: 3072, ao: 1, plain: false, ahead: 9, crowd: 150, crowdHi: 26, crowdNear: 30 },
};
