// Villagers (you and your rivals), their tools, and how they move.
import * as T from 'three';
import { Mesher, rig, ball, cyl, cone, box, cap, torus, lathe, tube, extrude, flat, lump, ico, col, mixc } from './geo.js';
import { solid } from './mats.js';
import { starShape } from './flora.js';
import { clamp, damp, lerp, smooth, TAU } from './util.js';
/** m: how strong the body is, 0 to 1. Arms and legs get longer and further apart with it */
const bones = (m) => { const s = lerp(0.27, 0.41, m), e = s + 0.06, a = lerp(1, 1.12, m), l = lerp(0.13, 0.175, m); return [['root', -1, 0, 0, 0], ['hips', 0, 0, 0.6, 0], ['torso', 1, 0, 0.7, 0], ['head', 2, 0, 1.13, 0], ['armR', 2, -s, 1.03, 0], ['foreR', 4, -e, 1.03 - 0.23 * a, 0], ['armL', 2, s, 1.03, 0], ['foreL', 6, e, 1.03 - 0.23 * a, 0], ['legR', 1, -l, 0.58, 0], ['shinR', 8, -l, 0.33, 0], ['legL', 1, l, 0.58, 0], ['shinL', 10, l, 0.33, 0]]; };
/** the sleeves go first, then the whole shirt */
export const SLEEVES = 0.36, SHIRT = 0.7, STEP = 24, bodySize = (m) => 1 + 0.35 * m;
export const SKINS = ['#ffd3b0', '#f2b98c', '#d99868', '#b0734a', '#85502f', '#5c3521'];
export const HATS = ['beanie', 'cap', 'straw', 'leaf', 'mush', 'horns', 'none'];
export const XHAT = 'santa'; // only once bought in the winter shop
export const HAIR = ['#3a2418', '#8a4f25', '#e0a93f', '#d9552b', '#2a2a36', '#f2e7d8'];
export const CLOTH = ['#e0483a', '#2f8fd8', '#f2b21e', '#4fae4a', '#9a5fd6', '#f0763a', '#ee6aa0', '#30b3a6'];
/** on the bench the arms are drawn a little longer, so the bar has further to go */
const ARMS = 1.25, PUSH = 0.05;
export function villager(o = {}) {
  const { skin = SKINS[1], shirt = CLOTH[0], pants = '#3f5f8f', hat = 'beanie', hair = HAIR[1], hatc = CLOTH[2] } = o, M = new Mesher(), dk = (c, k) => { const q = col(c).map((v) => v * k); return () => q; };
  const m = clamp(o.m || 0), L = (a, b) => lerp(a, b, m), bare = m >= SLEEVES, open = m >= SHIRT, al = L(1, 1.12), B = bones(m), sx = L(0.262, 0.42), ex = L(0.338, 0.478);
  const sh = col(shirt), shd = sh.map((v) => v * 0.55), plaid = (x, y, z) => { const a = Math.sin(x * 34) > 0.45, b = Math.sin(y * 34) > 0.45; return a && b ? shd : a || b ? mixc(sh, shd, 0.5) : sh; }, S0 = col(skin), S1 = S0.map((v) => v * 0.8), top = open ? skin : plaid, slv = bare ? skin : plaid;
  /** skin that is a little darker in the grooves under each muscle */
  const lit = (y0, h) => (x, y) => mixc(S1, S0, clamp((y - y0) / h + 0.5));
  M.add(lathe([[0, 0.56], [0.2, 0.57], [L(0.245, 0.25), 0.68], [L(0.25, 0.3), 0.8], [L(0.235, 0.36), 0.95], [L(0.19, 0.29), 1.07], [L(0.1, 0.15), 1.13], [0, 1.14]], 24), top, { s: [1, 1, L(0.8, 0.74)], b: 2 });
  if (m > 0.04) { // chest, shoulders towards the neck, and the broad back
    M.pair(ball(18), open ? lit(0.93, 0.12) : plaid, { p: [L(0.09, 0.165), L(0.965, 0.975), L(0.1, 0.205)], s: [L(0.1, 0.18), L(0.07, 0.13), L(0.07, 0.135)], r: [0, 0, 0.16], b: 2 }); M.pair(ball(14), top, { p: [L(0.08, 0.17), L(1.05, 1.11), -0.03], s: [L(0.08, 0.17), L(0.05, 0.1), L(0.08, 0.125)], r: [0, 0, -0.42], b: 2 }); M.pair(ball(16), open ? lit(0.8, 0.3) : plaid, { p: [L(0.12, 0.24), 0.9, L(-0.05, -0.075)], s: [L(0.1, 0.165), L(0.14, 0.22), L(0.1, 0.16)], r: [0, 0, -0.22], b: 2 });
    if (open) { for (let i = 0; i < 3; i++) M.pair(ball(12), lit(0.855 - i * 0.075, 0.07), { p: [0.062 - i * 0.004, 0.86 - i * 0.076, L(0.2, 0.222) - i * 0.012], s: [0.066, 0.043, 0.04], b: 2 }); }
  }
  const pt = open ? 0.665 : 0.785, pw = L(1, 1.07); M.add(lathe([[0, 0.54], [0.2, 0.545], [0.25, 0.62], [0.262, open ? 0.65 : 0.74], [0.255, pt - 0.005], [0.2, pt]], 22), pants, { s: [pw, 1, 0.83 * pw], b: 1 });
  if (open) { M.add(torus(0.262, 0.032, 8, 30), '#5a3216', { p: [0, 0.655, 0], r: [Math.PI / 2, 0, 0], s: [pw, 0.84 * pw, 1.2], b: 1 }); M.add(ball(18), ['#d98a16', '#fff0a0'], { p: [0, 0.655, 0.245 * pw - 0.015], s: [0.085, 0.062, 0.03], gloss: 1, b: 1 }); M.add(starShape(0.045, 0.022), '#fff6cf', { p: [0, 0.655, 0.245 * pw + 0.012], s: [1, 1, 0.3], gloss: 1, b: 1 }); }
  else {
    const bz = L(0.175, 0.37); M.add(box(L(0.27, 0.36), 0.23, 0.05, 0.03), pants, { p: [0, L(0.88, 0.85), bz], r: [-0.08, 0, 0], b: 2 }); M.add(box(0.12, 0.09, 0.02, 0.01), dk(pants, 0.82), { p: [0, L(0.87, 0.84), bz + 0.03], r: [-0.08, 0, 0], b: 2 });
    M.pair(tube([[L(0.11, 0.15), L(0.98, 0.95), bz + 0.005], [L(0.125, 0.19), L(1.05, 1.08), L(0.15, 0.3)], [L(0.14, 0.21), L(1.09, 1.19), L(0.06, 0.07)], [L(0.14, 0.21), L(1.09, 1.17), L(-0.08, -0.12)], [0.1, 0.8, L(-0.19, -0.26)]], 0.022, 14, 5), dk(pants, 0.8), { b: 2 }); M.pair(ball(8), '#ffd45a', { p: [L(0.105, 0.145), L(0.965, 0.94), bz + 0.03], s: 0.024, gloss: 1, b: 2 });
  }
  for (const [s, a, f] of [[-1, 4, 5], [1, 6, 7]]) { // y: how far down the arm
    const y = (d) => 1.03 - d * al, hs = L(1, 1.28); M.add(ball(16), bare ? lit(y(0.06), 0.2) : plaid, { p: [sx * s, L(1.0, 1.02), 0], s: [L(0.098, 0.165), L(0.098, 0.165), L(0.098, 0.17)], b: a });
    M.add(cap(L(0.08, 0.122), 0.15 * al), slv, { p: [(sx + 0.035) * s, y(0.12), 0], r: [0, 0, 0.24 * s], b: a }); if (m > 0.04) { M.add(ball(16), bare ? lit(y(0.13), 0.14) : plaid, { p: [(sx + 0.03) * s, y(0.12), L(0.02, 0.062)], s: [L(0.06, 0.105), L(0.08, 0.118), L(0.06, 0.098)], r: [0, 0, 0.24 * s], b: a }); M.add(ball(14), bare ? lit(y(0.12), 0.2) : plaid, { p: [(sx + 0.04) * s, y(0.11), L(-0.02, -0.055)], s: [L(0.06, 0.1), L(0.08, 0.13), L(0.06, 0.09)], r: [0, 0, 0.24 * s], b: a }); }
    M.add(cap(L(0.075, 0.095), 0.1 * al), slv, { p: [ex * s, y(0.29), 0], b: f }); if (m > 0.04) M.add(ball(14), slv, { p: [(ex + 0.005) * s, y(0.265), 0.01], s: [L(0.07, 0.126), L(0.08, 0.125), L(0.07, 0.12)], b: f });
    M.add(torus(L(0.074, 0.092), bare ? 0.032 : 0.026, 6, 16), bare ? hatc : dk(shirt, 0.6), { p: [(ex + 0.004) * s, y(0.365), 0], r: [Math.PI / 2, 0, 0], s: bare ? [1, 1, 1.5] : 1, b: f }); M.add(ball(14), skin, { p: [(ex + 0.007) * s, y(0.43), 0], s: [0.085 * hs, 0.092 * hs, 0.088 * hs], b: f }); M.add(ball(8), skin, { p: [(ex - 0.048 * hs) * s, y(0.42), 0.05 * hs], s: [0.035 * hs, 0.05 * hs, 0.035 * hs], b: f });
  }
  for (const [s, a, f] of [[-1, 8, 9], [1, 10, 11]]) { const x = L(0.13, 0.175) * s, k = L(1, 1.16), q = clamp((m - 0.3) / 0.7); M.add(cap(L(0.105, 0.145), 0.16), pants, { p: [x, 0.47, 0], b: a }); if (q > 0) M.add(ball(18), pants, { p: [x * 1.06, 0.475, 0.01 + q * 0.05], s: [0.08 + q * 0.06, 0.1 + q * 0.055, 0.07 + q * 0.055], b: a }); M.add(cap(L(0.095, 0.118), 0.12), pants, { p: [x, 0.27, 0], b: f }); if (q > 0) M.add(ball(16), pants, { p: [x, 0.3, -0.01 - q * 0.04], s: [0.065 + q * 0.045, 0.08 + q * 0.03, 0.06 + q * 0.04], b: f }); M.add(torus(L(0.095, 0.115), 0.03, 6, 14), dk(pants, 1.35), { p: [x, 0.2, 0], r: [Math.PI / 2, 0, 0], b: f }); M.add(ball(14), ['#4d2d1a', '#94582f'], { p: [x, 0.105, 0.045], s: [0.118 * k, 0.1, 0.175 * k], b: f, gloss: 0.3 }); M.add(box(0.225 * k, 0.045, 0.34 * k, 0.02), '#2c1a10', { p: [x, 0.022, 0.045], b: f }); }
  // head
  const h = 3, Y = 1.42; M.add(cyl(L(0.085, 0.13), L(0.095, 0.165), 0.12, 14), skin, { p: [0, 1.13, 0], b: 2 }); M.add(ball(26), skin, { p: [0, Y, 0], s: [0.33, 0.315, 0.305], b: h }); M.add(ball(16), skin, { p: [0, Y - 0.12, 0.045], s: [0.265, 0.19, 0.25], b: h });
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
  if (hat === 'santa') { M.add(torus(0.335, 0.062, 8, 28), '#ffffff', { p: [0, hy + 0.035, -0.03], r: [Math.PI / 2 - 0.14, 0, 0], b: h }); M.add(tube([[0, hy + 0.0, -0.03], [0, hy + 0.2, -0.06], [0.08, hy + 0.4, -0.13], [0.26, hy + 0.42, -0.16], [0.36, hy + 0.28, -0.14]], (t) => 0.34 * (1 - t * 0.84), 20, 18), ['#c01c28', '#f0403a'], { b: h }); M.add(lump(ico(2), 0.14, 5), '#ffffff', { p: [0.38, hy + 0.23, -0.13], s: 0.09, b: h }); }
  const k = bodySize(m), r = rig(M, B, solid, 2), grip = new T.Object3D(); grip.position.set(-0.012, -0.2 * al, 0); r.bones.foreR.add(grip); r.mesh.scale.setScalar(k); r.bones.head.scale.setScalar(k ** -0.6);
  // lying down: how thick the back is, and where the bar goes from the chest to straight arms
  const S = [B[6][2], B[6][3]], l1 = [0.06, -0.23 * al], l2 = [0.012, -0.2 * al], gx = S[0] + 0.05, gy = 0.95, reach = (Math.hypot(...l1) + Math.hypot(...l2)) * ARMS; return { ...r, grip, m, size: k, back: L(0.2, 0.27), S, l1, l2, gx, gy, lo: L(0.25, 0.4), hi: PUSH + Math.sqrt(reach * reach - (gx - S[0]) ** 2 - (S[1] - gy) ** 2) * 0.985 };
}

const handle = (M, l, c = '#a8713f', r = 0.03) => { M.add(new T.CylinderGeometry(r * 0.9, r * 1.15, l, 9, 5).rotateX(Math.PI / 2).translate(0, 0, l / 2 - 0.16), c); M.add(ball(8), c, { p: [0, 0, -0.17], s: [r * 1.5, r * 1.5, r * 1.2] }); };
const toolCache = new Map();
export function batGeo(id) {
  let g = toolCache.get('b' + id); if (g) return g; const M = new Mesher();
  ({
    stick() { M.add(tube([[0, 0, -0.14], [0.02, 0.01, 0.15], [-0.02, 0.02, 0.4], [0.01, 0, 0.68]], (t) => 0.03 + t * 0.045, 14, 8), '#8a5f38'); M.add(lump(ico(2), 0.14, 3), '#7a5230', { p: [0, 0, 0.7], s: 0.1 }); M.add(ball(8), '#6b4327', { p: [0.06, 0.03, 0.5], s: 0.04 }); },
    pan() { handle(M, 0.5, '#5a3a26', 0.032); M.add(lathe([[0, 0], [0.24, 0], [0.27, 0.07], [0.25, 0.07], [0.22, 0.02], [0, 0.02]], 26), ['#2b2f36', '#5f6672'], { p: [0, 0, 0.58], r: [0, 0, 0], gloss: 0.8 }); },
    bat() { M.add(lathe([[0, -0.16], [0.05, -0.15], [0.03, -0.1], [0.03, 0.15], [0.06, 0.4], [0.09, 0.65], [0.085, 0.8], [0, 0.85]], 18).rotateX(Math.PI / 2), (x, y, z) => (z < 0.12 ? col('#d8392b') : col('#e8b56e')), { gloss: 0.5 }); },
    fish() { M.add(ball(20), (x, y, z) => mixc(col('#dff6ff'), col('#4fa8e0'), clamp(0.5 + y * 6)), { p: [0, 0, 0.42], s: [0.09, 0.17, 0.38], gloss: 1 }); M.add(cone(0.16, 0.2, 4), '#4fa8e0', { p: [0, 0, 0], r: [Math.PI / 2, 0, 0], s: [0.3, 1, 1] }); M.pair(ball(8), '#16222c', { p: [0.078, 0.05, 0.66], s: 0.024, gloss: 1 }); M.add(cone(0.1, 0.14, 4), '#8fd4f7', { p: [0, 0.18, 0.4], s: [0.2, 1, 1.3] }); for (let i = 0; i < 3; i++) M.add(cone(0.03, 0.12, 4), '#f2fcff', { p: [0, -0.2, 0.3 + i * 0.12], r: [Math.PI, 0, 0], gloss: 1 }); },
    pop() { M.add(new T.CylinderGeometry(0.026, 0.026, 0.8, 8).rotateX(Math.PI / 2).translate(0, 0, 0.24), '#ffffff'); M.add(new T.SphereGeometry(1, 40, 22), (x, y, z) => { const a = Math.atan2(y, z - 0.75), q = Math.hypot(y, z - 0.75); return Math.sin(a * 2 + q * 30) > 0 ? col('#ff4f93') : col('#fff2c9'); }, { p: [0, 0, 0.75], s: [0.1, 0.26, 0.26], gloss: 1 }); },
    comet() { handle(M, 0.9, '#3a2fa0', 0.036); M.add(lump(ico(3), 0.16, 3), (x, y, z) => mixc(col('#3a2a7a'), col('#8f7bff'), clamp(y * 3 + 0.5)), { p: [0, 0, 0.75], s: 0.21 }); M.add(torus(0.23, 0.02, 6, 26), '#ffe58a', { p: [0, 0, 0.75], r: [0.4, 0.5, 0], glow: 2 }); M.add(starShape(0.1, 0.05), '#fff3a8', { p: [0, 0.2, 0.75], r: [-1.57, 0, 0], glow: 2 }); },
    cane() { const pts = [[0, 0, -0.16], [0, 0, 0.3], [0, 0, 0.66], [0, 0.07, 0.86], [0, 0.22, 0.92], [0, 0.35, 0.83], [0, 0.36, 0.68]]; M.add(tube(pts, 0.062, 60, 12), (x, y, z) => (Math.sin((z + y) * 34 + Math.atan2(x, y) * 1) > 0 ? col('#e0262c') : col('#ffffff')), { gloss: 1 }); M.pair(ball(10), '#2f9b45', { p: [0.09, 0.02, 0.46], r: [0, 0, 0.3], s: [0.1, 0.05, 0.06] }); M.add(ball(10), '#ffd23f', { p: [0, 0.07, 0.46], s: 0.045, gloss: 1 }); },
  })[id](); g = M.geo(); toolCache.set('b' + id, g); return g;
}

/** drives the bones. st: speed(0..1.6) carry swing bonk stun ride air press(how high the bar is, 0..1) clap */
const v3 = (x, y, z) => new T.Vector3(x, y, z), D1 = v3(0, 0, 0), D2 = v3(0, 0, 0), Sh = v3(0, 0, 0), Ha = v3(0, 0, 0), El = v3(0, 0, 0), Po = v3(0, 0, 0), Q1 = new T.Quaternion(), Q2 = new T.Quaternion();
export class Anim {
  constructor(v) { this.v = v; this.p = 0; this.t = Math.random() * 9; this.c = 0; this.rest = {}; for (const k in v.bones) this.rest[k] = v.bones[k].position.clone(); this.blink = 3; }
  update(dt, st) {
    const B = this.v.bones, K = 16, D = (b, x = 0, y = 0, z = 0, k = K) => { const r = B[b].rotation; r.x = damp(r.x, x, k, dt); r.y = damp(r.y, y, k, dt); r.z = damp(r.z, z, k, dt); };
    this.t += dt; const run = clamp(st.speed), t = this.t; this.p += dt * (5 + 7.2 * st.speed) * (run > 0.05 ? 1 : 0); const p = this.p, s = Math.sin(p), c = Math.cos(p), R = this.rest;
    const pr = st.press >= 0, w0 = (this.v.m || 0) * 0.2; let hy = R.hips.y + (run > 0.05 ? Math.abs(c) * 0.075 * run - 0.02 : Math.sin(t * 2.1) * 0.008), tx = 0.16 * run, ty = -s * 0.2 * run, hz = 0; let aR = [s * 1.0 * run, 0, -0.12], fR = [-0.35 - 0.9 * run, 0, 0], aL = [-s * 1.0 * run, 0, 0.12], fL = [-0.35 - 0.9 * run, 0, 0], g = [0, 0, 0]; let k = 18;
    if (pr) { const q = 0.06 * Math.sin(st.press * Math.PI); D('legR', 0.4 + q, 0, -0.28); D('shinR', 1.25 - q); D('legL', 0.4 + q, 0, 0.28); D('shinL', 1.25 - q); hy = R.hips.y; tx = -0.03; ty = 0; }
    else if (st.ride) { D('legR', -1.25, 0, -0.5); D('shinR', 1.1); D('legL', -1.25, 0, 0.5); D('shinL', 1.1); hy = R.hips.y; tx = 0.1 + 0.1 * run; ty = 0; aR = [-0.9, 0, -0.1]; aL = [-0.9, 0, 0.1]; fR = fL = [-0.5, 0, 0]; }
    else if (st.air) { D('legR', -0.7); D('shinR', 1.0); D('legL', 0.25); D('shinL', 0.7); aR = [-0.6, 0, -1.1]; aL = [-0.6, 0, 1.1]; }
    else { D('legR', -s * 0.95 * run, 0, 0, 30); D('shinR', Math.max(0.05, 0.75 + c * -0.85) * run, 0, 0, 30); D('legL', s * 0.95 * run, 0, 0, 30); D('shinL', Math.max(0.05, 0.75 + c * 0.85) * run, 0, 0, 30); }
    this.c = damp(this.c, st.carry ? 1 : 0, 10, dt); if (this.c > 0.02) { const m = (a, b) => a.map((v, i) => lerp(v, b[i], this.c)); aR = m(aR, [-2.75, 0, -0.34 + s * 0.04 * run]); aL = m(aL, [-2.75, 0, 0.34 - s * 0.04 * run]); fR = m(fR, [-0.3, 0, 0.25]); fL = m(fL, [-0.3, 0, -0.25]); ty *= 0.4; }
    if (st.swing >= 0) { // sideways axe swing: 0..1, hit lands at 0.5
      const w = st.swing, a = w < 0.32 ? lerp(0.2, -1.15, smooth(0, 0.32, w)) : w < 0.5 ? lerp(-1.15, 0.85, ((w - 0.32) / 0.18) ** 1.6) : lerp(0.85, 0.2, smooth(0.62, 1, w)); ty = a; tx = 0.18; aR = [-1.3, 0, -0.12]; aL = [-1.25, -0.5, 0.35]; fR = [-0.25, 0, 0]; fL = [-0.5, 0, 0]; g = [0, -1.45, 0]; k = 60; hz = a * 0.05;
    }
    if (st.bonk >= 0) { const w = st.bonk, a = w < 0.35 ? lerp(-1.2, -3.35, smooth(0, 0.35, w)) : w < 0.55 ? lerp(-3.35, -0.55, ((w - 0.35) / 0.2) ** 1.5) : lerp(-0.55, -0.9, w); aR = [a, 0, -0.1]; fR = [w < 0.35 ? -0.9 : -0.1, 0, 0]; aL = [-0.4, 0, 0.6]; g = [0.95, 0, 0]; tx = w < 0.35 ? -0.18 : 0.45; ty = w < 0.35 ? -0.3 : 0.25; k = 70; }
    if (st.clap) { const q = Math.sin(t * 7.5); aR = [-2.15 + q * 0.3, 0, -0.3]; fR = [-1.5 - q * 0.45, 0, 0]; aL = [0.1, 0, 0.85]; fL = [0, 0, -1.65]; hy += Math.abs(q) * 0.03; tx = 0.06; }
    if (st.wave) { const q = Math.sin(t * 9); aR = [-2.75, 0, -0.35 + q * 0.28]; fR = [-0.25, 0, q * 0.35]; }
    if (st.cheer) { const q = Math.sin(t * 11); aR = [-2.7, 0, -0.5 + q * 0.2]; aL = [-2.7, 0, 0.5 - q * 0.2]; fR = fL = [-0.2, 0, 0]; hy += Math.abs(q) * 0.1; }
    if (st.stun) { const q = t * 13; aR = [-1.6 + Math.sin(q) * 0.8, 0, -1.4 + Math.cos(q * 0.8) * 0.5]; aL = [-1.4 + Math.cos(q) * 0.8, 0, 1.4 + Math.sin(q * 0.9) * 0.5]; D('legR', Math.sin(q * 0.9) * 0.8, 0, -0.3); D('legL', Math.cos(q) * 0.8, 0, 0.3); ty = 0; tx = 0; }
    const wide = st.cheer || st.clap ? 0 : w0 * (1 - this.c); aR[2] -= wide; aL[2] += wide; D('torso', tx, ty, hz, k); D('head', pr ? 0.42 : -tx * 0.6 + (st.look || 0) + Math.sin(t * 1.3) * 0.02, -ty * 0.55 + (run < 0.1 && st.swing < 0 ? Math.sin(t * 0.7) * 0.12 : 0), 0, 14); if (pr) this.push(st.press, dt); else { D('armR', ...aR, k); D('foreR', ...fR, k); D('armL', ...aL, k); D('foreL', ...fL, k); } const as = damp(B.armR.scale.x, pr ? ARMS : 1, 14, dt); for (const n of ['armR', 'armL']) { B[n].scale.setScalar(as); B[n].position.z = damp(B[n].position.z, pr ? PUSH * st.press : 0, 20, dt); } B.hips.position.y = damp(B.hips.position.y, hy, 30, dt); const G = this.v.grip.rotation; G.x = damp(G.x, g[0], k, dt); G.y = damp(G.y, g[1], k, dt);
  }
  /** both hands on the bar: the elbows find their own place */
  push(h, dt) {
    const v = this.v, B = v.bones, e = 1 - Math.exp(-26 * dt), y = v.gy, z = lerp(v.lo, v.hi, h); for (const [n, f, s] of [['armR', 'foreR', -1], ['armL', 'foreL', 1]]) {
      Sh.set(v.S[0] * s, v.S[1], PUSH * h); Ha.set(v.gx * s, y, z); D1.set(v.l1[0] * s, v.l1[1], 0); D2.set(v.l2[0] * s, v.l2[1], 0); const a = D1.length() * ARMS, b = D2.length() * ARMS; El.subVectors(Ha, Sh); const d = clamp(El.length(), 0.05, a + b - 0.002); El.normalize(); const c = clamp((a * a - b * b + d * d) / (2 * d), -a, a), up = Math.sqrt(Math.max(0, a * a - c * c));
      Po.set(s * 0.8, -0.35, -0.5).addScaledVector(El, -(s * 0.8 * El.x - 0.35 * El.y - 0.5 * El.z)).normalize(); El.multiplyScalar(c).addScaledVector(Po, up).add(Sh); Q1.setFromUnitVectors(D1.normalize(), Po.subVectors(El, Sh).normalize()); Q2.setFromUnitVectors(D2.normalize(), Po.subVectors(Ha, El).normalize()); Q2.premultiply(Q1.clone().invert()); B[n].quaternion.slerp(Q1, e); B[f].quaternion.slerp(Q2, e);
    }
  }
}
