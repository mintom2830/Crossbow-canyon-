// Where the set pieces stand. Each one is asked for near a spot and settles on the nearest free, level ground beside a path,
// facing it, so a house never lands on a trail, in the brook or on top of something else.
import { height, trailEdge, trackAt, streamAt, shore, STREAM, TRAILS, LANE, wildAt } from './layout.js';
import { TAU } from './kit.js';
import { VIL, laneW } from './vilmap.js';
import { BLOCKS, LAWNS, blocked, reblock } from './scatter.js';
import { G } from './g.js';
import { Stage } from './decor.js';
import * as N from './nature.js';
import * as V from './village.js';
import * as T from './things.js';

// piece: footprint radius, builder
const K = {
  mush: [13.5, (b, x, z, a, s, o) => V.mushroomHouse(b, x, z, a, s, o)], acorn: [12.5, V.acornHouse], pot: [16, V.potHouse], stump: [16, V.stumpTower], stall: [11, (b, x, z, a, s, o) => V.stall(b, x, z, a, s, { name: o })], tower: [13, V.watchtower],
  boulders: [11, (b, x, z, a, s) => N.boulders(b, x, z, a, s, Math.abs(x * 3 + z | 0) % 40)], soil: [10, (b, x, z, a, s) => N.soil(b, x, z, a, s, Math.abs(x | 0) % 9)], fall: [15, N.waterfall], pool: [16.5, N.lilyPool], over: [15, N.overhang], cave: [16, N.crystalCave], leaf: [14, N.leafArch], log: [24, (b, x, z, a, s) => N.hollowLog(b, x, z, a + Math.PI / 2, 11 * s, 46 * s, undefined, Math.abs(x | 0) % 9)],
  // things people dropped: s is the size compared with the big ones in the yard
  pencil: [60, (b, x, z, a, s) => T.pencil(b, x, z, a + 1.2, s)], cookie: [48, T.cookie], core: [42, (b, x, z, a, s) => T.appleCore(b, x, z, a, s, s < 0.3 ? 0 : 1)], cap: [1.1, (b, x, z, a, s, o) => T.bottleCap(b, x, z, a, s, o)], can: [92, T.wateringCan], trowel: [90, (b, x, z, a, s) => T.trowel(b, x, z, a, s)], truck: [84, T.dumpTruck],
};
const SMALL = { pencil: 1, cookie: 1, core: 1, cap: 1 };
const W = {
  hamlet: [40, 60, 1500, [['mush', -58, 50, 1], ['acorn', 66, 126, 1], ['fall', -118, 0, 1], ['stall', -212, -152, 1, 'Mossy stall'], ['tower', 126, -84, 1], ['pool', -112, 142, 1], ['stump', 150, 196, 1], ['pot', 338, 372, 1], ['boulders', 58, 26, 0.75], ['boulders', -52, -26, 0.9], ['boulders', 176, 330, 1.3], ['cave', -212, -320, 1.1], ['log', -186, 322, 1], ['leaf', 268, 214, 0.9], ['over', 344, 280, 1.2], ['soil', 268, -112, 1], ['mush', -262, -238, 0.8, '#e8841c'], ['pencil', 34, 24, 0.24], ['cap', -28, 26, 2.8, '#1f58c8'], ['cap', 92, 58, 2.6, '#c4231c'], ['cookie', -84, -72, 0.2], ['core', 84, -108, 0.18]]],
  pondside: [640, 470, 1500, [['stall', 560, 366, 1, 'Pond stall'], ['boulders', 700, 540, 1.4], ['boulders', 590, 520, 1], ['leaf', 480, 330, 1], ['mush', 640, 620, 1], ['tower', 800, 800, 1.1], ['fall', 900, 830, 1.3], ['log', 700, 700, 1.2], ['acorn', 850, 930, 1]]],
  colony: [600, -500, 1500, [['soil', 452, -372, 1.3], ['soil', 540, -505, 1], ['soil', 690, -620, 1.4], ['tower', 612, -560, 1], ['log', 880, -742, 1], ['over', 470, -480, 1.3], ['boulders', 760, -700, 1.2], ['core', 560, -430, 0.22]]],
  shroomtown: [-1100, 520, 1500, [['mush', -1050, 430, 1.2], ['mush', -1230, 610, 1, '#8a5ad8'], ['mush', -1010, 580, 0.9, '#e8841c'], ['mush', -1300, 470, 1.1], ['stall', -1150, 480, 1.1, 'Toadstool market'], ['pool', -960, 590, 1.1], ['log', -800, 420, 1.2], ['leaf', -560, 410, 1], ['boulders', -700, 540, 1.2], ['fall', -1480, 640, 1.3], ['cave', -1560, 900, 1.3], ['stump', -640, 390, 1.1]]],
  treefoot: [-420, 1250, 1600, [['acorn', -430, 1420, 1.2], ['acorn', -540, 1500, 1], ['acorn', -330, 1560, 1], ['stall', -460, 1530, 1.1, 'Acorn market'], ['stump', -330, 1140, 1.2], ['over', -250, 800, 1.3], ['cave', -150, 540, 1.2], ['fall', -340, 960, 1.2], ['boulders', -430, 1250, 1.4], ['pool', -120, 1950, 1.1], ['pot', -90, 1840, 1]]],
  farmside: [600, 1300, 1600, [['pot', 640, 1310, 1.1], ['soil', 380, 1540, 1.4], ['soil', 760, 1260, 1.1], ['soil', 330, 1720, 1.2], ['tower', 850, 1110, 1.1], ['mush', 880, 1000, 1], ['trowel', 500, 1370, 0.5], ['core', 400, 1640, 0.3], ['stall', 560, 1340, 1.1, 'Farm stall']]],
  lawnside: [-300, -1300, 1700, [['pencil', 90, -1260, 0.9], ['cookie', 60, -1600, 0.9], ['core', -230, -1540, 0.8], ['cap', -60, -1080, 9, '#1f58c8'], ['cap', 80, -1420, 8, '#c4231c'], ['acorn', -520, -1090, 1.2], ['mush', -760, -1100, 1.3], ['stall', -900, -1090, 1.2, 'Daisy stall'], ['pool', -1080, -1090, 1.3], ['boulders', -170, -860, 1.3], ['pencil', 1330, -1130, 0.8], ['mush', -720, -640, 1.1], ['fall', -500, -480, 1.2], ['log', -880, -640, 1.2], ['stump', -1060, -820, 1.1]]],
  dumpside: [1700, 0, 1500, [['stall', 1690, -110, 1.3, 'Second-hand stall'], ['cap', 1760, -30, 9, '#e09a1c'], ['cookie', 1560, 60, 0.5], ['tower', 1480, 110, 1.2], ['boulders', 1380, 230, 1.3], ['pencil', 2180, 20, 0.7]]],
  pinewood: [-3100, 900, 1700, [['stump', -3200, 690, 1.3], ['acorn', -3060, 670, 1.2], ['acorn', -2920, 860, 1], ['boulders', -2820, 1240, 1.6], ['cave', -2880, 1560, 1.4], ['mush', -3330, 180, 1.2], ['fall', -2950, 2100, 1.4], ['soil', -2800, 2400, 1.4], ['log', -2620, 2900, 1.2]]],
  southside: [-400, 3100, 2600, [['tower', -1570, 3180, 1.3], ['acorn', -1600, 2300, 1.2], ['boulders', -1720, 2700, 1.5], ['pot', 340, 2920, 1.1], ['mush', 330, 2380, 1.2], ['stall', 230, 2990, 1.2, 'Picnic stall'], ['pool', -560, 3420, 1.3], ['cookie', 380, 3180, 0.7], ['core', 220, 3140, 0.6], ['over', -1100, 3340, 1.4]]],
  lakeside: [1000, 3850, 1500, [['fall', 850, 3790, 1.4], ['log', 960, 3960, 1.2], ['mush', 830, 3600, 1.1], ['stump', 1900, 3900, 1.2], ['stall', 1080, 4000, 1.2, 'Duck lake stall']]],
  northside: [-2000, -3600, 2400, [['fall', -2820, -3260, 1.5], ['cave', -2950, -3120, 1.5], ['boulders', -3260, -2870, 1.6], ['mush', -1300, -3830, 1.2], ['stall', -1500, -3830, 1.2, 'Gnome market'], ['acorn', -1750, -3830, 1.1], ['stump', -3500, -2300, 1.3]]],
  frontside: [1300, -3500, 1500, [['pot', 1250, -3590, 1.1], ['pool', 1500, -3600, 1.2], ['mush', 1700, -3420, 1.1], ['cap', 1000, -3500, 7, '#2f8f4a']]],
  eastside: [4100, 900, 2600, [['stall', 4120, -240, 1.3, 'Building-site stall'], ['stump', 4150, 1720, 1.2], ['acorn', 4030, 200, 1.1], ['mush', 4290, 2050, 1.2], ['boulders', 4150, 2280, 1.4], ['tower', 4880, 830, 1.2], ['soil', 4960, -520, 1.4], ['pot', 3550, 3030, 1.1], ['pencil', 4060, 60, 0.7]]],
};
const near = (x, z) => { let b = 1e9, q = null; for (const p of TRAILS) for (const c of p) { const d = (c[0] - x) ** 2 + (c[1] - z) ** 2; if (d < b) { b = d; q = c; } } return q; };
function free(x, z, r, small, soft, far) {
  if (Math.hypot(x - VIL.x, z - VIL.z) < VIL.r + 24 + r || laneW(x, z) > 0) return false;
  const e = trailEdge(x, z); if (small ? trackAt(x, z).d < LANE + r + 3 : e < r + 3 || e > r + far) return false; if (blocked(x, z, r + 1)) return false; const q = streamAt(x, z); if (q.d - q.w < r + 4 || shore(x, z).d < r + 6) return false; if (Math.hypot(x, z - 62) < r + 20) return false;
  let a = 1e9, c = -1e9; for (let i = 0; i < 12; i++) { const t = i / 12 * TAU, k = i % 2 ? 0.95 : 0.5, X = x + Math.cos(t) * r * k, Z = z + Math.sin(t) * r * k, h = height(X, Z); a = Math.min(a, h); c = Math.max(c, h); if (!small && i % 2 && trailEdge(X, Z) < 1.5) return false; } return c - a < r * soft;
}
function find(x, z, r, small) { // spiral out from the wish until something fits; steeper ground is only taken when nothing better is near
  for (const [soft, far] of [[0.22, 14], [0.4, 22], [0.3, 99], [0.7, 99]]) for (let i = 0; i < 260; i++) { const d = Math.sqrt(i) * (3 + r * 0.32), a = i * 2.4, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (free(X, Z, r, small, soft, far)) return [X, Z]; } return null;
}
// everywhere somebody has built, dug or stood in a saved world: x, z, how much room it needs
export function marks(d, all = true) { const at = []; for (const o of d.build?.p || []) at.push([o[3], o[5], 5]); for (const o of d.build?.l || []) at.push([o.x, o.z, 5]); for (const o of d.build?.d || []) at.push([o[0], o[2], o[3] || 3]); const C = d.cub || []; for (let i = 0; i + 3 < C.length; i += 4) at.push([C[i] * 2 + 1, C[i + 2] * 2 + 1, 2]); if (all && d.p) at.push([d.p.x, d.p.z, 4]); if (all && d.van) at.push([d.van.x, d.van.z, 5]); return at; }
let plan = null; export const SITES = (G.sites = []);
function layOut() { // every site is chosen in one go, the same way in every world
  plan = {}; for (const g in W) { plan[g] = []; for (const [k, wx, wz, s, o] of W[g][3]) { const r = K[k][0] * s, p = find(wx, wz, r, SMALL[k] && r < 14); if (!p) { console.warn('no room for', k, wx, wz); continue; } const t = near(...p), id = `${k}${wx},${wz}`, q = { k, x: p[0], z: p[1], r, s, o, id, a: Math.atan2(t[0] - p[0], t[1] - p[1]) }; q.b = { x: q.x, z: q.z, r: r * 0.96 }; BLOCKS.push(q.b); plan[g].push(q); SITES.push(q); } }
  // where somebody has already built or dug in an older world, that place stays theirs
  const d = G.had; let gone = d?.gone; if (d && gone && !(d.w > 2)) { const at = marks(d), m = SITES.find((q) => Math.hypot(q.x - 611, q.z - 680) < 4); if (m && at.some((a) => Math.hypot(a[0] - m.x, a[1] - m.z) < m.r + a[2])) gone.push(m.id); } /* the one house that made room for the village */ if (d && !gone) { const at = marks(d); gone = SITES.filter((q) => at.some((a) => Math.hypot(a[0] - q.x, a[1] - q.z) < q.r + a[2])).map((q) => q.id); }
  G.gone = gone || []; for (const g in plan) plan[g] = plan[g].filter((q) => { const no = G.gone.includes(q.id); if (no) BLOCKS.splice(BLOCKS.indexOf(q.b), 1); return !no; }); reblock();
  for (const g in plan) for (const q of plan[g]) if (q.r > 8) { const t = near(q.x, q.z), l = Math.hypot(t[0] - q.x, t[1] - q.z), R = q.r * 1.05; if (l < 200) LAWNS.push([q.x, q.z, t[0], t[1], R, l / 2 + R]); }
}
const settle = (g) => (b) => { b.cell = 210; b.lite = 1; if (!plan) layOut(); for (const q of plan[g]) K[q.k][1](b, q.x, q.z, q.a, q.s, q.o); if (g === 'hamlet') brook(b); };
// round stones and mossy boulders along the brook, a rope bridge across it, and a root arch over the ants' road
function brook(b) {
  let last = -20, i = 0; for (const p of STREAM) { if (p.s - last < 13 || p.x > 640) continue; last = p.s; i++; const q = STREAM[Math.min(STREAM.length - 1, STREAM.indexOf(p) + 1)], l = Math.hypot(q.x - p.x, q.z - p.z) || 1, nx = -(q.z - p.z) / l, nz = (q.x - p.x) / l;
    for (const e of [-1, 1]) { const o = (p.w + 3.4 + (i * 7 % 5) * 0.7) * e, x = p.x + nx * o, z = p.z + nz * o; if (trailEdge(x, z) < 3 || blocked(x, z, 3) || wildAt(x, z) < 0.5) continue; const S = new Stage(b, x, z, i * 1.7, 1); if ((i + (e > 0 ? 0 : 2)) % 4 === 0) { const k = 2.6 + (i % 3) * 0.9; S.rock([0, k * 0.22, 0], [k * 1.25, k * 0.85, k], i % 23, i, { fringe: 12 }); S.stones([[k * 1.3, 0.6, 0.9], [-k * 0.9, k * 0.9, 0.6]]); S.sprouts([[k, k * 0.9, 2.2]]); } else { S.stones([[0, 0, 1.3], [1.9, 0.9, 0.8], [-1.6, 1.1, 1], [0.5, -1.8, 0.7], [-2.8, -0.4, 0.6]]); if (i % 3 === 0) S.sprouts([[1, 2, 2, undefined, i % 2 ? 'fern' : undefined]]); } } }
  const at = (s) => { const k = STREAM.findIndex((p) => p.s > s), p = STREAM[k], q = STREAM[k + 1], l = Math.hypot(q.x - p.x, q.z - p.z); return [p, -(q.z - p.z) / l, (q.x - p.x) / l]; };
  let best = null; for (let k = 6; k < STREAM.length - 6; k++) { const p = STREAM[k]; if (p.x < 90 || p.x > 330) continue; const [c, nx, nz] = at(p.s - 0.01), o = c.w + 9, A = [c.x + nx * o, c.z + nz * o], B = [c.x - nx * o, c.z - nz * o]; if (trailEdge(...A) < 12 || trailEdge(...B) < 12 || trailEdge(c.x, c.z) < 14 || blocked(...A, 7) || blocked(...B, 7)) continue; const d = Math.abs(c.x - 210) + Math.abs(height(...A) - height(...B)) * 6; if (!best || d < best[0]) best = [d, A, B]; }
  if (best) { const [, A, B] = best, y = Math.max(height(...A), height(...B)); V.ropeBridge(b, [A[0], Math.max(height(...A) + 0.4, y - 3), A[1]], [B[0], Math.max(height(...B) + 0.4, y - 3), B[1]], 6, { sag: 1.6 }); BLOCKS.push({ x: A[0], z: A[1], r: 5 }, { x: B[0], z: B[1], r: 5 }); for (const q of [A, B]) { const t = near(...q), l = Math.hypot(t[0] - q[0], t[1] - q[1]); if (l < 150) LAWNS.push([q[0], q[1], t[0], t[1], 12, l / 2 + 12]); } SITES.push({ k: 'bridge', x: (A[0] + B[0]) / 2, z: (A[1] + B[1]) / 2, r: 14, a: Math.atan2(B[0] - A[0], B[1] - A[1]) }); } else console.warn('no room for the rope bridge');
  { const p = TRAILS[1]; let k = p.findIndex((c) => c[0] > 134); const c = p[k], q = p[k + 1], a = Math.atan2(q[0] - c[0], q[1] - c[1]); N.rootArch(b, c[0], c[1], a, 1, 25, 21, 3); SITES.push({ k: 'arch', x: c[0], z: c[1], r: 26, a }); }
}
export const PLACES = Object.entries(W).map(([g, [x, z, v]]) => [g, settle(g), x, z, v]);
