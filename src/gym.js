// The workout corner: a bench press that comes in ten makes, from wood to star, its bar, the sign behind it and the coach beside it.
// Everything is built round the middle of the mat with the floor at y = 0. You lie on your back with your head towards -z and your feet towards +z.
import * as T from 'three';
import { Mesher, ball, ico, cyl, cone, box, torus, lathe, lump, gem, extrude, flat, col, mixc } from './geo.js';
import { solid, mat } from './mats.js';
import { starShape } from './flora.js';
import { villager, Anim } from './chars.js';
import { noise3, clamp, damp, dampA, fmt, R } from './util.js';
import { BENCHES } from './data.js';
/** the pad, the line your shoulders lie on, and where the bar rests on its hooks */
export const PAD = 0.5, SHOULDER = -0.62, RACK = [1.36, -0.86], COACH = [-1.75, -0.95], SIGNZ = -2.05;
const V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0), HALF = Math.PI / 2;
/** any shape that stands along y, laid from p to q instead */
const span = (p, q, s = 1) => { const a = V(...p), b = V(...q), d = b.clone().sub(a), l = d.length(); return new T.Matrix4().compose(a.add(b).multiplyScalar(0.5), new T.Quaternion().setFromUnitVectors(UP, d.normalize()), V(s, l, s)); };
const STAR = starShape(1, 0.5);
/** how each make is built: bar(p, q, r) draws one strut of the frame */
const MAKE = {
  wood: { a: ['#6b4426', '#b07a45'], pad: ['#4f8a35', '#8fcf58'], trim: '#f0cf98' }, stone: { a: ['#777a74', '#c9cbc2'], pad: ['#a48a5e', '#dcc796'], trim: '#e9e6da' }, copper: { a: ['#8f431f', '#f0a066'], pad: ['#5d2f1a', '#9a5632'], trim: '#ffd0a0', g: 0.8 }, iron: { a: ['#262a31', '#666f7c'], pad: ['#8f1f1a', '#e0483a'], trim: '#9aa5b3', g: 0.7 }, steel: { a: ['#7f95ad', '#f1f8ff'], pad: ['#1b4f9e', '#3f93ea'], trim: '#2f8fd8', g: 1 },
  gold: { a: ['#c47806', '#ffe173'], pad: ['#5a1f86', '#a457dd'], trim: '#fff3b8', g: 1 }, ruby: { a: ['#4a2030', '#8f4560'], pad: ['#2c1420', '#5f2c42'], trim: '#ff4a6c', g: 0.8 }, crystal: { a: ['#8fb7e8', '#ffffff'], pad: ['#1f7fb8', '#6fe3ff'], trim: '#a8f4ff', g: 1 }, magma: { a: ['#241614', '#5a3a34'], pad: ['#7a1c08', '#ff7a1e'], trim: '#ffb02e' }, star: { a: ['#1b1650', '#5a4bc4'], pad: ['#3a1f8f', '#a77bff'], trim: '#ffe58a', g: 0.8 },
};
const BARK = (x, y, z) => mixc(col('#5d3a1f'), col('#b98250'), clamp(noise3(x * 9, y * 3, z * 9) * 1.3 - 0.1)), ROCK = (x, y, z) => mixc(col('#7d8078'), col('#cfd0c6'), clamp(noise3(x * 5, y * 5, z * 5) * 1.5 - 0.2)), LAVA = (x, y, z) => { const n = Math.abs(noise3(x * 5.5, y * 5.5, z * 5.5) - 0.5); return n < 0.045 ? [1, 0.36, 0.05, 1.5] : [...mixc(col('#1d1210'), col('#553a34'), clamp(n * 4)), 0]; };
const NIGHT = (x, y, z) => mixc(col('#17124a'), col('#6a50d8'), clamp(noise3(x * 3, y * 3, z * 3) * 1.4 - 0.1));
const paint = (id) => (id === 'wood' ? BARK : id === 'stone' ? ROCK : id === 'magma' ? LAVA : id === 'star' ? NIGHT : MAKE[id].a);
function strut(M, id, p, q, r) {
  const K = MAKE[id], g = K.g || 0, l = V(...q).sub(V(...p)).length(), c = paint(id);
  if (id === 'wood') { M.add(cyl(r, r * 1.08, 1, 12, false, 4), c, { m: span(p, q) }); for (const [a, b] of [[p, q], [q, p]]) { const e = V(...a).sub(V(...b)).normalize().multiplyScalar(0.012), o = V(...a); M.add(cyl(r * 0.84, r * 0.84, 1, 12), '#f0cf98', { m: span(o.clone().sub(e).toArray(), o.clone().add(e).toArray()) }); } return; }
  if (id === 'stone') { const n = Math.max(1, Math.round(l / 0.27)), a = V(...p), d = V(...q).sub(a).divideScalar(n); for (let i = 0; i < n; i++) M.add(lump(ico(2), 0.14, 2.2, i * 3 + r * 40), c, { m: span(a.clone().addScaledVector(d, i - 0.04).toArray(), a.clone().addScaledVector(d, i + 1.04).toArray()).multiply(new T.Matrix4().makeScale(r * 1.28, 0.56, r * 1.28)) }); return; }
  if (id === 'copper' || id === 'gold') { M.add(cyl(r * 0.85, r * 0.85, 1, 16), c, { m: span(p, q), gloss: g }); const a = V(...p), d = V(...q).sub(a); for (const t of l > 0.8 ? [0.03, 0.5, 0.97] : [0.05, 0.95]) M.add(cyl(r * 1.15, r * 1.15, 0.07 / l, 16), id === 'gold' ? ['#ffb515', '#fff0a0'] : ['#c06a35', '#ffd0a0'], { m: span(p, q).multiply(new T.Matrix4().makeTranslation(0, t - 0.5, 0)), gloss: 1 }); return; }
  if (id === 'crystal') { M.add(cyl(r, r, 1, 6), (x, y, z, nx, ny, nz) => [...mixc(col('#6fb4ee'), col('#f4ffff'), clamp(0.5 + nx * 0.35 + ny * 0.3 + nz * 0.25)), 0.12], { m: span(p, q), gloss: 1, flat: 1 }); return; }
  M.add(box(r * 1.9, 1, r * 1.9, 0.02, 2), c, { m: span(p, q), gloss: g }); if (id === 'steel' || id === 'ruby') M.add(box(r * 0.7, 0.9, r * 2.0, 0.01, 1), K.trim, { m: span(p, q), gloss: 1, glow: id === 'ruby' ? 0.5 : 0 }); if (id === 'star') M.add(box(r * 2.06, 0.94, r * 0.34, 0.01, 1), '#ffe58a', { m: span(p, q), glow: 0.7 });
}
/** one weight, lying in the yz plane with its middle at x. k: size */
function plate(M, id, x, k, side) {
  const o = (w, r = 0) => ({ p: [x + side * w, 0, 0], r: [r, 0, HALF] }), d = (r, h, n = 34) => cyl(r, r, h, n);
  if (id === 'wood') { M.add(d(k, 0.13), BARK, o(0)); M.add(d(k * 0.9, 0.145), (px, y, z) => mixc(col('#c98f55'), col('#f7dcaa'), 0.5 + 0.5 * Math.sin(Math.hypot(y, z) * 75 + noise3(px, y * 6, z * 6) * 3)), o(0)); return; }
  if (id === 'stone') { M.add(lump(cyl(k, k, 0.15, 30, false, 2), 0.035, 6, x * 7), ROCK, o(0)); M.add(d(k * 0.36, 0.175, 18), ['#5f625c', '#8d9088'], o(0)); return; }
  if (id === 'copper') { M.add(d(k, 0.1), MAKE.copper.a, { ...o(0), gloss: 0.9 }); M.add(torus(k * 0.92, 0.035, 8, 34), ['#c06a35', '#ffd8ae'], { p: [x + side * 0.045, 0, 0], r: [0, HALF, 0], gloss: 1 }); for (let i = 0; i < 8; i++) { const a = i * 0.785; M.add(ball(8), '#ffe0ba', { p: [x + side * 0.055, Math.sin(a) * k * 0.68, Math.cos(a) * k * 0.68], s: 0.03, gloss: 1 }); } return; }
  if (id === 'iron') { M.add(d(k, 0.1), ['#1c1f25', '#4a515c'], { ...o(0), gloss: 0.5 }); M.add(torus(k * 0.9, 0.045, 8, 34), ['#2a2f37', '#7d8896'], { p: [x + side * 0.04, 0, 0], r: [0, HALF, 0], gloss: 0.8 }); M.add(torus(k * 0.42, 0.03, 8, 24), '#e0483a', { p: [x + side * 0.05, 0, 0], r: [0, HALF, 0] }); return; }
  if (id === 'steel') { M.add(d(k, 0.09), ['#8fa3ba', '#ffffff'], { ...o(0), gloss: 1 }); M.add(torus(k * 0.96, 0.05, 10, 36), ['#1b5fb4', '#4fa8f5'], { p: [x, 0, 0], r: [0, HALF, 0], gloss: 0.7 }); M.add(torus(k * 0.5, 0.022, 8, 26), '#2f8fd8', { p: [x + side * 0.045, 0, 0], r: [0, HALF, 0], gloss: 0.8 }); for (let i = 0; i < 5; i++) { const a = i * 1.2566; M.add(ball(8), '#2c3f56', { p: [x + side * 0.03, Math.sin(a) * k * 0.72, Math.cos(a) * k * 0.72], s: [0.03, 0.07, 0.07] }); } return; }
  if (id === 'gold') { M.add(d(k, 0.11, 40), ['#d98a0a', '#ffe780'], { ...o(0), gloss: 1 }); M.add(torus(k * 0.93, 0.045, 10, 40), ['#ffb515', '#fff6c0'], { p: [x + side * 0.035, 0, 0], r: [0, HALF, 0], gloss: 1 }); M.add(STAR, '#fff6cf', { p: [x + side * 0.05, 0, 0], r: [0, HALF, 0], s: [k * 0.55, k * 0.55, 0.14], gloss: 1, glow: 0.35 }); return; }
  if (id === 'ruby') { M.add(d(k, 0.1, 8), MAKE.ruby.a, { ...o(0, 0.39), gloss: 0.8, flat: 1 }); M.add(cone(k * 0.86, 0.14, 8), (px, y, z, nx, ny, nz) => [...mixc(col('#a3062c'), col('#ff7a98'), clamp(0.45 + ny * 0.6 + nz * 0.3)), 0.3], { p: [x + side * 0.1, 0, 0], r: [0.39, 0, -side * HALF], gloss: 1, flat: 1 }); return; }
  if (id === 'crystal') { M.add(d(k * 1.04, 0.08, 6), ['#7cc4f2', '#ffffff'], { ...o(0), gloss: 1, flat: 1 }); M.add(cone(k * 0.92, 0.16, 6), (px, y, z, nx, ny, nz) => [...mixc(col('#2ba4e6'), col('#e6ffff'), clamp(0.45 + ny * 0.6 + nz * 0.35)), 0.45], { p: [x + side * 0.1, 0, 0], r: [0, 0, -side * HALF], gloss: 1, flat: 1 }); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.52; M.add(cone(0.06, 0.2, 5), ['#5fd4ff', '#ffffff'], { p: [x, Math.sin(a) * k * 1.0, Math.cos(a) * k * 1.0], r: [HALF - a, 0, 0], gloss: 1, glow: 0.35, flat: 1 }); } return; }
  if (id === 'magma') { M.add(lump(cyl(k, k, 0.17, 34, false, 2), 0.04, 5, x * 5), LAVA, o(0)); M.add(torus(k * 0.66, 0.04, 8, 30), '#ffa02a', { p: [x + side * 0.07, 0, 0], r: [0, HALF, 0], glow: 1.7 }); M.add(ball(14), '#ffd25a', { p: [x + side * 0.05, 0, 0], s: [0.08, k * 0.26, k * 0.26], glow: 1.8 }); return; }
  M.add(d(k, 0.09, 40), NIGHT, { ...o(0), gloss: 0.8 }); M.add(torus(k * 1.0, 0.035, 8, 40), '#ffd95e', { p: [x, 0, 0], r: [0, HALF, 0], glow: 0.55 }); M.add(STAR, '#fff3a8', { p: [x + side * 0.06, 0, 0], r: [0, HALF, 0], s: [k * 0.62, k * 0.62, 0.16], glow: 0.6 }); for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.94; M.add(ball(6), '#ffffff', { p: [x + side * 0.05, Math.sin(a) * k * 0.72, Math.cos(a) * k * 0.72], s: 0.024, glow: 1 }); }
}
const memo = new Map(), once = (k, f) => { let g = memo.get(k); if (!g) memo.set(k, (g = f())); return g; };
/** the bar with its weights, its middle at the origin */
export const barGeo = (l) => once('b' + l, () => {
  const { id } = BENCHES[l], M = new Mesher(), K = MAKE[id], g = K.g || 0, k = 0.3 + l * 0.014, r = 0.036;
  if (id === 'wood') M.add(cyl(r * 1.15, r, 2.3, 10, false, 6), BARK, { r: [0, 0, HALF] }); else if (id === 'magma') M.add(cyl(r * 1.1, r * 1.1, 2.3, 10, false, 14), LAVA, { r: [0, 0, HALF] }); else M.add(cyl(r, r, 2.3, 14), id === 'stone' ? ['#6b4426', '#b98452'] : id === 'star' ? ['#d9a92a', '#fff0a8'] : id === 'gold' ? ['#d98a16', '#fff0a0'] : ['#8d98a6', '#f4f9ff'], { r: [0, 0, HALF], gloss: Math.max(0.3, g) });
  for (const s of [-1, 1]) { for (const [x, q] of l < 2 ? [[0.9, 1]] : [[0.88, 1], [1.02, 0.78]]) plate(M, id, s * x, k * q, s); M.add(cyl(r * 1.9, r * 1.9, 0.05, 14), l < 2 ? '#d8573f' : K.trim, { p: [s * 0.79, 0, 0], r: [0, 0, HALF], gloss: g }); M.add(cyl(r * 1.7, r * 1.7, 0.06, 14), l < 2 ? '#d8573f' : K.trim, { p: [s * 1.12, 0, 0], r: [0, 0, HALF], gloss: g }); for (let i = 0; i < 3; i++) M.add(torus(r * 1.12, 0.009, 5, 14), '#2f2620', { p: [s * (0.36 + i * 0.045), 0, 0], r: [0, HALF, 0] }); }
  return M.geo();
});
/** the bench: pad, legs, the two uprights with their hooks, and a stand with spare weights */
export const benchGeo = (l) => once('f' + l, () => {
  const { id } = BENCHES[l], M = new Mesher(), K = MAKE[id], g = K.g || 0, bar = (p, q, r = 0.062) => strut(M, id, p, q, r), Y = PAD - 0.13;
  // the frame under the pad
  bar([0, Y, -0.92], [0, Y, 0.12], 0.075); for (const s of [-1, 1]) { bar([s * 0.05, Y, 0.02], [s * 0.36, 0.06, 0.12]); bar([s * 0.66, 0.03, -0.98], [s * 0.66, RACK[0] + 0.24, -0.98], 0.07); bar([s * 0.66, 0.06, -1.3], [s * 0.66, 0.06, -0.5], 0.065); }
  bar([-0.66, 0.34, -0.98], [0.66, 0.34, -0.98]); if (l > 1) bar([-0.66, 0.92, -1.02], [0.66, 0.92, -1.02], 0.045);
  // hooks for the bar
  for (const s of [-1, 1]) { M.add(box(0.13, 0.05, 0.2, 0.02), l < 2 ? '#8a5a34' : K.trim, { p: [s * 0.66, RACK[0] - 0.065, RACK[1]], gloss: g }); M.add(box(0.13, 0.13, 0.045, 0.02), l < 2 ? '#8a5a34' : K.trim, { p: [s * 0.66, RACK[0] - 0.01, RACK[1] + 0.09], gloss: g }); }
  // what you lie on, and a roll for your head
  if (id === 'wood') { for (let i = 0; i < 3; i++) M.add(box(0.145, 0.07, 1.02, 0.02), ['#b8804a', '#e6bb84'], { p: [(i - 1) * 0.155, PAD - 0.075, -0.37] }); M.add(box(0.44, 0.05, 0.8, 0.025, 3), K.pad, { p: [0, PAD - 0.025, -0.4] }); for (let i = 0; i < 9; i++) M.add(ball(8), i % 2 ? ['#3f7a2c', '#8fcf58'] : ['#5a9a3a', '#b6e878'], { p: [(i % 3 - 1) * 0.15, PAD - 0.012, -0.7 + Math.floor(i / 3) * 0.3], s: [0.08, 0.022, 0.12] }); } else { M.add(box(0.5, 0.05, 1.04, 0.02), paint(id), { p: [0, PAD - 0.095, -0.37], gloss: g }); M.add(box(0.48, 0.1, 1.0, 0.045, 4), K.pad, { p: [0, PAD - 0.045, -0.37], gloss: l > 1 ? 0.35 : 0 }); for (const s of [-1, 1]) M.add(box(0.012, 0.03, 0.96, 0.005, 1), K.trim, { p: [s * 0.243, PAD - 0.04, -0.37], glow: l > 5 ? 0.6 : 0, gloss: g }); }
  M.add(cyl(0.1, 0.1, 0.42, 18), K.pad, { p: [0, PAD - 0.1, -1.0], r: [0, 0, HALF], gloss: l > 1 ? 0.35 : 0 }); bar([-0.26, 0.12, 0.42], [0.26, 0.12, 0.42], 0.05); bar([0, 0.1, 0.42], [0, 0.1, 0.06], 0.045);
  // spare weights on a peg
  bar([1.42, 0.02, -1.35], [1.42, 0.86, -1.35], 0.05); bar([1.16, 0.05, -1.35], [1.68, 0.05, -1.35], 0.05); M.at([1.42, 0.47, -1.22], HALF, 1, () => { plate(M, id, -0.12, 0.36, 1); if (l > 1) plate(M, id, -0.28, 0.3, 1); });
  if (id === 'gold' || id === 'star' || id === 'steel') for (const s of [-1, 1]) M.add(STAR, id === 'star' ? '#fff3a8' : id === 'gold' ? '#fff3b8' : '#4fa8f5', { p: [s * 0.66, RACK[0] + 0.33, -0.98], s: [0.14, 0.14, 0.14], glow: id === 'star' ? 0.6 : 0.2, gloss: 1 });
  if (id === 'ruby' || id === 'crystal') for (const s of [-1, 1]) M.add(gem(0), (x, y, z, nx, ny, nz) => [...mixc(col(id === 'ruby' ? '#a3062c' : '#2ba4e6'), col(id === 'ruby' ? '#ff8aa4' : '#eaffff'), clamp(0.45 + ny * 0.5 + nz * 0.3)), 0.4], { p: [s * 0.66, RACK[0] + 0.36, -0.98], s: [0.1, 0.16, 0.1], gloss: 1, flat: 1 });
  if (id === 'magma') for (const s of [-1, 1]) { M.add(cone(0.1, 0.3, 10), '#ff7a1e', { p: [s * 0.66, RACK[0] + 0.38, -0.98], glow: 1.3 }); M.add(cone(0.055, 0.2, 8), '#ffe07a', { p: [s * 0.66, RACK[0] + 0.35, -0.93], glow: 1.8 }); }
  if (id === 'copper' || id === 'iron') for (const s of [-1, 1]) M.add(ball(14), K.trim, { p: [s * 0.66, RACK[0] + 0.27, -0.98], s: 0.09, gloss: 1 });
  return M.geo();
});
/** a single weight, for its picture in the menu */
export const plateGeo = (l) => once('p' + l, () => { const M = new Mesher(); plate(M, BENCHES[l].id, 0, 0.4, 1); return M.geo(); });
/** the mat, which is part of every plot. C: the colour of the plot */
export function matGeo(M, C) { M.add(box(4.2, 0.07, 4.3, 0.03, 2), ['#33413a', '#465a4e'], { p: [0, 0.02, -0.3] }); for (const s of [-1, 1]) { M.add(box(0.1, 0.02, 4.0, 0.008, 1), C, { p: [s * 1.93, 0.056, -0.3] }); M.add(box(3.96, 0.02, 0.1, 0.008, 1), C, { p: [0, 0.056, -0.3 + s * 1.98] }); } for (const [x, z, a] of [[-1.5, 1.25, 0.5], [1.55, 1.3, -0.35]]) M.at([x, 0.17, z], a, 1, () => { M.add(cyl(0.035, 0.035, 0.42, 10), '#9aa5b3', { r: [0, 0, HALF], gloss: 0.8 }); for (const s of [-1, 1]) M.add(cyl(0.12, 0.12, 0.13, 6), C, { p: [s * 0.2, 0, 0], r: [0, 0, HALF], gloss: 0.3 }); }); }
const F = '"Fredoka","Paytone One",sans-serif';
function txt(g, s, x, y, size, c, max, line = 0.2) { g.font = `700 ${size}px ${F}`; const w = g.measureText(s).width; if (w > max) g.font = `700 ${(size * max) / w}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * line; g.strokeStyle = '#2a160a'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }
const YES = ['You can do it!', 'One more!', 'Push!', 'Up, up, up!', 'Feel that power!', 'Light as a feather!', 'Look at those arms!', 'Strong like an oak!', 'Breathe out and push!', 'That is my champion!'], HI = ['Ready to get strong?', 'Lie down and let it work!', 'Every rep makes you bigger.', 'The bench is all yours!'], NEW = ['A new bench! Lovely!', 'Now that is heavy!', 'Stronger bench, stronger you!'];
/** put(x, y, z): a place round the middle of this mat, out in the world. mine: only your own corner has a sign and a coach */
export function makeGym(scene, put, ry, level, mine, sign) {
  const skin = mine ? mat() : solid, own = solid, bench = new T.Mesh(benchGeo(level), own), bar = new T.Mesh(barGeo(level), own), rack = put(0, RACK[0], RACK[1]); let l = level; for (const m of [bench, bar]) { m.castShadow = m.receiveShadow = true; m.rotation.y = ry; scene.add(m); } bench.position.copy(put(0, 0, 0)); bar.position.copy(rack);
  const X = { bench, bar, rack, skin, get level() { return l; }, set(n) { if (n === l) return; l = n; bench.geometry = benchGeo(n); bar.geometry = barGeo(n); }, /** where the bar goes: into the hands, or back on its hooks */ hold(p, dt, k = 30) { const q = p || rack, b = bar.position; b.set(damp(b.x, q.x, k, dt), damp(b.y, q.y, k, dt), damp(b.z, q.z, k, dt)); } };
  if (!mine) return X;
  // the sign over the head end
  const M = new Mesher(), W = 2.7, H = 1.1, y = 2.5; for (const s of [-1, 1]) { M.add(cyl(0.085, 0.11, 3.0, 10), ['#8a5a34', '#b98452'], { p: [s * 1.36, 1.5, 0] }); M.add(ball(12), ['#7fd858', '#2f8f3c'], { p: [s * 1.36, 3.06, 0], s: 0.15, gloss: 0.5 }); } M.add(box(W + 0.24, H + 0.24, 0.1, 0.07), ['#8a5a34', '#b98452'], { p: [0, y, 0] }); for (const s of [-1, 1]) { M.add(box(0.1, H + 0.12, 0.15, 0.03), ['#d98a16', '#ffe07a'], { p: [s * (W / 2 + 0.03), y, 0.02], gloss: 0.8 }); M.add(box(W + 0.16, 0.1, 0.15, 0.03), ['#d98a16', '#ffe07a'], { p: [0, y + s * (H / 2 + 0.03), 0.02], gloss: 0.8 }); }
  const post = new T.Mesh(M.geo(), solid); post.castShadow = post.receiveShadow = true; post.position.copy(put(0, 0, SIGNZ)); post.rotation.y = ry; scene.add(post); const board = sign(W, H, () => {}, 260); board.position.copy(put(0, y, SIGNZ + 0.065)); board.rotation.y = ry; board.material.roughness = 0.6; scene.add(board); let drawn = '';
  X.draw = (cost) => { const k = l + ':' + cost; if (k === drawn) return; drawn = k; const B = BENCHES[l], N = BENCHES[l + 1]; board.userData.redraw((g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#7a3f1c'); q.addColorStop(1, '#43200e'); g.fillStyle = q; g.beginPath(); g.roundRect(0.02, 0.02, w - 0.04, h - 0.04, 0.1); g.fill(); txt(g, `${B.name} Bench`, w / 2, 0.25, 0.33, B.c, w - 0.3); txt(g, `${fmt(B.lb)} lb   ×${B.x} strength`, w / 2, 0.55, 0.19, '#fff6e2', w - 0.3); const n = BENCHES.length, s = (w - 0.4) / n; BENCHES.forEach((b, i) => { const x = 0.2 + s * (i + 0.5); g.beginPath(); g.arc(x, 0.86, 0.105, 0, 7); g.fillStyle = '#2a160a'; g.fill(); g.beginPath(); g.arc(x, 0.86, 0.082, 0, 7); g.fillStyle = i <= l ? b.c : '#5d3a22'; g.fill(); g.beginPath(); g.arc(x, 0.86, 0.03, 0, 7); g.fillStyle = '#2a160a'; g.fill(); if (i === l) { g.beginPath(); g.arc(x, 0.86, 0.115, 0, 7); g.lineWidth = 0.025; g.strokeStyle = '#fff6e2'; g.stroke(); } }); }); };
  // the coach
  const v = villager({ skin: '#d99868', shirt: '#2f8fd8', pants: '#33383f', hat: 'none', hair: '#e9e2d6', m: 0.86 }), a = new Anim(v), E = new Mesher(); v.mesh.position.copy(put(COACH[0], 0, COACH[1])); v.mesh.rotation.y = ry; scene.add(v.mesh);
  E.add(torus(0.335, 0.036, 8, 30), '#e0483a', { p: [0, 0.37, -0.02], r: [HALF - 0.12, 0, 0], s: [1.02, 0.96, 1.4] }); E.pair(lump(ico(2), 0.12, 4), '#f4eee2', { p: [0.075, 0.185, 0.3], r: [0, 0, -0.35], s: [0.1, 0.045, 0.05] }); E.add(torus(0.17, 0.011, 5, 26), '#ffd23f', { p: [0, -0.1, 0.09], r: [HALF - 0.75, 0, 0], s: [1.15, 1.25, 1] }); E.add(cyl(0.035, 0.035, 0.06, 12), '#ffd23f', { p: [0, -0.21, 0.27], r: [0, 0, HALF], gloss: 1 }); const extra = new T.Mesh(E.geo(), solid); extra.castShadow = true; v.bones.head.add(extra);
  let say = 0, talk = 0, cheer = 0, face = 0; const at = put(COACH[0], 0, COACH[1]); X.coach = { saying: '', at: put(COACH[0], 2.62, COACH[1]), x: at.x, z: at.z, say(t, c) { X.coach.saying = t; talk = 2.1 + t.length * 0.05; say = R.r(5, 9); if (c) cheer = 1.5; X.onSay?.(t); } }; X.fresh = () => X.coach.say(R.pick(NEW), 1);
  /** on: someone is on the bench. far: nobody is close enough to talk to */
  X.update = (dt, on, p, d) => {
    if ((talk -= dt) <= 0) X.coach.saying = ''; cheer -= dt; if (d < 5.5 && (say -= dt) < 0) X.coach.say(R.pick(on ? YES : HI), on); if (d > 9) say = 0.6; v.mesh.visible = d < 60; if (!v.mesh.visible) return; const w = on ? ry + 0.95 : d < 7 ? Math.atan2(p.x - at.x, p.z - at.z) : ry + 0.3; face = dampA(face, w, 5, dt); v.mesh.rotation.y = face; a.update(dt, { speed: 0, swing: -1, bonk: -1, press: -1, cheer: cheer > 0, clap: on && cheer <= 0, look: on ? 0.25 : 0 });
  };
  return X;
}
