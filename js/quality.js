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
