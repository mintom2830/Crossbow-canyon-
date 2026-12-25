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
  staff: (tip = '#d9a04a') => merge([twigRod(1.72, 0.045, 0.055), p(sdfGeo((x, y, z) => { const a = Math.max(0, Math.min(1, (y - 0.02) / 0.5)), cx = Math.sin(a * 2.7) * 0.17 - 0.02; return Math.max(Math.hypot(x - cx, z) - lerp(0.085, 0.012, a), y - 0.52, -y - 0.03) * 0.8; }, [-0.14, -0.06, -0.12], [0.34, 0.56, 0.12], 0.026), tip, (x, y) => 0.75 + y * 0.7).translate(0, 1.66, 0), wrap(1.52, 0.066), at(leaf(0.26, 0.09), [0.04, 1.56, 0], [0.5, 1.2, 0]), at(leaf(0.2, 0.07), [-0.04, 1.6, 0], [0.4, -1.5, 0])]),
  hammer: (c = STONE) => merge([twigRod(1.0, 0.042, 0.048), at(p(rockGeo(4, 3, 0.8), c, (x, y, z) => 0.86 + 0.2 * Math.sin(x * 5 + y * 7)), [0, 1.02, 0], [0, 0, 0], [0.33, 0.22, 0.2]), at(p(torus(0.13, 0.03, 6, 16), '#d8c49a'), [0, 1.02, 0], [0.2, 0.75, 0]), at(p(torus(0.13, 0.03, 6, 16), '#d8c49a'), [0, 1.02, 0], [-0.2, -0.75, 0]), wrap(0.82, 0.058)]),
  axe: (c = '#c7ccd2') => merge([twigRod(1.15, 0.04, 0.045), p(sdfGeo((x, y, z) => { const w = 0.16 + Math.max(0, x) * 0.5; return Math.max(Math.abs(y) - w, Math.abs(z) - 0.045 * (1 - Math.max(0, x - 0.08) / 0.36), x - 0.36 + y * y * 1.1, -x - 0.1) * 0.7; }, [-0.14, -0.42, -0.08], [0.42, 0.42, 0.08], 0.025), c).translate(0.02, 1.0, 0), wrap(0.92, 0.056)]),
  shovel: () => merge([twigRod(1.2, 0.04, 0.045), at(p(sdfGeo((x, y, z) => Math.max(S.ell(x, y, z, 0, 0, 0, 0.17, 0.27, 0.07), -S.ell(x, y, z, 0, 0.05, 0.07, 0.15, 0.27, 0.07)), [-0.2, -0.3, -0.1], [0.2, 0.3, 0.1], 0.024), '#d6d0c0'), [0, 1.38, 0]), wrap(1.12, 0.056)]),
  rope: () => merge([...Array.from({ length: 5 }, (_, i) => at(p(torus(0.3 + 0.015 * Math.sin(i * 2), 0.055, 8, 30), '#dcc590', (x, y) => 0.84 + 0.16 * Math.sin(Math.atan2(y, x) * 34)), [0.02 * Math.sin(i * 3), i * 0.085, 0.02 * Math.cos(i * 4)], [Math.PI / 2 + 0.05 * Math.sin(i), 0, 0])), p(tube([[0.3, 0.3, 0], [0.42, 0.36, 0.08], [0.4, 0.16, 0.2], [0.48, 0.0, 0.24]], 0.05, 14, 7), '#cdb47c')]),
  lantern: () => merge([p(lathe([[0.001, 0], [0.2, 0], [0.22, 0.04], [0.2, 0.08], [0.001, 0.08]], 18), W2), p(lathe([[0.15, 0.08], [0.19, 0.2], [0.19, 0.34], [0.14, 0.46]], 18), '#ffd15c'), p(lathe([[0.18, 0.45], [0.2, 0.5], [0.12, 0.6], [0.05, 0.64], [0.001, 0.65]], 18), W2), ...[0, 1, 2, 3].map((i) => at(p(cyl(0.018, 0.018, 0.4, 6), W2), [Math.cos(i * 1.57 + 0.7) * 0.195, 0.27, Math.sin(i * 1.57 + 0.7) * 0.195])), at(p(torus(0.12, 0.018, 6, 18, Math.PI), '#8a7a5a'), [0, 0.62, 0])]),
  glider: () => { const g = p(leafGeo({ len: 3.1, w: 1.15, seg: 14, cols: 10, cup: -0.34, droop: 0, shape: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t * 0.97 + 0.015, 0.85)), 0.6) }), LEAF, (x, y, z) => (Math.abs(x) < 0.05 ? 1.45 : Math.abs(((z * 2.4 + Math.abs(x) * 1.7) % 1) - 0.5) > 0.45 ? 1.25 : 0.95)); at(g, [0, 0, -1.55]); return merge([at(g, [0, 1.25, 0]), p(tube([[0, 1.18, -1.4], [0, 1.24, 0], [0, 1.1, 1.4]], 0.035, 12, 6), '#93b84a'), ...[-1, 1].flatMap((s) => [-0.8, 0.8].map((z) => p(tube([[s * 0.72, 0.98, z], [s * 0.2, 0.02, 0]], 0.014, 3, 4), '#dcc590'))), at(p(cyl(0.03, 0.03, 0.56, 8), W1), [0, 0, 0], [0, 0, Math.PI / 2])]); },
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
// k: tool | mat | food | gear | misc
export const ITEMS = {
  staff: { n: 'Thorn Staff', k: 'tool', d: 'Swing it at blades, bugs and trouble. Hold block to parry.', m: M.staff, dmg: 3, chop: 2, mine: 0.6 },
  hammer: { n: 'Stone Hammer', k: 'tool', d: 'Breaks rock. Opens the build menu when you swing at nothing.', m: M.hammer, dmg: 2.4, chop: 0.8, mine: 2.2 },
  rope: { n: 'Silk Rope', k: 'tool', d: 'Aim at anything solid to string a zipline from where you stand.', m: M.rope },
  lantern: { n: 'Firefly Lantern', k: 'tool', d: 'Warm light for tunnels and moonless nights. Stays lit on your belt.', m: M.lantern },
  glider: { n: 'Leaf Parachute', k: 'tool', d: 'Press jump in mid-air to open it. Ride the wind.', m: M.glider },
  axe: { n: 'Shard Axe', k: 'tool', d: 'Fells grass and flowers in a couple of swings.', m: M.axe, dmg: 3.6, chop: 5, mine: 0.6 },
  shovel: { n: 'Shell Shovel', k: 'tool', d: 'Digs real tunnels. Make an underground base wherever you like.', m: M.shovel, dmg: 2, chop: 0.8, mine: 1 },
  cstaff: { n: 'Crystal Staff', k: 'tool', d: 'Humming with cave light. Hits like a beetle.', m: () => M.staff('#6fe0f4'), dmg: 6.5, chop: 5, mine: 3 },
  whistle: { n: 'Acorn Whistle', k: 'tool', d: 'Calls your nearest friend, and your recruits, to your side.', m: M.whistle },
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
// st: null = by hand, bench, kiln
export const RECIPES = [
  ['rope', 1, { fiber: 6, silk: 1 }, null], ['dew', 1, { leaf: 1, sap: 1 }, null], ['puffseed', 2, { fluff: 3 }, null], ['bread', 1, { seed: 4, dew: 1 }, 'fire'], ['soup', 1, { shroom: 2, berry: 1 }, 'fire'],
  ['axe', 1, { wood: 3, stone: 4, fiber: 3 }, 'bench'], ['shovel', 1, { wood: 3, chitin: 1, fiber: 3 }, 'bench'], ['whistle', 1, { wood: 2, sap: 1 }, 'bench'], ['staff', 1, { wood: 4, fiber: 2 }, 'bench'], ['hammer', 1, { wood: 2, stone: 4 }, 'bench'], ['lantern', 1, { wood: 2, spore: 2 }, 'bench'], ['glider', 1, { leaf: 6, fiber: 6 }, 'bench'],
  ['boots', 1, { chitin: 3, silk: 2, sap: 2 }, 'bench'], ['helm', 1, { wood: 4, sap: 2, fluff: 2 }, 'bench'], ['mask', 1, { sap: 3, scrap: 2, silk: 1 }, 'bench'], ['vest', 1, { chitin: 5, silk: 2 }, 'kiln'], ['cstaff', 1, { staff: 1, crystal: 6, scrap: 2 }, 'kiln'],
].map(([id, n, cost, st]) => ({ id, n, cost, st }));
