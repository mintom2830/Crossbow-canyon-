// Everything that can be held, eaten, worn, crafted or built.
import { THREE, merge, paint, xf, ball, box, cyl, cone, torus, tube, lathe, leafGeo, sdfGeo, S, petals, rockGeo } from './geo.js';
import { smin, TAU, lerp, rng } from './util.js';
import * as KIT from './gear.js';
import { BREAD } from './bread.js';
import { vestGeo } from './tiny.js';
import { berry as strawberry } from './clover.js';
import { rodPic, catchGeo, grilled } from './angling.js';

const W1 = '#9a6a3c', W2 = '#6d4526', LEAF = '#6db52e', STONE = '#9d9a92';
const p = (g, c, f) => paint(g, c, f), at = (g, a, r, s) => xf(g, a, r || [0, 0, 0], s || 1);
const vein = (c) => (x, y, z) => 1;
const twigRod = (h, r0, r1, bend = 0.06, c = W1) => p(tube([[0, 0, 0], [bend, h * 0.33, 0], [-bend * 0.6, h * 0.66, 0.02], [0, h, 0]], 1, 16, 9, (t) => lerp(r0, r1, t) * (1 + 0.12 * Math.sin(t * 17))), c, (x, y) => 0.82 + 0.25 * Math.sin(y * 14));
const wrap = (y, r, c = '#d8c49a', n = 3) => merge(Array.from({ length: n }, (_, i) => at(p(torus(r, r * 0.26, 6, 14), c), [0, y + i * r * 0.44, 0], [Math.PI / 2 + 0.12, 0, 0])));
const leaf = (len, w, c = LEAF, o = {}) => p(leafGeo({ len, w, seg: 10, cols: 6, cup: 0.12, droop: 0.12, curl: 0.05, ...o }), c, (x, y, z) => (Math.abs(x) < w * 0.05 ? 1.3 : 0.92 + 0.12 * Math.sin(z * 30 / len + Math.abs(x) * 18 / w)));
const M = {
  staff: KIT.spear,
  hammer: KIT.hammer,
  axe: KIT.axe,
  shovel: KIT.shovel,
  rope: KIT.ropeCoil,
  lantern: KIT.lantern,
  glider: KIT.glider,
  bow: () => KIT.bow(1), arrow: () => KIT.arrow(), pack: KIT.packIcon, cap: KIT.capIcon, shield: KIT.shield,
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
  vest: () => vestGeo(),
  mask: () => merge([at(p(ball(0.32, 22, 16), '#a8e4f4'), [0, 0.32, 0]), at(p(torus(0.3, 0.045, 8, 26), '#3f8f8a'), [0, 0.16, 0], [Math.PI / 2, 0, 0]), p(tube([[0.28, 0.2, 0], [0.44, 0.3, 0], [0.42, 0.66, 0]], 0.045, 10, 7), '#e8b030')]),
  coin: () => merge([[-0.12, 0.06, 0.02, 0], [0.13, 0.13, 0.05, 0.25], [-0.02, 0.3, 0.0, 1.35]].map(([x, y, z, r], i) => { const l = [p(cyl(0.3, 0.3, 0.07, 26), '#f0b429'), at(p(torus(0.29, 0.03, 7, 28), '#ffd05a'), [0, 0.03, 0], [Math.PI / 2, 0, 0]), ...[0, 1, 2, 3].map((k) => at(p(ball(0.075, 10, 7), '#ffdf7e'), [Math.cos(k * 1.571 + 0.78) * 0.09, 0.04, Math.sin(k * 1.571 + 0.78) * 0.09], [0, 0, 0], [1, 0.35, 1]))]; return at(merge(l), [x, y, z], [r, i * 0.5, i === 2 ? 0.1 : 0], i === 2 ? 0.95 : 0.9); })),
  salve: () => merge([p(lathe([[0.001, 0], [0.33, 0], [0.36, 0.04], [0.36, 0.22], [0.001, 0.22]], 28), '#e8d9b4'), p(lathe([[0.37, 0.2], [0.38, 0.22], [0.38, 0.34], [0.34, 0.38], [0.001, 0.39]], 28), '#5fae74'), at(p(torus(0.38, 0.018, 6, 30), '#e8b23a'), [0, 0.21, 0], [Math.PI / 2, 0, 0]), ...[0, 1, 2, 3].map((k) => at(p(ball(0.1, 12, 8), '#c4f0cd'), [Math.cos(k * 1.571 + 0.78) * 0.11, 0.39, Math.sin(k * 1.571 + 0.78) * 0.11], [0, 0, 0], [1, 0.3, 1]))]),
  tonic: () => merge([p(lathe([[0.001, 0], [0.22, 0], [0.26, 0.05], [0.26, 0.34], [0.09, 0.5], [0.085, 0.66], [0.11, 0.68], [0.11, 0.71], [0.001, 0.71]], 24), '#7ee0b4', (x, y) => (y > 0.4 ? 1.12 : 0.85 + y * 0.5)), at(p(cyl(0.075, 0.06, 0.14, 12), '#b98048'), [0, 0.76, 0]), at(p(torus(0.09, 0.02, 6, 18), '#e8b23a'), [0, 0.52, 0], [Math.PI / 2, 0, 0]), at(leaf(0.26, 0.11, '#4fae58'), [0.05, 0.56, 0.06], [0.3, 0.5, 0]), at(leaf(0.24, 0.1, '#6cc36a'), [-0.05, 0.56, 0.06], [0.3, -0.5, 0])]),
  golden: () => p(lathe([[0.001, 0], [0.2, 0.03], [0.32, 0.17], [0.31, 0.32], [0.18, 0.52], [0.06, 0.7], [0.001, 0.8]], 24), '#ffd23a'),
  whistle: () => merge([at(p(cyl(0.12, 0.14, 0.5, 14), '#e2c88a'), [0, 0.3, 0], [0, 0, 1.2]), at(p(ball(0.16, 14, 10), '#c98a4a'), [0.2, 0.2, 0])]),
};
export const MODELS = M;
// what you hang from on a zipline: a wheel on the line, a twig yoke above the cap, a loop of cord for each hand
export const zipBar = () => merge([at(p(torus(0.075, 0.024, 7, 18), '#d8a24a'), [0, 0.535, 0], [0, Math.PI / 2, 0]), p(tube([[0.034, 0.535, 0], [0.036, 0.47, 0], [0, 0.44, 0]], 0.013, 6, 6), W2), p(tube([[-0.034, 0.535, 0], [-0.036, 0.47, 0], [0, 0.44, 0]], 0.013, 6, 6), W2), p(tube([[-0.33, 0.42, 0], [-0.12, 0.45, 0], [0.12, 0.45, 0], [0.33, 0.42, 0]], 0.026, 12, 7), W1), ...[-1, 1].flatMap((s) => [p(tube([[s * 0.28, 0.43, 0], [s * 0.285, 0.2, 0.012], [s * 0.28, 0, 0]], 0.0125, 8, 6), '#d8c49a'), at(p(cyl(0.022, 0.022, 0.15, 8), W1), [s * 0.28, 0, 0], [0, 0, Math.PI / 2])])]);
// --- blocks: weak to strong ----------------------------------------------------------------------
// hp: hits to break, by: the tool that suits it, tough: 0 any blast, 1 only close up, 2 only when touching, 3 never
// k: tool | mat | food | gear | misc
export const ITEMS = {
  staff: { n: 'Thorn Spear', k: 'tool', d: 'Swing it at blades, bugs and trouble. Hold block to parry.', m: M.staff, dmg: 3, chop: 2, mine: 0.6 },
  hammer1: { n: 'Twig Hammer', k: 'tool', fam: 'hammer', tier: 1, d: 'Better than bare hands on stone, but only just. Make a stone one soon.', m: () => M.hammer('#b57a42'), dmg: 1.6, chop: 0.7, mine: 1.2, spd: 1.9 },
  hammer: { n: 'Stone Hammer', k: 'tool', fam: 'hammer', tier: 2, d: 'A quick way through rock and brick. Hold to keep hitting.', m: () => M.hammer(), dmg: 2.4, chop: 0.8, mine: 2.2, spd: 2.0 },
  hammer3: { n: 'Tin Hammer', k: 'tool', fam: 'hammer', tier: 3, d: 'Twice the stone one. Makes short work of metal.', m: () => M.hammer('#d3dde4'), dmg: 3.4, chop: 1.2, mine: 4.4, spd: 2.4 },
  hammer4: { n: 'Crystal Hammer', k: 'tool', fam: 'hammer', tier: 4, d: 'Nothing in the garden stands up to it.', m: () => M.hammer('#6fe0f4'), dmg: 5, chop: 2, mine: 8, spd: 2.9 },
  rope: { n: 'Golden Rope', k: 'tool', d: 'Aim at anything solid to string a zipline from where you stand.', m: M.rope },
  lantern: { n: 'Firefly Lantern', k: 'tool', d: 'Warm light for tunnels and moonless nights. Stays lit on your belt.', m: M.lantern },
  glider: { n: 'Leaf Glider', k: 'tool', d: 'Press jump in mid-air to open it. Ride the wind.', m: M.glider },
  axe1: { n: 'Twig Axe', k: 'tool', fam: 'axe', tier: 1, d: 'Blunt, but it cuts grass and wood faster than hands.', m: () => M.axe('#b57a42'), dmg: 2.2, chop: 2.4, mine: 0.6 },
  axe: { n: 'Stone Axe', k: 'tool', fam: 'axe', tier: 2, d: 'Fells grass and flowers in a couple of swings.', m: () => M.axe(), dmg: 3.6, chop: 5, mine: 0.6 },
  axe3: { n: 'Tin Axe', k: 'tool', fam: 'axe', tier: 3, d: 'One swing for most plants, two for a plank.', m: () => M.axe('#e2ebf0'), dmg: 5, chop: 9, mine: 1, spd: 3 },
  axe4: { n: 'Crystal Axe', k: 'tool', fam: 'axe', tier: 4, d: 'So sharp it hums.', m: () => M.axe('#6fe0f4'), dmg: 7, chop: 15, mine: 1.4, spd: 3.3 },
  shovel1: { n: 'Twig Shovel', k: 'tool', fam: 'shovel', tier: 1, d: 'Two hits for each scoop of soil.', m: () => M.shovel('#a8733e'), dmg: 1.4, chop: 0.6, mine: 0.8, dig: 1.3 },
  shovel: { n: 'Shell Shovel', k: 'tool', fam: 'shovel', tier: 2, d: 'Digs real tunnels. Make an underground base wherever you like.', m: () => M.shovel(), dmg: 2, chop: 0.8, mine: 1, dig: 3 },
  shovel3: { n: 'Tin Shovel', k: 'tool', fam: 'shovel', tier: 3, d: 'Takes bigger scoops.', m: () => M.shovel('#c4d0d8'), dmg: 2.6, chop: 1, mine: 1.4, dig: 3, scoop: 2.9 },
  shovel4: { n: 'Crystal Shovel', k: 'tool', fam: 'shovel', tier: 4, d: 'Opens a cellar in a few scoops.', m: () => M.shovel('#6fe0f4'), dmg: 3.4, chop: 1.4, mine: 2, dig: 3, scoop: 3.6, spd: 3.2 },
  cstaff: { n: 'Crystal Spear', k: 'tool', d: 'Humming with cave light. Hits like a beetle.', m: () => M.staff('#6fe0f4'), dmg: 6.5, chop: 5, mine: 3 },
  bow: { n: 'Twig Bow', k: 'tool', d: 'Hold to draw, aim with the dot, let go to shoot. Needs arrows.', m: M.bow, dmg: 1 },
  rod: { n: 'Fishing Rod', k: 'tool', d: 'Point the dot at water and tap to cast. When the float goes right under, tap again.', m: () => rodPic() },
  whistle: { n: 'Acorn Whistle', k: 'tool', d: 'Calls your nearest friend, and your recruits, to your side.', m: M.whistle },
  boom: { n: 'Pop Nut', k: 'tool', d: 'Light it, throw it, run. Blows a hole in anything: rock, wood, walls or soil.', m: M.boom, stack: 20 },
  puffseed: { n: 'Dandelion Seed', k: 'tool', d: 'Use it to float. Gusts carry you far higher than a leaf can.', m: M.puffseed, stack: 9 },
  arrow: { n: 'Arrow', k: 'mat', d: 'For the bow. Walk over the ones that missed to pick them up.', m: M.arrow },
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
  straw: { n: 'Strawberry', k: 'food', d: 'Fresh from the field in Clover Town. Sweet, and good for a scraped knee.', m: () => at(strawberry(1), [0, 0.5, 0], [0, 0, 0], 0.48), food: 18, water: 14, hp: 1 },
  jam: { n: 'Strawberry Jam', k: 'food', d: 'The farmer\u2019s own. Heals two hearts and puts a spring in your step.', m: () => M.jar('#d5202a', '#f6e3b0'), food: 34, sta: 60, hp: 8 },
  shroom: { n: 'Mushroom Cap', k: 'food', d: 'Fine raw, better in soup.', m: () => M.shroom(), food: 14 },
  minnow: { n: 'River Minnow', k: 'food', d: 'Small and quick. Nicer grilled.', m: () => at(catchGeo('minnow'), [0, 0.3, 0], [0, 0, 0.2], 0.46), food: 12 },
  bream: { n: 'Silver Bream', k: 'food', d: 'A proper fish. Grill it at a campfire, or sell it at the General Store.', m: () => at(catchGeo('bream'), [0, 0.32, 0], [0, 0, 0.2], 0.54), food: 24 },
  goldfin: { n: 'Golden Fin', k: 'food', d: 'It bites at dusk and in the rain. The merchant pays a small fortune.', m: () => at(catchGeo('goldfin'), [0, 0.32, 0], [0, 0, 0.2], 0.54), food: 30, hp: 12 },
  fry: { n: 'Grilled Fish', k: 'food', d: 'Crispy skin, hot from the fire. Heals a heart.', m: () => grilled(), food: 60, hp: 4 },
  salve: { n: 'Clover Salve', k: 'food', d: 'The village doctor makes it. Heals four hearts at once.', m: M.salve, hp: 16 },
  tonic: { n: 'Mint Tonic', k: 'food', d: 'Cool and fizzy. Quenches your thirst and fills your stamina.', m: M.tonic, water: 40, sta: 100, hp: 2 },
  crumb: { n: 'Crumb', k: 'food', d: 'Humans drop feasts without noticing.', m: M.bread, food: 26 },
  dew: { n: 'Dew Flask', k: 'food', d: 'Fresh from the morning leaves.', m: () => M.jar('#8fdcf4'), water: 34 },
  nectar: { n: 'Nectar', k: 'food', d: 'Bees and butterflies trust whoever carries it.', m: () => M.jar('#ffb52e'), food: 12, water: 14, sta: 40 },
  honey: { n: 'Honey', k: 'food', d: 'Heals two hearts.', m: () => M.jar('#e08a12', '#f4e0a0'), food: 20, hp: 8 },
  soup: { n: 'Meadow Soup', k: 'food', d: 'Warm, filling, and heals a heart.', m: M.soup, food: 48, water: 22, hp: 4 },
  loaf: { n: 'Crusty Loaf', k: 'food', d: 'Baked in the village this morning. Fills you right up.', m: () => BREAD.loaf(), food: 70, hp: 2 },
  twirl: { n: 'Cinnamon Twirl', k: 'food', d: 'Sweet and sticky. Gives your legs plenty of go.', m: () => BREAD.twirl(), food: 34, sta: 60 },
  bun: { n: 'Seeded Bun', k: 'food', d: 'Soft inside, crunchy on top.', m: () => BREAD.bun(), food: 38 },
  croissant: { n: 'Croissant', k: 'food', d: 'A hundred buttery layers. Heals a heart.', m: () => BREAD.croissant(), food: 42, hp: 4 },
  bread: { n: 'Seed Bread', k: 'food', d: 'Keeps you going all day.', m: M.bread, food: 60, hp: 2 },
  coin: { n: 'Clover Coin', k: 'misc', d: 'Village money. The merchant in Clover Town takes it for anything in the store.', m: M.coin },
  golden: { n: 'Golden Dewdrop', k: 'misc', d: 'One hides in every land. Drinking it makes you stronger for good.', m: M.golden },
  boots: { n: 'Grasshopper Boots', k: 'gear', slot: 'feet', d: 'Jump again in mid-air.', m: M.boots },
  helm: { n: 'Acorn Helmet', k: 'gear', slot: 'head', d: 'Takes a quarter off every hit.', m: M.helm, def: 0.25 },
  vest: { n: 'Chitin Vest', k: 'gear', slot: 'body', d: 'Takes a third off every hit.', m: M.vest, def: 0.33 },
  cap: { n: 'Leaf Cap', k: 'gear', slot: 'head', d: 'Shade for hot days. You get hungry and thirsty a third slower.', m: M.cap },
  pack: { n: 'Explorer\u2019s Backpack', k: 'gear', slot: 'back', d: 'Room for more. You often bring home extra from whatever you break.', m: M.pack },
  shield: { n: 'Acorn Shield', k: 'gear', slot: 'arm', d: 'Hold block to raise it. It stops hits from the front and sides and barely tires you.', m: M.shield },
  mask: { n: 'Bubble Mask', k: 'gear', slot: 'face', d: 'Breathe four times longer underwater.', m: M.mask },
};
// st: null = by hand, bench, kiln
export const RECIPES = [
  ['hammer1', 1, { wood: 2, fiber: 2 }, null], ['axe1', 1, { wood: 2, fiber: 2 }, null], ['shovel1', 1, { wood: 2, fiber: 1 }, null], ['hammer3', 1, { wood: 2, scrap: 6 }, 'kiln'], ['axe3', 1, { wood: 2, scrap: 5 }, 'kiln'], ['shovel3', 1, { wood: 2, scrap: 5 }, 'kiln'], ['hammer4', 1, { hammer3: 1, crystal: 8 }, 'kiln'], ['axe4', 1, { axe3: 1, crystal: 7 }, 'kiln'], ['shovel4', 1, { shovel3: 1, crystal: 7 }, 'kiln'],
  ['rope', 1, { fiber: 6, silk: 1 }, null], ['arrow', 6, { wood: 1, stone: 1, leaf: 1 }, null], ['cap', 1, { leaf: 3, fiber: 4 }, null], ['dew', 1, { leaf: 1, sap: 1 }, null], ['puffseed', 2, { fluff: 3 }, null], ['boom', 3, { seed: 2, stone: 2, sap: 1 }, null], ['bread', 1, { seed: 4, dew: 1 }, 'fire'], ['soup', 1, { shroom: 2, berry: 1 }, 'fire'], ['fry', 2, { bream: 1, leaf: 1 }, 'fire'], ['rod', 1, { wood: 3, fiber: 4, silk: 1 }, 'bench'],
  ['axe', 1, { wood: 3, stone: 4, fiber: 3 }, 'bench'], ['shovel', 1, { wood: 3, chitin: 1, fiber: 3 }, 'bench'], ['whistle', 1, { wood: 2, sap: 1 }, 'bench'], ['staff', 1, { wood: 4, fiber: 2 }, 'bench'], ['hammer', 1, { wood: 2, stone: 4 }, 'bench'], ['lantern', 1, { wood: 2, spore: 2 }, 'bench'], ['glider', 1, { leaf: 6, fiber: 6 }, 'bench'],
  ['bow', 1, { wood: 4, fiber: 6 }, 'bench'], ['shield', 1, { wood: 5, sap: 2, scrap: 1 }, 'bench'], ['pack', 1, { leaf: 4, fiber: 10, sap: 2 }, 'bench'], ['boots', 1, { chitin: 3, silk: 2, sap: 2 }, 'bench'], ['helm', 1, { wood: 4, sap: 2, fluff: 2 }, 'bench'], ['mask', 1, { sap: 3, scrap: 2, silk: 1 }, 'bench'], ['vest', 1, { chitin: 5, silk: 2 }, 'kiln'], ['cstaff', 1, { staff: 1, crystal: 6, scrap: 2 }, 'kiln'],
].map(([id, n, cost, st]) => ({ id, n, cost, st }));
