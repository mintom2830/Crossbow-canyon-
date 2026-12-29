// Villagers (you and your rivals), their tools, and how they move.
import * as T from 'three';
import { Mesher, rig, ball, cyl, cone, box, cap, torus, lathe, tube, extrude, flat, lump, ico, col, mixc } from './geo.js';
import { solid } from './mats.js';
import { starShape } from './flora.js';
import { clamp, damp, lerp, smooth, TAU } from './util.js';
const BONES = [['root', -1, 0, 0, 0], ['hips', 0, 0, 0.6, 0], ['torso', 1, 0, 0.7, 0], ['head', 2, 0, 1.13, 0], ['armR', 2, -0.27, 1.03, 0], ['foreR', 4, -0.33, 0.8, 0], ['armL', 2, 0.27, 1.03, 0], ['foreL', 6, 0.33, 0.8, 0], ['legR', 1, -0.13, 0.58, 0], ['shinR', 8, -0.13, 0.33, 0], ['legL', 1, 0.13, 0.58, 0], ['shinL', 10, 0.13, 0.33, 0]];
export const SKINS = ['#ffd3b0', '#f2b98c', '#d99868', '#b0734a', '#85502f', '#5c3521'];
export const HATS = ['beanie', 'cap', 'straw', 'leaf', 'mush', 'horns', 'none'];
export const HAIR = ['#3a2418', '#8a4f25', '#e0a93f', '#d9552b', '#2a2a36', '#f2e7d8'];
export const CLOTH = ['#e0483a', '#2f8fd8', '#f2b21e', '#4fae4a', '#9a5fd6', '#f0763a', '#ee6aa0', '#30b3a6'];
export function villager(o = {}) {
  const { skin = SKINS[1], shirt = CLOTH[0], pants = '#3f5f8f', hat = 'beanie', hair = HAIR[1], hatc = CLOTH[2] } = o, M = new Mesher(), dk = (c, k) => { const q = col(c).map((v) => v * k); return () => q; };
  const sh = col(shirt), shd = sh.map((v) => v * 0.55), plaid = (x, y, z) => { const a = Math.sin(x * 34) > 0.45, b = Math.sin(y * 34) > 0.45; return a && b ? shd : a || b ? mixc(sh, shd, 0.5) : sh; };
  M.add(lathe([[0, 0.56], [0.2, 0.57], [0.245, 0.68], [0.25, 0.8], [0.235, 0.95], [0.19, 1.07], [0.1, 1.13], [0, 1.14]], 24), plaid, { s: [1, 1, 0.8], b: 2 });
  M.add(lathe([[0, 0.54], [0.2, 0.545], [0.25, 0.62], [0.262, 0.74], [0.255, 0.78], [0.2, 0.785]], 22), pants, { s: [1, 1, 0.83], b: 1 }); M.add(box(0.27, 0.23, 0.05, 0.03), pants, { p: [0, 0.88, 0.175], r: [-0.08, 0, 0], b: 2 });
  M.pair(tube([[0.11, 0.98, 0.18], [0.14, 1.09, 0.1], [0.14, 1.09, -0.08], [0.1, 0.8, -0.19]], 0.022, 10, 5), dk(pants, 0.8), { b: 2 }); M.pair(ball(8), '#ffd45a', { p: [0.105, 0.965, 0.205], s: 0.024, gloss: 1, b: 2 }); M.add(box(0.12, 0.09, 0.02, 0.01), dk(pants, 0.82), { p: [0, 0.87, 0.205], r: [-0.08, 0, 0], b: 2 });
  for (const [s, a, f] of [[-1, 4, 5], [1, 6, 7]]) {
    M.add(ball(12), plaid, { p: [0.262 * s, 1.0, 0], s: 0.098, b: a }); M.add(cap(0.08, 0.15), plaid, { p: [0.297 * s, 0.91, 0], r: [0, 0, 0.24 * s], b: a }); M.add(cap(0.075, 0.1), plaid, { p: [0.338 * s, 0.74, 0], b: f }); M.add(torus(0.074, 0.026, 6, 14), dk(shirt, 0.6), { p: [0.342 * s, 0.665, 0], r: [Math.PI / 2, 0, 0], b: f }); M.add(ball(12), skin, { p: [0.345 * s, 0.6, 0], s: [0.085, 0.092, 0.088], b: f }); M.add(ball(8), skin, { p: [0.29 * s, 0.61, 0.05], s: [0.035, 0.05, 0.035], b: f });
  }
  for (const [s, a, f] of [[-1, 8, 9], [1, 10, 11]]) { M.add(cap(0.105, 0.16), pants, { p: [0.13 * s, 0.47, 0], b: a }); M.add(cap(0.095, 0.12), pants, { p: [0.13 * s, 0.27, 0], b: f }); M.add(torus(0.095, 0.03, 6, 14), dk(pants, 1.35), { p: [0.13 * s, 0.2, 0], r: [Math.PI / 2, 0, 0], b: f }); M.add(ball(14), ['#4d2d1a', '#94582f'], { p: [0.13 * s, 0.105, 0.045], s: [0.118, 0.1, 0.175], b: f, gloss: 0.3 }); M.add(box(0.225, 0.045, 0.34, 0.02), '#2c1a10', { p: [0.13 * s, 0.022, 0.045], b: f }); }
  // head
  const h = 3, Y = 1.42; M.add(cyl(0.085, 0.095, 0.12, 10), skin, { p: [0, 1.13, 0], b: 2 }); M.add(ball(26), skin, { p: [0, Y, 0], s: [0.33, 0.315, 0.305], b: h }); M.add(ball(16), skin, { p: [0, Y - 0.12, 0.045], s: [0.265, 0.19, 0.25], b: h });
  M.pair(ball(12), skin, { p: [0.325, Y - 0.03, -0.01], s: [0.05, 0.075, 0.055], b: h }); M.add(ball(10), dk(skin, 0.93), { p: [0, Y - 0.045, 0.31], s: [0.04, 0.034, 0.04], b: h });
  M.pair(ball(14), '#1a1210', { p: [0.118, Y + 0.02, 0.272], s: [0.042, 0.062, 0.028], gloss: 1, flat: 1, b: h }); M.pair(ball(8), '#ffffff', { p: [0.129, Y + 0.043, 0.297], s: [0.014, 0.017, 0.008], glow: 0.7, b: h });
  M.pair(ball(10), '#ff7f70', { p: [0.195, Y - 0.075, 0.222], s: [0.05, 0.03, 0.03], r: [0, 0.6, 0], b: h }); M.add(torus(0.082, 0.016, 6, 18, 2.5), '#5e211c', { p: [0, Y - 0.062, 0.287], r: [0.3, 0, Math.PI + 0.32], b: h }); M.pair(cap(0.016, 0.062, 6), hair, { p: [0.12, Y + 0.122, 0.276], r: [0, 0.3, 1.74], b: h });
  if (hat !== 'none' || true) { M.add(ball(22), hair, { p: [0, Y + 0.045, -0.055], s: [0.348, 0.312, 0.302], b: h }); for (let i = 0; i < 5; i++) M.add(ball(10), hair, { p: [-0.2 + i * 0.1, Y + 0.2 - Math.abs(i - 2) * 0.022, 0.21 - Math.abs(i - 2) * 0.03], s: [0.085, 0.065, 0.07], r: [0, 0, (i - 2) * 0.25], b: h }); }
  const hy = Y + 0.15; if (hat === 'beanie') { M.add(lathe([[0.345, 0], [0.345, 0.08], [0.31, 0.18], [0.22, 0.27], [0.1, 0.32], [0, 0.325]], 26), (x, y, z) => mixc(col(hatc), col(hatc).map((v) => v * 0.72), Math.sin(Math.atan2(z, x) * 22) > 0 ? 1 : 0), { p: [0, hy + 0.02, -0.03], r: [-0.14, 0, 0], b: h }); M.add(torus(0.335, 0.052, 8, 28), dk(hatc, 0.68), { p: [0, hy + 0.035, -0.03], r: [Math.PI / 2 - 0.14, 0, 0], b: h }); M.add(lump(ico(2), 0.16, 5), '#fff7ea', { p: [0, hy + 0.36, -0.08], s: 0.09, b: h }); }
  if (hat === 'cap') { M.add(new T.SphereGeometry(0.35, 24, 12, 0, TAU, 0, Math.PI / 2), (x, y, z) => (z > 0.1 ? col('#fff6e4') : col(hatc)), { p: [0, hy - 0.03, -0.03], s: [1, 0.86, 1], b: h }); M.add(cyl(0.24, 0.25, 0.028, 22), dk(hatc, 0.85), { p: [0, hy + 0.005, 0.24], s: [1.05, 1, 1], r: [0.14, 0, 0], b: h }); M.add(ball(8), hatc, { p: [0, hy + 0.27, -0.03], s: 0.035, b: h }); }
  if (hat === 'straw') { const w = (x, y, z) => mixc(col('#e0ad4c'), col('#fbdf92'), 0.5 + 0.5 * Math.sin(Math.hypot(x, z) * 80)); M.add(lathe([[0.58, -0.02], [0.44, 0.03], [0.33, 0.03], [0.31, 0.17], [0.2, 0.24], [0, 0.25]], 28), w, { p: [0, hy, -0.03], r: [-0.1, 0, 0], b: h }); M.add(torus(0.325, 0.034, 6, 26), hatc, { p: [0, hy + 0.055, -0.035], r: [Math.PI / 2 - 0.1, 0, 0], b: h }); }
  if (hat === 'leaf') for (let i = 0; i < 6; i++) { const a = i * 1.047; M.add(ball(10), ['#3f9b3a', '#a4e05a'], { p: [Math.cos(a) * 0.17, hy + 0.13, Math.sin(a) * 0.17 - 0.03], r: [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6], s: [0.2, 0.045, 0.2], b: h }); } if (hat === 'leaf') M.add(tube([[0, hy + 0.16, -0.03], [0.03, hy + 0.3, -0.03], [0.12, hy + 0.4, 0]], 0.025), '#6b8f35', { b: h });
  if (hat === 'mush') { M.add(lathe([[0, 0.32], [0.2, 0.29], [0.38, 0.17], [0.46, 0], [0.42, -0.06], [0.3, -0.02]], 26), ['#b8232a', '#ff5a48'], { p: [0, hy + 0.03, -0.03], b: h, gloss: 0.5 }); for (let i = 0; i < 8; i++) { const a = i * 2.4, u = 0.12 + (i % 4) * 0.09; M.add(ball(8), '#fff7ea', { p: [Math.cos(a) * u, hy + 0.345 - u * u * 1.35, Math.sin(a) * u - 0.03], s: [0.055, 0.025, 0.055], b: h }); } }
  if (hat === 'horns') { M.add(new T.SphereGeometry(0.352, 24, 10, 0, TAU, 0, Math.PI / 2), ['#8f98a8', '#dfe6ee'], { p: [0, hy - 0.04, -0.03], s: [1, 0.85, 1], gloss: 0.9, b: h }); M.add(torus(0.345, 0.035, 6, 26), '#c08a3a', { p: [0, hy - 0.02, -0.03], r: [Math.PI / 2, 0, 0], gloss: 0.8, b: h }); M.pair(tube([[0.3, hy + 0.06, -0.03], [0.46, hy + 0.1, -0.03], [0.52, hy + 0.27, 0]], (t) => 0.07 - t * 0.062), ['#fff2d4', '#d9b98a'], { b: h }); }
  const r = rig(M, BONES, solid, 1.9), grip = new T.Object3D(); grip.position.set(-0.012, -0.2, 0); r.bones.foreR.add(grip); return { ...r, grip };
}

const handle = (M, l, c = '#a8713f', r = 0.03) => { M.add(new T.CylinderGeometry(r * 0.9, r * 1.15, l, 9, 5).rotateX(Math.PI / 2).translate(0, 0, l / 2 - 0.16), c); M.add(ball(8), c, { p: [0, 0, -0.17], s: [r * 1.5, r * 1.5, r * 1.2] }); };
const blade = (w, h, t) => { const g = extrude([[-0.055, 0.075], [0.06, 0.075], [0.09, -h * 0.55], [w * 0.62, -h], [0, -h * 1.09], [-w * 0.62, -h], [-0.09, -h * 0.55]], t, 0.012); return g.rotateY(Math.PI / 2); };
const toolCache = new Map();
export function axeGeo(id) {
  let g = toolCache.get('a' + id); if (g) return g; const M = new Mesher(), z = 0.62;
  const head = (c, e, o = {}, w = 0.3, h = 0.22, t = 0.05) => { M.add(blade(w, h, t), (x, y) => (y < -h * 0.8 ? col(e) : col(c)), { p: [0, 0, z], gloss: 0.9, ...o }); M.add(box(0.085, 0.13, 0.13, 0.02), c, { p: [0, 0.03, z], gloss: 0.7, ...o }); };
  ({
    twig() { handle(M, 0.85, '#7d5733', 0.028); M.add(lump(ico(1), 0.12, 3), ['#6f7a72', '#a9b3a4'], { p: [0, -0.07, z], s: [0.055, 0.15, 0.1] }); for (let i = -1; i < 2; i++) M.add(torus(0.045, 0.014, 5, 10), '#d8c49a', { p: [0, 0, z + i * 0.035] }); },
    stone() { handle(M, 0.9); head('#8b958f', '#c5ccc2', {}, 0.27, 0.2, 0.07); M.add(torus(0.05, 0.016, 5, 10), '#d8c49a', { p: [0, 0.02, z - 0.08] }); },
    copper() { handle(M, 0.92); head('#d8743a', '#ffc08a'); }, iron() { handle(M, 0.95, '#8a5a34'); head('#7f8b9c', '#e6eef7', {}, 0.34, 0.24); },
    steel() { handle(M, 0.98, '#b3322a'); head('#5f7fa3', '#ffffff', {}, 0.4, 0.27); M.add(torus(0.036, 0.012, 5, 12), '#ffd45a', { p: [0, 0, 0.1] }); }, honey() { handle(M, 0.98, '#8a5a24'); head('#ffb01e', '#fff0a0', { glow: 0.15 }, 0.4, 0.28, 0.07); for (const [a, b] of [[-0.03, 0], [-0.1, 0.05], [-0.1, -0.05]]) M.add(cyl(0.026, 0.026, 0.12, 6).clone().rotateZ(Math.PI / 2), '#d97a10', { p: [0, a, z + b] }); },
    frost() { handle(M, 1, '#4f7fa8'); head('#7fd0ff', '#f4fdff', { glow: 0.25 }, 0.44, 0.3, 0.06); for (let i = 0; i < 4; i++) M.add(cone(0.028, 0.16, 5), '#e8faff', { p: [0, 0.11, z - 0.06 + i * 0.04], r: [(i - 1.5) * -0.3, 0, 0], gloss: 1 }); }, candy() { const st = (x, y, q) => (Math.sin(q * 46 + Math.atan2(y, x)) > 0 ? col('#ff4f86') : col('#ffffff')); M.add(new T.CylinderGeometry(0.033, 0.033, 1.02, 10, 30).rotateX(Math.PI / 2).translate(0, 0, 0.35), st, { gloss: 1 }); head('#ff7ab8', '#fff3fa', { glow: 0.1 }, 0.46, 0.31, 0.08); M.add(ball(10), '#ffd23f', { p: [0, 0.12, z], s: 0.06, gloss: 1 }); },
    ember() { handle(M, 1.02, '#2b1c1e', 0.034); head('#4a2a2a', '#ffb02e', {}, 0.5, 0.34, 0.07); M.add(blade(0.52, 0.355, 0.02), '#ff6a14', { p: [0, 0, z], glow: 1.6 }); M.pair(cone(0.03, 0.17, 5), '#ff8a2a', { p: [0.05, 0.13, z], r: [0, 0, -0.4], glow: 1 }); }, crystal() { handle(M, 1.04, '#5a58b0', 0.034); for (const [a, s] of [[0, 1], [0.6, 0.75], [-0.6, 0.75]]) M.add(flat(new T.ConeGeometry(0.1, 0.46, 5).rotateX(Math.PI)), (x, y, q, nx, ny, nz) => mixc(col('#5fd8ff'), col('#d9a0ff'), clamp(0.5 + nx * 0.6)), { p: [0, -0.2 * s, z + a * 0.2], r: [-a, 0, 0], s: [0.6, s, 1], gloss: 1, glow: 0.45 }); },
    star() { handle(M, 1.06, '#3a2fa0', 0.034); head('#ffd84a', '#fffbe0', { glow: 0.6 }, 0.52, 0.36, 0.07); M.add(starShape(0.13, 0.12), '#fff3a8', { p: [0, 0.05, z], r: [0, Math.PI / 2, 0], glow: 1.8 }); }, root() { M.add(tube([[0, 0, -0.18], [0.03, 0.02, 0.1], [-0.02, -0.01, 0.35], [0.02, 0.01, 0.6], [0, 0.03, 0.84]], 0.042, 20, 8), '#5a3a26'); head('#37b56a', '#d8ffd0', { glow: 0.55 }, 0.58, 0.4, 0.08); for (let i = 0; i < 5; i++) M.add(ball(8), ['#2f8a34', '#a4f05a'], { p: [Math.sin(i * 2.4) * 0.06, 0.08 + (i % 2) * 0.05, z - 0.14 + i * 0.07], s: [0.07, 0.02, 0.045], r: [i, i, 0], glow: 0.3 }); M.add(torus(0.1, 0.018, 6, 20), '#ffe58a', { p: [0, 0, z], r: [0, Math.PI / 2, 0], glow: 1.8 }); },
  })[id](); g = M.geo(); toolCache.set('a' + id, g); return g;
}
export function batGeo(id) {
  let g = toolCache.get('b' + id); if (g) return g; const M = new Mesher();
  ({
    stick() { M.add(tube([[0, 0, -0.14], [0.02, 0.01, 0.15], [-0.02, 0.02, 0.4], [0.01, 0, 0.68]], (t) => 0.03 + t * 0.045, 14, 8), '#8a5f38'); M.add(lump(ico(2), 0.14, 3), '#7a5230', { p: [0, 0, 0.7], s: 0.1 }); M.add(ball(8), '#6b4327', { p: [0.06, 0.03, 0.5], s: 0.04 }); },
    pan() { handle(M, 0.5, '#5a3a26', 0.032); M.add(lathe([[0, 0], [0.24, 0], [0.27, 0.07], [0.25, 0.07], [0.22, 0.02], [0, 0.02]], 26), ['#2b2f36', '#5f6672'], { p: [0, 0, 0.58], r: [0, 0, 0], gloss: 0.8 }); },
    bat() { M.add(lathe([[0, -0.16], [0.05, -0.15], [0.03, -0.1], [0.03, 0.15], [0.06, 0.4], [0.09, 0.65], [0.085, 0.8], [0, 0.85]], 18).rotateX(Math.PI / 2), (x, y, z) => (z < 0.12 ? col('#d8392b') : col('#e8b56e')), { gloss: 0.5 }); },
    fish() { M.add(ball(20), (x, y, z) => mixc(col('#dff6ff'), col('#4fa8e0'), clamp(0.5 + y * 6)), { p: [0, 0, 0.42], s: [0.09, 0.17, 0.38], gloss: 1 }); M.add(cone(0.16, 0.2, 4), '#4fa8e0', { p: [0, 0, 0], r: [Math.PI / 2, 0, 0], s: [0.3, 1, 1] }); M.pair(ball(8), '#16222c', { p: [0.078, 0.05, 0.66], s: 0.024, gloss: 1 }); M.add(cone(0.1, 0.14, 4), '#8fd4f7', { p: [0, 0.18, 0.4], s: [0.2, 1, 1.3] }); for (let i = 0; i < 3; i++) M.add(cone(0.03, 0.12, 4), '#f2fcff', { p: [0, -0.2, 0.3 + i * 0.12], r: [Math.PI, 0, 0], gloss: 1 }); },
    pop() { M.add(new T.CylinderGeometry(0.026, 0.026, 0.8, 8).rotateX(Math.PI / 2).translate(0, 0, 0.24), '#ffffff'); M.add(new T.SphereGeometry(1, 40, 22), (x, y, z) => { const a = Math.atan2(y, z - 0.75), q = Math.hypot(y, z - 0.75); return Math.sin(a * 2 + q * 30) > 0 ? col('#ff4f93') : col('#fff2c9'); }, { p: [0, 0, 0.75], s: [0.1, 0.26, 0.26], gloss: 1 }); },
    comet() { handle(M, 0.9, '#3a2fa0', 0.036); M.add(lump(ico(3), 0.16, 3), (x, y, z) => mixc(col('#3a2a7a'), col('#8f7bff'), clamp(y * 3 + 0.5)), { p: [0, 0, 0.75], s: 0.21 }); M.add(torus(0.23, 0.02, 6, 26), '#ffe58a', { p: [0, 0, 0.75], r: [0.4, 0.5, 0], glow: 2 }); M.add(starShape(0.1, 0.05), '#fff3a8', { p: [0, 0.2, 0.75], r: [-1.57, 0, 0], glow: 2 }); },
  })[id](); g = M.geo(); toolCache.set('b' + id, g); return g;
}

/** drives the bones. st: speed(0..1.6) carry swing bonk stun ride air train tug */
export class Anim {
  constructor(v) { this.v = v; this.p = 0; this.t = Math.random() * 9; this.c = 0; this.rest = {}; for (const k in v.bones) this.rest[k] = v.bones[k].position.clone(); this.blink = 3; }
  update(dt, st) {
    const B = this.v.bones, K = 16, D = (b, x = 0, y = 0, z = 0, k = K) => { const r = B[b].rotation; r.x = damp(r.x, x, k, dt); r.y = damp(r.y, y, k, dt); r.z = damp(r.z, z, k, dt); };
    this.t += dt; const run = clamp(st.speed), t = this.t; this.p += dt * (5 + 7.2 * st.speed) * (run > 0.05 ? 1 : 0); const p = this.p, s = Math.sin(p), c = Math.cos(p), R = this.rest;
    let hy = R.hips.y + (run > 0.05 ? Math.abs(c) * 0.075 * run - 0.02 : Math.sin(t * 2.1) * 0.008), tx = 0.16 * run, ty = -s * 0.2 * run, hz = 0; let aR = [s * 1.0 * run, 0, -0.12], fR = [-0.35 - 0.9 * run, 0, 0], aL = [-s * 1.0 * run, 0, 0.12], fL = [-0.35 - 0.9 * run, 0, 0], g = [0, 0, 0]; let k = 18;
    if (st.ride) { D('legR', -1.25, 0, -0.5); D('shinR', 1.1); D('legL', -1.25, 0, 0.5); D('shinL', 1.1); hy = R.hips.y; tx = 0.1 + 0.1 * run; ty = 0; aR = [-0.9, 0, -0.1]; aL = [-0.9, 0, 0.1]; fR = fL = [-0.5, 0, 0]; }
    else if (st.air) { D('legR', -0.7); D('shinR', 1.0); D('legL', 0.25); D('shinL', 0.7); aR = [-0.6, 0, -1.1]; aL = [-0.6, 0, 1.1]; }
    else { D('legR', -s * 0.95 * run, 0, 0, 30); D('shinR', Math.max(0.05, 0.75 + c * -0.85) * run, 0, 0, 30); D('legL', s * 0.95 * run, 0, 0, 30); D('shinL', Math.max(0.05, 0.75 + c * 0.85) * run, 0, 0, 30); }
    this.c = damp(this.c, st.carry ? 1 : 0, 10, dt); if (this.c > 0.02) { const m = (a, b) => a.map((v, i) => lerp(v, b[i], this.c)); aR = m(aR, [-2.75, 0, -0.34 + s * 0.04 * run]); aL = m(aL, [-2.75, 0, 0.34 - s * 0.04 * run]); fR = m(fR, [-0.3, 0, 0.25]); fL = m(fL, [-0.3, 0, -0.25]); ty *= 0.4; }
    if (st.swing >= 0) { // sideways axe swing: 0..1, hit lands at 0.5
      const w = st.swing, a = w < 0.32 ? lerp(0.2, -1.15, smooth(0, 0.32, w)) : w < 0.5 ? lerp(-1.15, 0.85, ((w - 0.32) / 0.18) ** 1.6) : lerp(0.85, 0.2, smooth(0.62, 1, w)); ty = a; tx = 0.18; aR = [-1.3, 0, -0.12]; aL = [-1.25, -0.5, 0.35]; fR = [-0.25, 0, 0]; fL = [-0.5, 0, 0]; g = [0, -1.45, 0]; k = 60; hz = a * 0.05;
    }
    if (st.bonk >= 0) { const w = st.bonk, a = w < 0.35 ? lerp(-1.2, -3.35, smooth(0, 0.35, w)) : w < 0.55 ? lerp(-3.35, -0.55, ((w - 0.35) / 0.2) ** 1.5) : lerp(-0.55, -0.9, w); aR = [a, 0, -0.1]; fR = [w < 0.35 ? -0.9 : -0.1, 0, 0]; aL = [-0.4, 0, 0.6]; g = [0.95, 0, 0]; tx = w < 0.35 ? -0.18 : 0.45; ty = w < 0.35 ? -0.3 : 0.25; k = 70; }
    if (st.lift >= 0) { const q = Math.sin(st.lift * Math.PI); aR = [-1.0 - q * 1.9, 0, -0.3]; aL = [-1.0 - q * 1.9, 0, 0.3]; fR = fL = [-1.2 * (1 - q), 0, 0]; hy -= 0.1 * (1 - q); k = 40; }
    if (st.cheer) { const q = Math.sin(t * 11); aR = [-2.7, 0, -0.5 + q * 0.2]; aL = [-2.7, 0, 0.5 - q * 0.2]; fR = fL = [-0.2, 0, 0]; hy += Math.abs(q) * 0.1; }
    if (st.stun) { const q = t * 13; aR = [-1.6 + Math.sin(q) * 0.8, 0, -1.4 + Math.cos(q * 0.8) * 0.5]; aL = [-1.4 + Math.cos(q) * 0.8, 0, 1.4 + Math.sin(q * 0.9) * 0.5]; D('legR', Math.sin(q * 0.9) * 0.8, 0, -0.3); D('legL', Math.cos(q) * 0.8, 0, 0.3); ty = 0; tx = 0; }
    D('torso', tx, ty, hz, k); D('head', -tx * 0.6 + (st.look || 0) + Math.sin(t * 1.3) * 0.02, -ty * 0.55 + (run < 0.1 && st.swing < 0 ? Math.sin(t * 0.7) * 0.12 : 0), 0, 14); D('armR', ...aR, k); D('foreR', ...fR, k); D('armL', ...aL, k); D('foreL', ...fL, k); B.hips.position.y = damp(B.hips.position.y, hy, 30, dt); const G = this.v.grip.rotation; G.x = damp(G.x, g[0], k, dt); G.y = damp(G.y, g[1], k, dt);
  }
}
