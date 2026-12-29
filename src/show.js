// The chopping show: what a trunk looks like inside, the dust and splinters of a hit, and the light that bursts out of a special tree.
import * as T from 'three';
import { U } from './mats.js';
import { R } from './util.js';
import { play } from './audio.js';
import { AURA, burst } from './axes.js';
const SPRINKLES = ['#35d9ff', '#7cf25a', '#ffe14a', '#ff62b0', '#ffffff', '#ff9a3a'];
/** by mutation id. shout: the title, a/b: its two colours, light: the glow, w0/w1: the rings in the wood, freq: how fine they are, glow: how much the wood shines */
export const SPECIAL = {
  dewy: { shout: 'DEWY!', a: '#d9f6ff', b: '#3fa8ff', light: '#7cc8ff', w0: '#e8f8ff', w1: '#6fbdf0', freq: 62, glow: 0.1 },
  gold: { shout: 'GOLDEN!', a: '#fff09a', b: '#ff8a0f', light: '#ffbe3a', w0: '#fff0a0', w1: '#ff9a12', freq: 58, glow: 0.3 },
  frost: { shout: 'FROZEN!', a: '#ffffff', b: '#5fd0ff', light: '#a9ecff', w0: '#f6feff', w1: '#7fd6f7', freq: 66, glow: 0.18 },
  honey: { shout: 'HONEY!', a: '#ffe58a', b: '#f07a0a', light: '#ffa02a', w0: '#ffd76a', w1: '#d96a08', freq: 48, glow: 0.2 },
  volt: { shout: 'CHARGED!', a: '#fffde0', b: '#ffd400', light: '#fff04a', w0: '#fffbd0', w1: '#3f8fff', freq: 60, glow: 0.4 },
  candy: { shout: 'CANDY!', a: '#ffc4e4', b: '#ff4a9c', light: '#ff8fd2', w0: '#fff6fb', w1: '#ff3f88', freq: 56, glow: 0.12, bits: SPRINKLES, hearts: 1 },
  ember: { shout: 'MOLTEN!', a: '#ffd27a', b: '#ff3a14', light: '#ff6a24', w0: '#ffb03a', w1: '#c81e08', freq: 52, glow: 0.7 },
  prism: { shout: 'PRISM!', a: '#ffffff', b: '#a86bff', light: '#c99bff', w0: '#f0e4ff', w1: '#8f6bff', freq: 60, glow: 0.35 },
  rainbow: { shout: 'RAINBOW!', a: '#fff27a', b: '#ff4fd0', light: '#ffb0f0', w0: '#ffffff', w1: '#ff6bd0', freq: 50, glow: 0.3, rain: 1, bits: SPRINKLES },
  star: { shout: 'STARLIT!', a: '#ffffff', b: '#7a62ff', light: '#9f8cff', w0: '#fff6b0', w1: '#3a2aa8', freq: 58, glow: 0.5 },
  choco: { shout: 'CHOCOLATE!', a: '#ffd9a8', b: '#a85a24', light: '#ffb070', w0: '#fff0dc', w1: '#6b3517', freq: 50, glow: 0.03, dim: 0.5, bits: ['#7a4220', '#fff0dc', '#4a2410', '#e0262c'] },
};
const PALE = ['#ffeec2', '#f6d79c', '#fff8e2', '#e9bd78'], c1 = new T.Color(), c2 = new T.Color();
export function makeShow(fx, game) {
  const lamp = { t: 9, l: 1, p: new T.Vector3(), r: 5, k: 0, c: new T.Color() }; let left = []; const q = new T.Vector3();
  const light = (p, c, reach, life, k) => { if (lamp.t < lamp.l && lamp.k * (1 - lamp.t / lamp.l) > k) return; lamp.t = 0; lamp.l = life; lamp.p.copy(p); lamp.r = reach; lamp.k = k; lamp.c.set(c); };
  const puff = (p, o) => fx.puff({ x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, m: 0, w: 0, drag: 0, gr: 0, a: 1, k: 1, l: 1, s: 1, ...o, ...((c) => ({ r: c.r * (o.br ?? 1), g: c.g * (o.br ?? 1), b: c.b * (o.br ?? 1) }))(c1.set(o.c || '#ffffff')) });
  const Z = () => (game.first ? 0.58 : 1); // bits are smaller when they fly past your own eyes
  return {
    /** p: where the blade landed, n: outward from the trunk, k: 0..1 how far through */
    hit(p, n, k, crit, mine, wood, sp) {
      const side = { x: n.x * 0.55 - n.z * 0.5, z: n.z * 0.55 + n.x * 0.5 }, cols = sp ? [sp.w0, sp.w1, sp.light, ...(sp.bits || [])] : wood || PALE;
      fx.chip(p, mine ? (crit ? 15 : 9) : 4, cols, { dir: side, size: 0.82 * Z(), sp: 2.9, up: 2.9, long: 1, life: 1.1 }); if (mine) fx.chip(p, sp?.bits ? 9 : 4, cols, { dir: n, size: (sp?.bits ? 0.8 : 0.6) * Z(), sp: 2.4, up: 3.6, long: sp?.bits ? 2 : 0 });
      const dn = mine ? (crit ? 6 : 4) : 2; q.set(p.x + n.x * 0.12 + side.x * 0.25, p.y - 0.12, p.z + n.z * 0.12 + side.z * 0.25); fx.dust(q, dn, sp ? sp.light : '#ffedbe', { size: 0.3, sp: 1.2, r: 0.16, life: 0.95, up: 0.3, a: game.first ? 0.27 : 0.42, k: 6 });
      if (mine) { q.set(p.x + n.x * 0.2, p.y, p.z + n.z * 0.2); puff(q, { c: sp ? sp.light : '#fff2c8', br: crit ? 1.5 : 0.8, s: crit ? 0.75 : 0.42, l: 0.13, gr: 0.7 }); if (crit) { puff(q, { c: '#fff6d8', k: 2, s: 0.95, l: 0.24, gr: 0.3, w: 2, br: 1.6 }); light(q, '#ffe2a0', 4, 0.3, 1.6); } }
      if (mine) { const id = game.X.axe().id; if (AURA[id].burst) this.leaves(p, n, crit, AURA[id].bc); else burst(fx, id, q, n, crit ? 9 : 5, game.first); game.flare(); }
      if (sp && mine) { light(q, sp.light, 5.5, 0.9, 1.1 * (sp.dim || 1)); fx.spark(q, 7, ['#ffffff', sp.light], { sp: 2, size: 0.16, r: 0.3, grav: 0.4, life: 1.2, up: 0.8 }); if (sp.hearts) this.hearts(q, 3); }
    },
    /** the wood axes: leaves and golden sparkles; n is outward from the trunk, if there is one */
    leaves(p, n, lots, c = AURA.clover.bc) {
      const x = n?.x || 0, z = n?.z || 0, k = lots ? 18 : 12; q.set(p.x + x * 0.15, p.y, p.z + z * 0.15);
      for (let i = 0; i < k; i++) { const a = R() * 6.283, s = R.r(0.6, 2.6); puff(q, { k: 7, c: R.pick(c), vx: Math.cos(a) * s + x * 1.5, vy: R.r(0.8, 3.6), vz: Math.sin(a) * s + z * 1.5, m: R.r(2.2, 3.6), drag: 1.5, w: R.s(6), s: R.r(0.11, 0.2) * Z(), l: R.r(0.8, 1.7), gr: -0.12, br: 1.15 }); }
      fx.spark(q, lots ? 16 : 10, ['#ffe27a', '#ffc21e', '#fff6c8'], { sp: 3, size: 0.19 * (Z() + 0.1), r: 0.2, grav: 2, life: 1.2, up: 1.4 }); if (n) puff(q, { c: '#ffdf70', s: 0.34, l: 0.16, gr: 0.8, br: 0.6 });
    },
    hearts(p, n) { for (let i = 0; i < n; i++) puff(p, { x: p.x + R.s(0.5), y: p.y + R.s(0.25), z: p.z + R.s(0.5), vx: R.s(0.9), vy: R.r(0.7, 1.5), vz: R.s(0.9), k: 5, c: R.pick(['#ff7ec2', '#ffa9d8', '#ff5aa8']), s: R.r(0.1, 0.19) * Z(), l: R.r(0.9, 1.7), gr: 0.25, drag: 1.1, w: R.s(0.5) }); },
    /** the tree turns out to be special: white-hot cut, a ring of light, rays, sparkles, and the woods take on its colour */
    reveal(sp, p, n) {
      q.set(p.x + n.x * 0.25, p.y, p.z + n.z * 0.25); const L = sp.light, F = game.first ? 0.55 : 1; light(q, L, 9, 2.4, 2.2 * (F + 0.15) * (sp.dim || 1)); fx.wash(L, 0.42 * (sp.dim || 1), 2.3); play('reveal');
      puff(q, { c: '#ffffff', s: 0.42 * F, l: 0.3, gr: 0.8, br: 1.5 }); puff(q, { c: L, s: 1.25 * F, l: 1.3, gr: 0.3, br: 0.42 * F }); puff(q, { c: L, k: 4, s: 2.1 * (F + 0.1), l: 1.7, gr: 0.25, w: 0.35, br: 0.62 * F }); puff(q, { c: '#ffffff', k: 4, s: 1.1 * F, l: 0.7, gr: 0.5, w: -0.6, br: 0.5 * F });
      const w = game.first ? 1 : 1.9, o = q.clone(); puff(o, { c: '#ffffff', k: 3, s: 0.14 * w, l: 0.6, gr: 7.5, br: 1.3, ease: 1 }); left.push([0.14, () => puff(o, { c: L, k: 3, s: 0.14 * w, l: 0.8, gr: 6.5, br: 1.5, ease: 1 })]);
      fx.spark(q, 20, ['#ffffff', L, sp.a], { sp: 4.2, size: 0.2 * (Z() + 0.15), life: 1.7, grav: 1.4, up: 1.6, r: 0.25 }); fx.spark(q, 10, '#ffffff', { sp: 0.8, size: 0.26 * (Z() + 0.15), r: 0.8, life: 1.9, grav: -0.1, up: 0.3 });
      fx.chip(q, sp.bits ? 26 : 16, sp.bits || [sp.w0, sp.w1, L], { dir: n, size: (sp.bits ? 0.85 : 0.75) * Z(), sp: 2.8, up: 4.6, long: sp.bits ? 2 : 1, life: 2 }); if (sp.hearts) { this.hearts(q, 8); left.push([0.35, () => this.hearts(q, 5)]); }
      for (let i = 1; i < 5; i++) left.push([i * 0.32, () => { fx.spark(q, 4, ['#ffffff', L], { sp: 0.9, size: 0.22 * (Z() + 0.15), r: 0.7, life: 1.2, grav: -0.2, up: 0.6 }); }]);
    },
    timber(p, n, wood, sp) {
      fx.dust(p, 9, sp ? sp.light : '#ffedbe', { size: 0.55, sp: 2.5, r: 0.35, life: 1.4, up: 0.4, a: game.first ? 0.25 : 0.36, k: 6 }); fx.dust(p, 5, '#fff6dc', { size: 0.4, sp: 3.4, r: 0.35, life: 0.9, up: 0.8, a: 0.36, k: 6 }); fx.chip(p, 18, sp ? [sp.w0, sp.w1] : wood || PALE, { dir: n, size: 0.95 * Z(), sp: 3.2, up: 4.2, long: 1, life: 1.7 });
      if (sp) { light(p, sp.light, 8, 1.4, (game.first ? 1.2 : 1.9) * (sp.dim || 1)); puff(p, { c: sp.light, s: 1.1, l: 0.8, gr: 0.6, br: 0.5 }); }
    },
    update(dt) {
      if (left.length) left = left.filter((e) => ((e[0] -= dt) > 0 ? true : (e[1](), false))); const g = U.uGlowP.value; lamp.t += dt; const f = lamp.t / lamp.l;
      if (f < 1) { const k = lamp.k * Math.min(1, lamp.t * 18 + 0.3) * (1 - f) ** 1.5 * (0.93 + 0.07 * Math.sin(lamp.t * 31)); g.set(lamp.p.x, lamp.p.y, lamp.p.z, lamp.r); U.uGlowC.value.copy(c2.copy(lamp.c).multiplyScalar(k)); } else g.w = 0;
    },
  };
}
