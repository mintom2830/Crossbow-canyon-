// Everything that can be held, eaten, worn, crafted or built.
import { THREE, merge, paint, xf, ball, box, cyl, cone, torus, tube, lathe, leafGeo, sdfGeo, S, petals, rockGeo } from './geo.js';
import { smin, TAU, lerp, rng } from './util.js';

const W1 = '#9a6a3c', W2 = '#6d4526', LEAF = '#6db52e', STONE = '#9d9a92';
const p = (g, c, f) => paint(g, c, f), at = (g, a, r, s) => xf(g, a, r || [0, 0, 0], s || 1);
const vein = (c) => (x, y, z) => 1;
const twigRod = (h, r0, r1, bend = 0.06, c = W1) => p(tube([[0, 0, 0], [bend, h * 0.33, 0], [-bend * 0.6, h * 0.66, 0.02], [0, h, 0]], 1, 16, 9, (t) => lerp(r0, r1, t) * (1 + 0.12 * Math.sin(t * 17))), c, (x, y) => 0.82 + 0.25 * Math.sin(y * 14));
const wrap = (y, r, c = '#d8c49a', n = 3) => merge(Array.from({ length: n }, (_, i) => at(p(torus(r, r * 0.26, 6, 14), c), [0, y + i * r * 0.44, 0], [Math.PI / 2 + 0.12, 0, 0])));
const leaf = (len, w, c = LEAF, o = {}) => p(leafGeo({ len, w, seg: 10, cols: 6, cup: 0.12, droop: 0.12, curl: 0.05, ...o }), c, (x, y, z) => (Math.abs(x) < w * 0.05 ? 1.3 : 0.92 + 0.12 * Math.sin(z * 30 / len + Math.abs(x) * 18 / w)));
const M = {
  staff: (tip) => { const c = tip || '#6b3f22', bend = (y) => [Math.sin(y * 3.1) * 0.045 + Math.sin(y * 7.3) * 0.016, Math.cos(y * 4.2) * 0.03], L = [p(tube(Array.from({ length: 9 }, (_, i) => { const y = i / 8 * 1.9, q = bend(y); return [q[0], y, q[1]]; }), 1, 34, 9, (t) => lerp(0.05, 0.036, t) * (1 + 0.16 * Math.sin(t * 31) + (t > 0.95 ? -0.5 * (t - 0.95) / 0.05 : 0))), '#6b3f22', (x, y) => 0.8 + 0.3 * Math.sin(y * 19 + x * 30))]; const r = rng(7); for (let i = 0; i < 13; i++) { const y = 0.5 + i * 0.108, q = bend(y), a = i * 2.3, h = 0.13 + r() * 0.07; const g = p(cone(0.034, h, 7), tip || '#8a5530', (x, Y) => 0.8 + Y * 4); xf(g, [0, h / 2 + 0.02, 0]); xf(g, [0, 0, 0], [0, 0, -1.05]); xf(g, [q[0], y, q[1]], [0, a, 0]); L.push(g); } const q = bend(1.8); for (const [ax, h] of [[0.5, 0.26], [-0.55, 0.2]]) L.push(at(p(cone(0.03, h, 7), tip || '#7a4827').translate(0, h / 2, 0), [q[0], 1.8, q[1]], [0, 0, ax])); L.push(wrap(0.74, 0.06, '#c7a872', 4)); return merge(L); },
  hammer: (c = '#a9aaa8') => merge([twigRod(1.0, 0.05, 0.05, 0.03, '#a8733e'), at(p(sdfGeo((x, y, z) => S.box(x, y, z, 0, 0, 0, 0.3 - Math.abs(y) * 0.1, 0.17, 0.155, 0.05) + 0.012 * Math.sin(x * 22) * Math.sin(y * 19 + z * 17), [-0.36, -0.22, -0.21], [0.36, 0.22, 0.21], 0.028), c, (x, y) => 0.8 + y * 0.9 + 0.12 * Math.sin(x * 14 + y * 9)), [0, 1.0, 0]), ...[-0.78, 0.78].map((r) => at(p(box(0.075, 0.5, 0.36, 0.03), '#d3a65e', (x, y) => 0.86 + 0.16 * Math.sin(y * 70)), [0, 1.0, 0], [0, 0, r])), wrap(0.76, 0.064, '#d3a65e', 3)]),
  axe: (c = '#c7ccd2') => merge([twigRod(1.15, 0.04, 0.045), p(sdfGeo((x, y, z) => { const w = 0.16 + Math.max(0, x) * 0.5; return Math.max(Math.abs(y) - w, Math.abs(z) - 0.045 * (1 - Math.max(0, x - 0.08) / 0.36), x - 0.36 + y * y * 1.1, -x - 0.1) * 0.7; }, [-0.14, -0.42, -0.08], [0.42, 0.42, 0.08], 0.025), c).translate(0.02, 1.0, 0), wrap(0.92, 0.056)]),
  shovel: (c = '#d6d0c0') => merge([twigRod(1.2, 0.04, 0.045), at(p(sdfGeo((x, y, z) => Math.max(S.ell(x, y, z, 0, 0, 0, 0.17, 0.27, 0.07), -S.ell(x, y, z, 0, 0.05, 0.07, 0.15, 0.27, 0.07)), [-0.2, -0.3, -0.1], [0.2, 0.3, 0.1], 0.024), c), [0, 1.38, 0]), wrap(1.12, 0.056)]),
  rope: () => merge([...Array.from({ length: 5 }, (_, i) => at(p(torus(0.3 + 0.015 * Math.sin(i * 2), 0.055, 8, 30), '#dcc590', (x, y) => 0.84 + 0.16 * Math.sin(Math.atan2(y, x) * 34)), [0.02 * Math.sin(i * 3), i * 0.085, 0.02 * Math.cos(i * 4)], [Math.PI / 2 + 0.05 * Math.sin(i), 0, 0])), p(tube([[0.3, 0.3, 0], [0.42, 0.36, 0.08], [0.4, 0.16, 0.2], [0.48, 0.0, 0.24]], 0.05, 14, 7), '#cdb47c')]),
  lantern: () => { const B = '#6b4a2a', G = '#8a6538'; return merge([p(lathe([[0.001, 0], [0.24, 0], [0.25, 0.05], [0.2, 0.09], [0.19, 0.14], [0.001, 0.14]], 22), B), p(lathe([[0.13, 0.14], [0.185, 0.22], [0.185, 0.42], [0.13, 0.5]], 20), '#ffd76a'), p(lathe([[0.2, 0.49], [0.22, 0.52], [0.18, 0.58], [0.1, 0.66], [0.09, 0.72], [0.12, 0.74], [0.05, 0.8], [0.001, 0.8]], 22), B), ...[0, 1, 2, 3].map((i) => at(p(cyl(0.02, 0.02, 0.4, 7), G), [Math.cos(i * 1.57 + 0.78) * 0.205, 0.31, Math.sin(i * 1.57 + 0.78) * 0.205])), ...[0.2, 0.44].map((y) => at(p(torus(0.2, 0.014, 6, 24), G), [0, y, 0], [Math.PI / 2, 0, 0])), at(p(torus(0.13, 0.02, 7, 20, Math.PI), G), [0, 0.78, 0])]); },
  glider: () => { const g = p(leafGeo({ len: 3.1, w: 1.15, seg: 14, cols: 10, cup: -0.34, droop: 0, shape: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t * 0.97 + 0.015, 0.85)), 0.6) }), LEAF, (x, y, z) => (Math.abs(x) < 0.05 ? 1.45 : Math.abs(((z * 2.4 + Math.abs(x) * 1.7) % 1) - 0.5) > 0.45 ? 1.25 : 0.95)); at(g, [0, 0, -1.55]); return merge([at(g, [0, 1.25, 0]), p(tube([[0, 1.18, -1.4], [0, 1.24, 0], [0, 1.1, 1.4]], 0.035, 12, 6), '#93b84a'), p(tube([[0, 1.2, 0], [0, 0, 0]], 0.026, 3, 6), '#8a5c34'), ...[-1, 1].flatMap((s) => [-0.8, 0.8].map((z) => p(tube([[s * 0.72, 0.98, z], [s * 0.2, 0.02, 0]], 0.022, 3, 5), '#9a6a3c'))), at(p(cyl(0.03, 0.03, 0.56, 8), W1), [0, 0, 0], [0, 0, Math.PI / 2])]); },
  bow: () => merge([twigRod(1, 0.05, 0.05)]),
  fiber: () => merge(Array.from({ length: 9 }, (_, i) => at(p(leafGeo({ len: 0.95, w: 0.045, seg: 6, cols: 2, droop: 0.12 + (i % 3) * 0.05 }), i % 2 ? '#8cc43a' : '#6aa82a'), [(i - 4) * 0.045, 0.05 + (i % 3) * 0.03, -0.45], [0, (i - 4) * 0.05, 0])).concat(at(wrap(0, 0.16, '#cdb47c', 2), [0, 0.08, -0.05], [Math.PI / 2, 0, 0]))),
  wood: () => merge([0, 1, 2].map((i) => at(p(cyl(0.1, 0.11, 0.95, 12), i === 1 ? W1 : '#8a5c34', (x, y, z) => (Math.abs(y) > 0.46 ? 1.45 : 0.85 + 0.2 * Math.sin(Math.atan2(z, x) * 7))), [(i - 1) * 0.2 * (i === 1 ? 0 : 1), i === 1 ? 0.27 : 0.1, 0], [Math.PI / 2, 0, (i - 1) * 0.06]))),
  stone: (c = STONE) => merge([at(p(rockGeo(3, 3), c), [-0.14, 0.18, 0], [0, 1, 0], 0.32), at(p(rockGeo(7, 3), c, () => 0.86), [0.24, 0.12, 0.1], [0, 0, 0], 0.2)]),
  chip: (c) => merge([at(p(rockGeo(5, 1), c), [0, 0.2, 0], [0, 0, 0.3], [0.36, 0.3, 0.22]), at(p(rockGeo(9, 1), c, () => 0.8), [0.3, 0.1, 0.15], [0, 0, 0], 0.16)]),
  blob: (c, s = 1) => at(p(ball(0.34, 20, 14), c), [0, 0.32, 0], [0, 0, 0], [1, s, 1]),
  drop: (c) => p(lathe([[0.001, 0], [0.2, 0.03], [0.32, 0.17], [0.31, 0.32], [0.18, 0.52], [0.06, 0.7], [0.001, 0.8]], 24), c),
  seed: (c = '#d9a850') => p(sdfGeo((x, y, z) => S.ell(x, y, z, 0, 0.3, 0, 0.2 * (1 - y * 0.35 + 0.1), 0.36, 0.13), [-0.3, -0.1, -0.2], [0.3, 0.72, 0.2], 0.03), c, (x, y) => (Math.sin(x * 40) > 0.6 ? 0.7 : 1)),
  berry: (c = '#d8322c') => merge([at(p(ball(0.3, 20, 14), c), [0, 0.3, 0]), at(leaf(0.24, 0.1), [0, 0.58, 0], [0.2, 0, 0]), at(leaf(0.24, 0.1), [0, 0.58, 0], [0.2, 2.2, 0]), at(leaf(0.24, 0.1), [0, 0.58, 0], [0.2, 4.2, 0])]),
  shroom: (c = '#c98a4e') => merge([p(lathe([[0.001, 0], [0.1, 0], [0.08, 0.3], [0.1, 0.42]], 14), '#f4e8d2'), p(lathe([[0.1, 0.4], [0.34, 0.38], [0.36, 0.44], [0.26, 0.6], [0.12, 0.68], [0.001, 0.7]], 22), c)]),
  puffseed: () => merge([p(cyl(0.02, 0.012, 0.7, 6).translate(0, 0.38, 0), '#b89a5a'), at(p(ball(0.05, 8, 6), '#7a5a2a'), [0, 0.02, 0], [0, 0, 0], [1, 2, 1]), ...Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU; return p(tube([[0, 0.72, 0], [Math.cos(a) * 0.2, 0.86, Math.sin(a) * 0.2], [Math.cos(a) * 0.42, 0.93, Math.sin(a) * 0.42]], 0.009, 3, 4), '#ffffff'); })]),
  boom: () => merge([at(p(ball(0.3, 20, 14), '#b8442c'), [0, 0.3, 0], [0, 0, 0], [1, 1.1, 1]), at(p(torus(0.3, 0.035, 6, 22), '#f0c040'), [0, 0.32, 0], [Math.PI / 2, 0, 0]), at(p(cyl(0.2, 0.24, 0.14, 12), W2), [0, 0.6, 0]), p(tube([[0, 0.66, 0], [0.05, 0.8, 0.02], [0.17, 0.88, 0.05]], 0.022, 8, 5), '#efe2c0')]),
  silk: () => merge([at(p(ball(0.3, 20, 14), '#f2f2f8', (x, y) => 0.88 + 0.12 * Math.sin(y * 46 + x * 18)), [0, 0.3, 0]), p(tube([[0.28, 0.24, 0], [0.42, 0.1, 0.12], [0.3, 0.02, 0.3], [0.5, 0.02, 0.36]], 0.018, 12, 5), '#ffffff')]),
  crystal: (c = '#6fe0f4') => merge([[0, 0, 0, 0.75], [0.2, 0.05, -0.4, 0.5], [-0.18, 0.08, 0.42, 0.46]].map(([x, z, r, h]) => at(p(lathe([[0.001, -0.02], [h * 0.17, 0.05], [h * 0.16, h * 0.72], [0.001, h]], 6).toNonIndexed(), c, (X, y) => 0.65 + y * 0.6), [x, 0, z], [0, 0, r]))),
  plate: (c) => p(sdfGeo((x, y, z) => Math.max(S.ell(x, y, z, 0, 0, 0, 0.4, 0.3, 0.46), -S.ell(x, y, z, 0, -0.07, 0, 0.38, 0.28, 0.44), -y), [-0.44, -0.02, -0.5], [0.44, 0.34, 0.5], 0.036), c),
  scrap: () => merge([at(p(box(0.6, 0.05, 0.4, 0.02), '#aeb7bc'), [0, 0.08, 0], [0.1, 0.4, 0.1]), at(p(cyl(0.18, 0.18, 0.06, 6), '#c9a24a'), [0.1, 0.2, 0.05], [0.3, 0, 0.2]), at(p(torus(0.13, 0.03, 6, 14), '#d8322c'), [-0.18, 0.18, 0.1], [1.2, 0, 0])]),
  jar: (c, lid = W1) => merge([p(lathe([[0.001, 0], [0.24, 0], [0.28, 0.06], [0.28, 0.4], [0.2, 0.5], [0.2, 0.56]], 22), c), p(lathe([[0.23, 0.54], [0.23, 0.62], [0.001, 0.64]], 18), lid)]),
  petal: () => merge(['#f26a9a', '#ffd23a', '#f4f0ff'].map((c, i) => at(p(leafGeo({ len: 0.6, w: 0.2, seg: 6, cols: 5, cup: 0.3, droop: 0.15 }), c), [(i - 1) * 0.12, 0.05 + i * 0.07, -0.25], [0, (i - 1) * 0.7, 0]))),
  soup: () => merge([p(lathe([[0.001, 0], [0.2, 0], [0.36, 0.2], [0.38, 0.28], [0.33, 0.28], [0.3, 0.2]], 24), W2), at(p(cyl(0.32, 0.32, 0.02, 22), '#d98a3a'), [0, 0.24, 0]), at(p(ball(0.08, 10, 8), LEAF), [0.1, 0.27, 0.05]), at(p(ball(0.09, 10, 8), '#d8322c'), [-0.1, 0.27, -0.06])]),
  bread: () => at(p(ball(0.34, 20, 14), '#d9a052', (x, y) => (Math.abs(Math.sin(x * 11)) < 0.25 && y > 0.12 ? 1.35 : 0.95)), [0, 0.2, 0], [0, 0, 0], [1.3, 0.62, 0.8]),
  boots: () => merge([-1, 1].map((s) => at(p(sdfGeo((x, y, z) => smin(S.cap(x, y, z, 0, 0.1, 0, 0, 0.42, 0, 0.13, 0.15), S.ell(x, y, z, 0, 0.09, 0.12, 0.13, 0.1, 0.22), 0.06), [-0.2, -0.04, -0.2], [0.2, 0.62, 0.38], 0.03), '#6fb52c', (x, y) => (y > 0.46 ? [0.75, 0.6, 0.2] : y < 0.04 ? [0.2, 0.12, 0.05] : [0.16, 0.46, 0.03])), [s * 0.19, 0, 0], [0, s * 0.15, 0]))),
  helm: () => merge([p(lathe([[0.36, 0], [0.38, 0.06], [0.34, 0.24], [0.2, 0.38], [0.001, 0.42]], 24), '#8a5a30', (x, y, z) => 0.8 + 0.25 * Math.sin(Math.atan2(z, x) * 16 + y * 30)), at(p(cyl(0.02, 0.035, 0.2, 7), W2), [0, 0.5, 0], [0, 0, 0.2])]),
  vest: () => p(sdfGeo((x, y, z) => Math.max(S.ell(x, y, z, 0, 0.3, 0, 0.34, 0.38, 0.24), -S.ell(x, y, z, 0, 0.3, 0, 0.29, 0.5, 0.19), y - 0.58), [-0.38, -0.1, -0.28], [0.38, 0.62, 0.28], 0.035), '#8a3a1c', (x, y) => 0.75 + 0.35 * Math.abs(Math.sin(y * 13))),
  mask: () => merge([at(p(ball(0.32, 22, 16), '#a8e4f4'), [0, 0.32, 0]), at(p(torus(0.3, 0.045, 8, 26), '#3f8f8a'), [0, 0.16, 0], [Math.PI / 2, 0, 0]), p(tube([[0.28, 0.2, 0], [0.44, 0.3, 0], [0.42, 0.66, 0]], 0.045, 10, 7), '#e8b030')]),
  golden: () => p(lathe([[0.001, 0], [0.2, 0.03], [0.32, 0.17], [0.31, 0.32], [0.18, 0.52], [0.06, 0.7], [0.001, 0.8]], 24), '#ffd23a'),
  whistle: () => merge([at(p(cyl(0.12, 0.14, 0.5, 14), '#e2c88a'), [0, 0.3, 0], [0, 0, 1.2]), at(p(ball(0.16, 14, 10), '#c98a4a'), [0.2, 0.2, 0])]),
};
export const MODELS = M;
// --- blocks: weak to strong ----------------------------------------------------------------------
// hp: hits to break, by: the tool that suits it, tough: 0 any blast, 1 only close up, 2 only when touching, 3 never
export const BLOCKS = [null,
  { id: 'b_grass', n: 'Grass Block', tier: 1, hp: 1, by: 'chop', snd: 'chop', step: 'leaf', c: '#a3a84a', tough: 0, d: 'Bundled grass. Quick to make, but anything can bite through it.' },
  { id: 'b_mud', n: 'Mud Block', tier: 2, hp: 2, by: 'mine', snd: 'dig', step: 'soil', c: '#7a4f30', tough: 0, d: 'Packed clay and straw. A little better than grass.' },
  { id: 'b_wood', n: 'Twig Block', tier: 3, hp: 4, by: 'chop', snd: 'chop', step: 'wood', c: '#a9743f', tough: 0, d: 'Stacked twigs. A proper wall for a first house.' },
  { id: 'b_brick', n: 'Brick Block', tier: 4, hp: 7, by: 'mine', snd: 'mine', step: 'stone', c: '#b4573a', tough: 1, d: 'Fired clay. Shrugs off all but the closest blast.' },
  { id: 'b_stone', n: 'Stone Block', tier: 5, hp: 13, by: 'mine', snd: 'mine', step: 'stone', c: '#9b978d', tough: 2, d: 'Cut stone. Takes angry bugs a long time to chew.' },
  { id: 'b_tin', n: 'Tin Block', tier: 6, hp: 24, by: 'mine', snd: 'mine', step: 'stone', c: '#aeb9c0', tough: 3, d: 'Riveted human metal. No bug or Pop Nut can break it.' },
  { id: 'b_crystal', n: 'Crystal Block', tier: 7, hp: 42, by: 'mine', snd: 'crystal', step: 'stone', c: '#58d2ec', tough: 3, d: 'The strongest there is. Glows after dark.' },
  { id: 'b_petal', n: 'Petal Block', tier: 1, hp: 1, by: 'chop', snd: 'chop', step: 'leaf', c: '#f08fb4', tough: 0, bounce: 1, d: 'Soft and pretty. You bounce on it.' },
  { id: 'b_glass', n: 'Amber Window', tier: 3, hp: 2, by: 'any', snd: 'crystal', step: 'wood', c: '#f0a93a', tough: 0, d: 'Hardened sap in a twig frame. Lets the light in.' },
  { id: 'b_glow', n: 'Glow Block', tier: 3, hp: 3, by: 'any', snd: 'crystal', step: 'wood', c: '#ffcf6a', tough: 0, d: 'A lamp the size of a room. Never goes out.' },
  { id: 'b_door', n: 'Twig Door', tier: 3, hp: 4, by: 'chop', snd: 'chop', step: 'wood', c: '#8a5a30', tough: 0, d: 'Opens and shuts.' },
]; BLOCKS.forEach((b, i) => b && (b.i = i));
const hash = (a, b, c = 0) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.7) * 43758.5453; return v - Math.floor(v); }, near = (u, at, w) => Math.abs(u - at) < w;
const FACE = [null, // brightness across one face, for pictures and for the block in your hand
  (u, v, s) => (s !== 0 && (near(u, 0.27, 0.05) || near(u, 0.73, 0.05)) ? 0.5 : s === 0 ? 0.7 + 0.5 * hash(Math.floor(u * 14), Math.floor(v * 14)) : 0.72 + 0.55 * hash(Math.floor(v * 16), 3)),
  (u, v) => 0.8 + 0.35 * hash(Math.floor(u * 7), Math.floor(v * 7)),
  (u, v, s) => { const f = (v * 4) % 1; if (s === 0) { const r = Math.hypot((u * 4) % 1 - 0.5, f - 0.5); return r > 0.46 ? 0.3 : 1.05 + 0.35 * Math.sin(r * 40); } return f < 0.1 || f > 0.92 ? 0.35 : 0.7 + 0.6 * Math.sin(f * 3.1); },
  (u, v) => { const r = Math.floor(v * 4), x = u * 2 + (r % 2) * 0.5; return (v * 4) % 1 < 0.14 || x % 1 < 0.07 ? [0.55, 0.47, 0.38] : 0.75 + 0.5 * hash(Math.floor(x), r); },
  (u, v) => { const r = Math.floor(v * 2), c = r ? 0.38 : 0.62; return (v * 2) % 1 < 0.07 || near(u, c, 0.03) ? 0.4 : 0.8 + 0.3 * hash(r, u > c ? 1 : 0); },
  (u, v) => { const m = Math.min(u, v, 1 - u, 1 - v); return near(m, 0.15, 0.02) ? 0.45 : Math.hypot(Math.min(u, 1 - u) - 0.08, Math.min(v, 1 - v) - 0.08) < 0.05 ? 1.7 : 0.85 + 0.35 * v; },
  (u, v) => { const x = u - 0.5, y = v - 0.5; return Math.abs(x) > Math.abs(y) ? (x > 0 ? 0.6 : 1.15) : y > 0 ? 1.7 : 0.8; },
  (u, v) => { const r = Math.floor(v * 3), x = u * 3 + (r % 2) * 0.5; return 0.75 + 0.5 * Math.min(1, Math.hypot(x % 1 - 0.5, (v * 3) % 1 - 1) * 1.1); },
  (u, v) => (Math.min(u, v, 1 - u, 1 - v) < 0.14 ? [0.24, 0.12, 0.045] : 1.05 + 0.7 * (near(u - v, 0.1, 0.06) ? 1 : 0)),
  (u, v) => { const m = Math.min(u, v, 1 - u, 1 - v); return m < 0.13 || near(u, 0.5, 0.025) || near(v, 0.5, 0.025) ? [0.2, 0.1, 0.04] : [1.5, 1.05 - Math.hypot(u - 0.5, v - 0.5) * 0.7, 0.35]; },
];
function cubeGeo(t) {
  if (BLOCKS[t].id === 'b_door') return merge([...[0, 1, 2, 3].map((i) => at(p(box(0.235, 1, 0.12, 0.03), i % 2 ? W1 : '#8a5a30', (x, y) => 0.85 + 0.2 * Math.sin(y * 13 + i)), [(i - 1.5) * 0.245, 0.5, 0])), ...[0.2, 0.8].map((y) => at(p(box(0.98, 0.1, 0.17, 0.02), W2), [0, y, 0])), at(p(ball(0.055, 12, 8), '#e6b84f'), [0.34, 0.5, 0.1])]);
  const g = new THREE.BoxGeometry(1, 1, 1, 16, 16, 16), P = g.attributes.position, N = g.attributes.normal, S = [0, 1].map(() => 0.5 - 0.07), f = FACE[t], face = []; for (let i = 0; i < P.count; i++) { const q = [P.getX(i), P.getY(i), P.getZ(i)], n = [N.getX(i), N.getY(i), N.getZ(i)], a = n.findIndex((v) => Math.abs(v) > 0.5); face.push([a === 0 ? q[2] + 0.5 : q[0] + 0.5, a === 1 ? q[2] + 0.5 : q[1] + 0.5, a]); const c = q.map((v) => Math.max(-S[0], Math.min(S[0], v))), d = q.map((v, k) => v - c[k]), l = Math.hypot(...d) || 1; P.setXYZ(i, ...c.map((v, k) => v + d[k] / l * 0.07)); N.setXYZ(i, ...d.map((v) => v / l)); }
  return p(g, BLOCKS[t].c, (x, y, z, i) => { const [u, v, a] = face[i]; return f(u, v, a); }).translate(0, 0.5, 0);
}
// k: tool | mat | food | gear | misc
export const ITEMS = {
  staff: { n: 'Thorn Staff', k: 'tool', d: 'Swing it at blades, bugs and trouble. Hold block to parry.', m: M.staff, dmg: 3, chop: 2, mine: 0.6 },
  hammer1: { n: 'Twig Hammer', k: 'tool', fam: 'hammer', tier: 1, d: 'Better than bare hands on stone, but only just. Make a stone one soon.', m: () => M.hammer('#9a6a3c'), dmg: 1.6, chop: 0.7, mine: 1.2, spd: 1.9 },
  hammer: { n: 'Stone Hammer', k: 'tool', fam: 'hammer', tier: 2, d: 'A quick way through rock and brick. Hold to keep hitting.', m: () => M.hammer(), dmg: 2.4, chop: 0.8, mine: 2.2, spd: 2.0 },
  hammer3: { n: 'Tin Hammer', k: 'tool', fam: 'hammer', tier: 3, d: 'Twice the stone one. Makes short work of metal.', m: () => M.hammer('#c4d0d8'), dmg: 3.4, chop: 1.2, mine: 4.4, spd: 2.4 },
  hammer4: { n: 'Crystal Hammer', k: 'tool', fam: 'hammer', tier: 4, d: 'Nothing in the garden stands up to it.', m: () => M.hammer('#6fe0f4'), dmg: 5, chop: 2, mine: 8, spd: 2.9 },
  rope: { n: 'Silk Rope', k: 'tool', d: 'Aim at anything solid to string a zipline from where you stand.', m: M.rope },
  lantern: { n: 'Firefly Lantern', k: 'tool', d: 'Warm light for tunnels and moonless nights. Stays lit on your belt.', m: M.lantern },
  glider: { n: 'Leaf Parachute', k: 'tool', d: 'Press jump in mid-air to open it. Ride the wind.', m: M.glider },
  axe1: { n: 'Twig Axe', k: 'tool', fam: 'axe', tier: 1, d: 'Blunt, but it cuts grass and wood faster than hands.', m: () => M.axe('#a8733e'), dmg: 2.2, chop: 2.4, mine: 0.6 },
  axe: { n: 'Shard Axe', k: 'tool', fam: 'axe', tier: 2, d: 'Fells grass and flowers in a couple of swings.', m: () => M.axe(), dmg: 3.6, chop: 5, mine: 0.6 },
  axe3: { n: 'Tin Axe', k: 'tool', fam: 'axe', tier: 3, d: 'One swing for most plants, two for a plank.', m: () => M.axe('#dfe9ef'), dmg: 5, chop: 9, mine: 1, spd: 3 },
  axe4: { n: 'Crystal Axe', k: 'tool', fam: 'axe', tier: 4, d: 'So sharp it hums.', m: () => M.axe('#6fe0f4'), dmg: 7, chop: 15, mine: 1.4, spd: 3.3 },
  shovel1: { n: 'Twig Shovel', k: 'tool', fam: 'shovel', tier: 1, d: 'Two hits for each scoop of soil.', m: () => M.shovel('#a8733e'), dmg: 1.4, chop: 0.6, mine: 0.8, dig: 1.3 },
  shovel: { n: 'Shell Shovel', k: 'tool', fam: 'shovel', tier: 2, d: 'Digs real tunnels. Make an underground base wherever you like.', m: () => M.shovel(), dmg: 2, chop: 0.8, mine: 1, dig: 3 },
  shovel3: { n: 'Tin Shovel', k: 'tool', fam: 'shovel', tier: 3, d: 'Takes bigger scoops.', m: () => M.shovel('#c4d0d8'), dmg: 2.6, chop: 1, mine: 1.4, dig: 3, scoop: 2.9 },
  shovel4: { n: 'Crystal Shovel', k: 'tool', fam: 'shovel', tier: 4, d: 'Opens a cellar in a few scoops.', m: () => M.shovel('#6fe0f4'), dmg: 3.4, chop: 1.4, mine: 2, dig: 3, scoop: 3.6, spd: 3.2 },
  cstaff: { n: 'Crystal Staff', k: 'tool', d: 'Humming with cave light. Hits like a beetle.', m: () => M.staff('#6fe0f4'), dmg: 6.5, chop: 5, mine: 3 },
  whistle: { n: 'Acorn Whistle', k: 'tool', d: 'Calls your nearest friend, and your recruits, to your side.', m: M.whistle },
  boom: { n: 'Pop Nut', k: 'tool', d: 'Light it, throw it, run. Blows a hole in anything: rock, wood, walls or soil.', m: M.boom, stack: 20 },
  puffseed: { n: 'Dandelion Seed', k: 'tool', d: 'Use it to float. Gusts carry you far higher than a leaf can.', m: M.puffseed, stack: 9 },
  fiber: { n: 'Grass Fibre', k: 'mat', d: 'Cut from any blade of grass.', m: M.fiber },
  wood: { n: 'Twig Wood', k: 'mat', d: 'From fallen twigs, roots and stems.', m: M.wood },
  stone: { n: 'Stone Chips', k: 'mat', d: 'Break pebbles and boulders with a hammer.', m: M.stone },
  leaf: { n: 'Leaf Panel', k: 'mat', d: 'Clover, fern and dry leaves. Good roofing.', m: () => merge([at(leaf(0.9, 0.36), [0, 0.06, -0.45]), at(leaf(0.7, 0.28, '#8cc43a'), [0.1, 0.13, -0.3], [0, 0.6, 0])]) },
  petal: { n: 'Petals', k: 'mat', d: 'Soft and bright. For beds, banners and dye.', m: M.petal },
  silk: { n: 'Spider Silk', k: 'mat', d: 'From cocoons and webs in Spider Territory.', m: M.silk },
  sap: { n: 'Tree Sap', k: 'mat', d: 'Sticky glue from trunks and roots.', m: () => M.drop('#e08a1e') },
  chitin: { n: 'Chitin Plate', k: 'mat', d: 'Shed armour from insects.', m: () => M.plate('#8a3a1c') },
  clay: { n: 'Clay', k: 'mat', d: 'Dug from the ground.', m: () => M.chip('#b5703c') },
  crystal: { n: 'Cave Crystal', k: 'mat', d: 'Glows faintly. Grows far below the meadow.', m: () => M.crystal() },
  scrap: { n: 'Human Scrap', k: 'mat', d: 'Foil, tabs and screws from Garbage Land.', m: M.scrap },
  fluff: { n: 'Dandelion Fluff', k: 'mat', d: 'Light as nothing at all.', m: () => at(merge([M.blob('#ffffff', 0.8), at(M.blob('#f2f2f8', 0.8), [0.25, 0.02, 0.1], [0, 0, 0], 0.6)]), [-0.05, 0, 0]) },
  pearl: { n: 'Pond Pearl', k: 'mat', d: 'From the deep end.', m: () => M.blob('#f4ecff') },
  spore: { n: 'Glow Spore', k: 'mat', d: 'Shines softly for years.', m: () => M.blob('#5ff0d0', 0.9) },
  seed: { n: 'Seeds', k: 'food', d: 'Eat them, plant them, or give them to an ant.', m: () => M.seed(), food: 8 },
  berry: { n: 'Wild Berry', k: 'food', d: 'As big as your head. Juicy.', m: () => M.berry(), food: 22, water: 10 },
  shroom: { n: 'Mushroom Cap', k: 'food', d: 'Fine raw, better in soup.', m: () => M.shroom(), food: 14 },
  crumb: { n: 'Crumb', k: 'food', d: 'Humans drop feasts without noticing.', m: M.bread, food: 26 },
  dew: { n: 'Dew Flask', k: 'food', d: 'Fresh from the morning leaves.', m: () => M.jar('#8fdcf4'), water: 34 },
  nectar: { n: 'Nectar', k: 'food', d: 'Bees and butterflies trust whoever carries it.', m: () => M.jar('#ffb52e'), food: 12, water: 14, sta: 40 },
  honey: { n: 'Honey', k: 'food', d: 'Heals two hearts.', m: () => M.jar('#e08a12', '#f4e0a0'), food: 20, hp: 8 },
  soup: { n: 'Meadow Soup', k: 'food', d: 'Warm, filling, and heals a heart.', m: M.soup, food: 48, water: 22, hp: 4 },
  bread: { n: 'Seed Bread', k: 'food', d: 'Keeps you going all day.', m: M.bread, food: 60, hp: 2 },
  golden: { n: 'Golden Dewdrop', k: 'misc', d: 'One hides in every land. Drinking it makes you stronger for good.', m: M.golden },
  boots: { n: 'Grasshopper Boots', k: 'gear', slot: 'feet', d: 'Jump again in mid-air.', m: M.boots },
  helm: { n: 'Acorn Helmet', k: 'gear', slot: 'head', d: 'Takes a quarter off every hit.', m: M.helm, def: 0.25 },
  vest: { n: 'Chitin Vest', k: 'gear', slot: 'body', d: 'Takes a third off every hit.', m: M.vest, def: 0.33 },
  mask: { n: 'Bubble Mask', k: 'gear', slot: 'face', d: 'Breathe four times longer underwater.', m: M.mask },
};
for (const b of BLOCKS) if (b) ITEMS[b.id] = { n: b.n, k: 'block', cube: b.i, tier: b.tier, d: b.d, m: () => cubeGeo(b.i) };
// st: null = by hand, bench, kiln
export const RECIPES = [
  ['b_grass', 4, { fiber: 2 }, null], ['b_mud', 4, { clay: 2, fiber: 1 }, null], ['b_wood', 4, { wood: 2 }, null], ['b_brick', 4, { clay: 4 }, 'kiln'], ['b_stone', 4, { stone: 5 }, 'bench'], ['b_tin', 4, { scrap: 3, stone: 1 }, 'kiln'], ['b_crystal', 4, { crystal: 3, scrap: 1 }, 'kiln'], ['b_petal', 4, { petal: 2 }, null], ['b_glass', 4, { sap: 1, wood: 1 }, null], ['b_glow', 2, { spore: 1, wood: 1 }, null], ['b_door', 1, { wood: 2 }, null],
  ['hammer1', 1, { wood: 2, fiber: 2 }, null], ['axe1', 1, { wood: 2, fiber: 2 }, null], ['shovel1', 1, { wood: 2, fiber: 1 }, null], ['hammer3', 1, { wood: 2, scrap: 6 }, 'kiln'], ['axe3', 1, { wood: 2, scrap: 5 }, 'kiln'], ['shovel3', 1, { wood: 2, scrap: 5 }, 'kiln'], ['hammer4', 1, { hammer3: 1, crystal: 8 }, 'kiln'], ['axe4', 1, { axe3: 1, crystal: 7 }, 'kiln'], ['shovel4', 1, { shovel3: 1, crystal: 7 }, 'kiln'],
  ['rope', 1, { fiber: 6, silk: 1 }, null], ['dew', 1, { leaf: 1, sap: 1 }, null], ['puffseed', 2, { fluff: 3 }, null], ['boom', 3, { seed: 2, stone: 2, sap: 1 }, null], ['bread', 1, { seed: 4, dew: 1 }, 'fire'], ['soup', 1, { shroom: 2, berry: 1 }, 'fire'],
  ['axe', 1, { wood: 3, stone: 4, fiber: 3 }, 'bench'], ['shovel', 1, { wood: 3, chitin: 1, fiber: 3 }, 'bench'], ['whistle', 1, { wood: 2, sap: 1 }, 'bench'], ['staff', 1, { wood: 4, fiber: 2 }, 'bench'], ['hammer', 1, { wood: 2, stone: 4 }, 'bench'], ['lantern', 1, { wood: 2, spore: 2 }, 'bench'], ['glider', 1, { leaf: 6, fiber: 6 }, 'bench'],
  ['boots', 1, { chitin: 3, silk: 2, sap: 2 }, 'bench'], ['helm', 1, { wood: 4, sap: 2, fluff: 2 }, 'bench'], ['mask', 1, { sap: 3, scrap: 2, silk: 1 }, 'bench'], ['vest', 1, { chitin: 5, silk: 2 }, 'kiln'], ['cstaff', 1, { staff: 1, crystal: 6, scrap: 2 }, 'kiln'],
].map(([id, n, cost, st]) => ({ id, n, cost, st }));
