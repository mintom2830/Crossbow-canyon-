// The canal: an endless centreline with varying width. Game logic lives in canal
// space (s = metres along, d = metres right of centre) and maps to world here.
import { noise1, rng, clamp, lerp, smooth } from './core.js';

export const CHUNK = 64;

export class Track {
  constructor(seed) {
    this.seed = seed;
    this.off = (seed % 1000) * 13.7;
    this.x = [0]; this.z = [0]; this.th = [0];
    this.plans = new Map();
  }
  theta(s) {
    // Bounded heading keeps the sun on the right-hand facades all game long.
    const ease = smooth(20, 200, s), o = this.off;
    return ease * (0.52 * noise1(s / 175 + o) + 0.20 * noise1(s / 74 + o + 50));
  }
  extend(s) {
    let i = this.x.length;
    while (i <= s + 2) {
      const t = this.theta(i - 0.5);
      this.x[i] = this.x[i - 1] + Math.sin(t); this.z[i] = this.z[i - 1] - Math.cos(t); this.th[i] = this.theta(i);
      i++;
    }
  }
  // World position of (s,d); also returns heading.
  at(s, d = 0, out = {}) {
    if (s < 0) { out.x = d; out.z = -s; out.th = 0; return out; }
    if (s + 2 >= this.x.length) this.extend(s + 200);
    const i = Math.floor(s), f = s - i, th = lerp(this.th[i], this.th[i + 1], f);
    out.x = lerp(this.x[i], this.x[i + 1], f) + Math.cos(th) * d;
    out.z = lerp(this.z[i], this.z[i + 1], f) + Math.sin(th) * d;
    out.th = th;
    return out;
  }
  curve(s) { return s < 1 ? 0 : (this.theta(s + 1) - this.theta(s - 1)) / 2; }
  base(s) { return 12.4 + 1.5 * noise1(s / 95 + this.off + 200); }
  // Navigable half-width, pinched where bridge abutments stand.
  half(s) {
    let w = this.base(s);
    const i = Math.floor(s / CHUNK), p = this.plan(i);
    if (p.bridge) { const k = Math.abs(s - p.sb); if (k < 8) w -= p.pinch * smooth(8, 2.6, k); }
    return w;
  }
  quay(i, side) {
    // Promenades run in groups of three blocks so cafes line whole reaches.
    const r = rng(this.seed * 31 + Math.floor((i + side * 1.5 + 1) / 3) * 7 + side * 1301);
    return r() < (side ? 0.86 : 0.78);
  }
  plan(i) {
    let p = this.plans.get(i);
    if (p) return p;
    const r = rng(this.seed * 977 + i * 131 + 5);
    p = { i, s0: i * CHUNK, bridge: null, ramp: null, pinch: 1.7, quayL: this.quay(i, 0), quayR: this.quay(i, 1) };
    p.sb = p.s0 + CHUNK * 0.5;
    if (i >= 2) {
      const beat = i % 7;
      if (beat === 4) {
        p.bridge = 'iron'; p.pinch = 1.2;
        const side = p.quayR ? -1 : p.quayL ? 1 : r.chance(.5) ? 1 : -1;
        p.ramp = { s: p.sb - 33, len: 17, d: side * 3.6, w: 2.7, h: 3.1 };
      } else if (beat === 2) p.bridge = r.chance(.5) ? 'white' : 'brick';
      else if (beat === 6) p.bridge = r.chance(.45) ? 'sighs' : 'brick';
      else if (beat === 0 && r.chance(.4)) p.bridge = 'white';
      if (p.bridge === 'sighs') p.quayL = p.quayR = false;
    }
    p.over = p.bridge ? (r.chance(.5) ? 'laundry' : 'none') : r.pick(['bunting', 'laundry', 'bunting', 'lights', 'laundry']);
    p.tower = i % 8 === 3;
    this.plans.set(i, p);
    if (this.plans.size > 80) for (const k of this.plans.keys()) { if (k < i - 30) this.plans.delete(k); else break; }
    return p;
  }
  // Nearest canal coordinates to a world point, searching around a guess.
  locate(x, z, guess) {
    let s = guess;
    for (let k = 0; k < 6; k++) {
      const p = this.at(s, 0, _p), dx = x - p.x, dz = z - p.z;
      s += dx * Math.sin(p.th) - dz * Math.cos(p.th);
    }
    const p = this.at(s, 0, _p);
    return { s, d: (x - p.x) * Math.cos(p.th) + (z - p.z) * Math.sin(p.th) };
  }
}
const _p = {};
export { clamp };
