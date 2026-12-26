// The neighbourhood: where everything is, and how high the ground is there.
// 1 unit is roughly the length of the hero's forearm x2; the hero is 1.7 tall and an ant is 17 long.
import { n2, fbm, smooth, sat, lerp, clamp, catmull, LineGrid, hyp, TAU } from './util.js';
import { VIL, RIVER, LANE_END, vilW, laneW, laneY, vilY, paved } from './vilmap.js';

export const REGIONS = [
  { id: 'grass', name: 'Grassland Forest', x: 0, z: 0, r: 720, col: '#6fae35', sub: 'Every blade is a skyscraper' },
  { id: 'ants', name: 'Ant Kingdom', x: 290, z: -270, r: 235, col: '#b8703d', sub: 'Home of the Amber Colony' },
  { id: 'yard', name: 'The Backyard', x: 100, z: -1290, r: 640, col: '#8cc84b', sub: 'Mown lawns and forgotten toys' },
  { id: 'pond', name: 'Garden Pond', x: 950, z: 420, r: 400, col: '#3aa6b9', sub: 'An ocean with lily-pad islands' },
  { id: 'mush', name: 'Mushroom Forest', x: -1250, z: 500, r: 520, col: '#a86bc9', sub: 'Damp, dim and glowing' },
  { id: 'flower', name: 'Flower Garden', x: -1300, z: -1150, r: 520, col: '#f07fa8', sub: 'Bees keep the hours here' },
  { id: 'play', name: 'Abandoned Playground', x: 1400, z: -1350, r: 480, col: '#e7a33e', sub: 'Nobody has swung here in years' },
  { id: 'house', name: 'The Human House', x: 0, z: -2420, r: 640, col: '#e8e0cf', sub: 'A country with a kitchen' },
  { id: 'trash', name: 'Garbage Land', x: 1890, z: 120, r: 330, col: '#8d8f86', sub: 'One creature\u2019s rubbish\u2026' },
  { id: 'spider', name: 'Spider Territory', x: -1800, z: 1500, r: 470, col: '#5d5a72', sub: 'Mind the threads' },
  { id: 'farm', name: 'Vegetable Farm', x: 800, z: 1650, r: 520, col: '#d9822b', sub: 'Pumpkins the size of halls' },
  { id: 'tree', name: 'Tree Kingdom', x: -500, z: 1900, r: 560, col: '#4f8f3a', sub: 'Higher than the clouds feel' },
  { id: 'street', name: 'Human Street', x: 2740, z: -600, r: 360, col: '#7d8088', sub: 'Listen for footsteps' },
  { id: 'caves', name: 'Underground Caves', x: -650, z: 950, r: 0, col: '#7fd6e8', sub: 'Crystal light, old water' },
  { id: 'sewer', name: 'Sewer System', x: 2350, z: 430, r: 0, col: '#6f8f6a', sub: 'Something is moving down here' },
  { id: 'village', name: 'Thimblewick', x: VIL.x, z: VIL.z, r: 158, col: '#e6b04a', sub: 'A village for people your size' },
  // the wider neighbourhood
  { id: 'front', name: 'Front Garden', x: 0, z: -3800, r: 640, col: '#7fbf4f', sub: 'A hedge maze with a secret in the middle' },
  { id: 'gnome', name: 'Gnome Rockery', x: -2300, z: -3700, r: 520, col: '#b08f78', sub: 'They only stand still when you look' },
  { id: 'glass', name: 'The Greenhouse', x: -3500, z: -900, r: 600, col: '#9fd8c8', sub: 'A desert under glass' },
  { id: 'pine', name: 'Whispering Pines', x: -3400, z: 950, r: 660, col: '#3f7a52', sub: 'Trunks like towers, needles like rain' },
  { id: 'camp', name: 'The Campsite', x: -1950, z: 3400, r: 580, col: '#d98a4a', sub: 'Someone left the fire going' },
  { id: 'picnic', name: 'Picnic Meadow', x: 400, z: 3420, r: 600, col: '#e8736a', sub: 'A feast the size of a village' },
  { id: 'lake', name: 'Duck Lake', x: 1330, z: 4450, r: 560, col: '#3f93c4', sub: 'The ducks are friendly. The waves are not' },
  { id: 'shop', name: 'The Corner Shop', x: 4000, z: -900, r: 560, col: '#d95f4a', sub: 'Open all hours, mostly to ants' },
  { id: 'site', name: 'Building Site', x: 4120, z: 900, r: 620, col: '#e0a53a', sub: 'Hard hats recommended' },
  { id: 'fair', name: 'The Funfair', x: 4200, z: 2850, r: 580, col: '#c95fb8', sub: 'Lights, music and dropped popcorn' },
  { id: 'rail', name: 'The Old Railway', x: 5350, z: 600, r: 330, col: '#7a6a5f', sub: 'Feel the rails before you cross' },
];
export const R = Object.fromEntries(REGIONS.map((r) => [r.id, r]));
export const SPAWN = { x: 0, z: 74 }, START = { x: 0.5, z: 62.5 };
export const HILL = { x: 290, z: -270, r: 195, h: 150, turns: 3 };
export const NEST2 = { x: 720, z: -480, r: 78, h: 46 };
export const POT = { x: -86, z: -158, r: 33, len: 84, yaw: 0.62 };
export const POND = { x: 950, z: 420, r: 300, level: -10, depth: 78 };
export const LAKE = { x: 1330, z: 4450, r: 430, level: -14, depth: 96 }, POOLS = [POND, LAKE];
export const ISLE = { x: 1450, z: 4560, r: 92, h: 12 }, CRAG = { x: -2300, z: -3700, r: 330, h: 240, turns: 2 }, RAIL = { x: 5350, y: 58, w: 105 };
// levelled ground for the big human things: x0, x1, z0, z1, height, soft edge
export const PADS = [[-820, 820, -4520, -3000, 11, 60], [-3900, -3100, -1420, -380, 14, 50], [70, 730, 3140, 3700, 16, 40], [-2180, -1700, 3160, 3640, 18, 60], [3480, 4500, -1420, -420, 14, 50], [3820, 4580, 2480, 3220, 14, 60]];
export const HOUSE = { x0: -700, x1: 700, z0: -2860, z1: -2000, floor: 16, wall: 420 };
export const FENCE_Z = -790;
export const ST = { a: 2380, b: 2520, c: 2960, d: 3100 };
export const BEDS = [[-1500, -1330, 150, 110], [-1120, -1330, 150, 110], [-1500, -1010, 150, 110], [-1120, -1010, 150, 110]];

// --- trails -----------------------------------------------------------------
export const TRAILS = [
  [[8, 56], [-6, 6], [-26, -52], [-56, -112]],
  [[-6, 6], [4, -44], [26, -78], [60, -112], [108, -146], [160, -176], [214, -196]],
  [[-60, -112], [-118, -104], [-153, -158], [-150, -250], [-130, -440], [-70, -680], [-40, -800], [-10, -1150], [0, -1500], [0, -1985]],
  [[8, 56], [40, 170], [200, 270], [450, 390], [632, 452]],
  [[380, -330], [510, -440], [640, -600], [820, -730], [1010, -835], [1190, -860], [1310, -915], [1370, -1030], [1360, -1255]],
  [[800, 740], [830, 1090], [820, 1195], [800, 1255], [725, 1325], [505, 1435], [295, 1705], [260, 1820]],
  [[8, 56], [-60, 220], [-300, 400], [-680, 470], [-1060, 500]],
  [[-1060, 515], [-1200, 543], [-1330, 535], [-1342, 620], [-1315, 725], [-1360, 800], [-1470, 890], [-1700, 1230]],
  [[-60, 220], [-200, 640], [-400, 1150], [-480, 1600]],
  [[-300, 1900], [-25, 1890], [260, 1820]],
  [[1262, 330], [1565, 30], [1660, -30], [1790, -85], [1965, -90], [2135, -45], [2250, 20], [2390, 60]],
  [[-10, -1180], [-480, -1170], [-900, -1170], [-1310, -1170]],
  [[-150, -250], [-355, -315], [-430, -355], [-615, -530], [-895, -730], [-1180, -1010]],
  [[1360, -1255], [1470, -1290], [1530, -1392], [1625, -1425], [1685, -1420], [1940, -1340], [2270, -1330], [2390, -1300]],
  [[-1060, 515], [-1105, 440], [-1170, 385], [-1265, 340], [-1335, 330], [-1495, 350], [-1780, 480], [-2065, 555], [-2740, 555], [-2960, 495], [-3160, 490], [-3285, 570]],
  [[-1310, -1170], [-1800, -1150], [-2450, -1080], [-3060, -930]],
  [[-3480, -400], [-3460, -60], [-3295, 325], [-3288, 760], [-3240, 800], [-3160, 750], [-3115, 735], [-3055, 745], [-2900, 920], [-2855, 1050], [-2800, 1435], [-2800, 1650], [-2790, 1740], [-2812, 1880], [-2875, 2010], [-2895, 2210], [-2875, 2290], [-2370, 3320], [-2305, 3390], [-2230, 3380]],
  [[-3450, -1440], [-3460, -1630], [-3565, -2080], [-3560, -2420], [-3495, -2655], [-3435, -2750], [-3245, -2945], [-3035, -3120], [-2745, -3410], [-2690, -3470]],
  [[-1960, -3885], [-1840, -3895], [-1180, -3895], [-1065, -3875], [-760, -3780]],
  [[760, -3560], [1200, -3520], [1750, -3500], [2390, -3480]],
  [[-1650, 1900], [-1675, 2250], [-1620, 2600], [-1655, 2950], [-1645, 3225], [-1650, 3390]],
  [[260, 1820], [225, 2150], [285, 2500], [240, 2850], [300, 3090]],
  [[10, 3440], [-500, 3500], [-1100, 3420], [-1640, 3400]],
  [[740, 3520], [900, 3700], [1020, 3900], [1060, 4060]],
  [[1720, 4120], [2000, 3900], [2390, 3700]],
  [[3110, -900], [3300, -880], [3480, -860]],
  [[4020, -420], [4060, -40], [3960, 260], [3900, 480]],
  [[4180, 1500], [4240, 1900], [4215, 2380]],
  [[4500, -760], [4850, -640], [5130, -515]],
  [[3110, 3300], [3400, 3200], [3770, 3045]],
  [[4740, 1000], [5000, 900], [5210, 840]],
].map((p, i) => catmull(p, i < 2 ? 14 : 24));
// People made these paths, so they are as wide as a garden path (100 units is a metre): trodden earth, gravel, puddles
// and boot prints, with soft mossy banks on both sides. Only the ants' own road up to their hill is narrower.
const FOLK = 56, ANTS = 21; // half widths
export const LANE = 8.6; // half the width of the wheel tracks down the middle, where little drivers go
TRAILS.forEach((p, i) => { p.w = i === 1 ? ANTS : FOLK; });
const trailGrid = new LineGrid(38); TRAILS.forEach((p, i) => trailGrid.add(p, i, p.w));
// islands of green the paths go around: the waking rock and the fallen flower pot
const KEEP = [[-2, 76, 36], [POT.x + 6, POT.z + 8, 47]]; let NARROW = false;
// How the ground lay when the paths were ant sized, so that things built beside them in older saves can settle onto the new ground.
const BEFORE = { 4: [[380,-330],[520,-430],[860,-760],[1120,-1080],[1300,-1260]], 5: [[800,740],[830,1000],[800,1300]], 7: [[-1300,640],[-1338,752],[-1470,890],[-1700,1230]], 9: [[-300,1900],[100,1850],[420,1760]], 10: [[1262,330],[1600,210],[1850,150],[2160,100],[2390,60]], 12: [[-150,-250],[-420,-330],[-860,-700],[-1180,-1010]], 13: [[1500,-1300],[1950,-1290],[2390,-1300]], 14: [[-1060,500],[-1500,560],[-2050,560],[-2600,720],[-3150,900]], 16: [[-3480,-400],[-3440,60],[-3400,480],[-3300,900],[-3260,1500],[-2900,2250],[-2400,2950],[-2080,3180]], 17: [[-3450,-1440],[-3560,-2000],[-3480,-2700],[-3050,-3300],[-2620,-3580]], 18: [[-1960,-3780],[-1500,-3840],[-1100,-3800],[-760,-3780]], 20: [[-1650,1900],[-1660,2300],[-1800,2750],[-1880,3130]], 21: [[420,1760],[330,2150],[230,2600],[300,3100]], 22: [[40,3440],[-500,3500],[-1100,3420],[-1640,3400]], 27: [[4180,1500],[4240,1900],[4220,2440]], 28: [[4500,-760],[4850,-640],[5200,-520]], 29: [[3110,3300],[3400,3200],[3800,3000]] }; let oldGrid = null;
export function withOldPaths(f) {
  if (!oldGrid) { oldGrid = new LineGrid(46); TRAILS.forEach((p, i) => oldGrid.add(BEFORE[i] ? catmull(BEFORE[i], 14) : p, i)); }
  NARROW = true; try { return f(); } finally { NARROW = false; }
}
let trailD = 99; // distance to the middle of the path found by the last trailEdge()
export function trailEdge(x, z) { // how far it is to the edge of the nearest path: below 0 is on it, 99 is nowhere near
  const h = (NARROW ? oldGrid : trailGrid).near(x, z); if (!h) return (trailD = 99); trailD = h.d; if (NARROW) return h.d - LANE;
  let e = h.e; if (z < 125 && z > -210 && x > -140 && x < 45) for (const k of KEEP) e = Math.max(e, k[2] - hyp(x - k[0], z - k[1]) + n2(x * 0.07, z * 0.07) * 4); return e;
}
TRAILS.forEach((p) => { let s = 0; p.s = p.map((q, i) => (s += i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0)); p.len = s; });
const TQ = { d: 99, e: 99, o: 0, s: 0, id: 0, dx: 0, dz: 1 };
export function trackAt(x, z) { // d distance from the middle, e from the edge, o signed offset (+ right of travel), s distance along, dx dz direction
  const h = trailGrid.near(x, z); if (!h) { TQ.d = TQ.e = 99; return TQ; } const g = h.seg, l = Math.sqrt(g.l2); TQ.d = h.d; TQ.e = h.e; TQ.id = g.id; TQ.s = TRAILS[g.id].s[g.i] + l * h.t; TQ.dx = g.dx / l; TQ.dz = g.dz / l; TQ.o = (x - g.a[0]) * -TQ.dz + (z - g.a[1]) * TQ.dx; return TQ;
}
// how deep the standing water is here, 0..1 (the ground you see is the water's surface; wheels sink below it)
const low = (x, z) => n2(x * 0.026 + 7.3, z * 0.026 - 2.1) + n2(x * 0.09, z * 0.09) * 0.22; // where water gathers
export function puddleAt(x, z, e = trailEdge(x, z)) {
  if (e > 1.5) return 0; const d = trailD, n = low(x, z), rut = Math.exp(-Math.pow((d - 2.3) / 0.75, 2)), dry = 0.1 + 0.12 * smooth(5, 16, d);
  let p = sat((n + rut * 0.16 - dry) * 3.4) * smooth(1, -3.5, e + n2(x * 0.16, z * 0.16) * 2.2); if (!NARROW && e < -4) { const q = bootAt(x, z); if (q > 0 && BOOT.wet) p = Math.max(p, smooth(0.9, 2.1, q)); }
  if (p > 0) { const s = streamAt(x, z); if (s.d < s.w + 50) p *= smooth(s.w + 16, s.w + 50, s.d); } return p > 0 ? p * wildAt(x, z) : 0; // the banks of the stream drain
}
// The people who walk here leave boot prints. Each is pressed in whole, heel and sole, wherever the ground is soft enough.
export const PRINTS = new Map(); const BOOT = { wet: 0, u: 0 };
function bootAt(x, z) { // how far inside the outline of a print, in units; below 0 is outside it
  const l = PRINTS.get(Math.floor(x / 32) * 4096 + Math.floor(z / 32)); if (!l) return -9; let b = -9;
  for (const p of l) { const dx = x - p.x, dz = z - p.z; if (dx * dx + dz * dz > 330) continue; const u = dx * p.s + dz * p.c, v = (dx * p.c - dz * p.s) * p.m, a = 5.4 * (1 - Math.hypot((u - 5) / 10.4, (v + 0.5) / 5.4)), h = 4.3 * (1 - Math.hypot((u + 10.6) / 5, v / 4.3)), w = Math.min(2.9 - Math.abs(v - 0.2), u + 10, 2 - u) * 0.62, q = Math.max(a, h, w); if (q > b) { b = q; BOOT.wet = p.wet; BOOT.u = u; } }
  return b;
}
function stampBoots() {
  const N = (x, z) => n2(x, z); TRAILS.forEach((p, k) => { if (p.w < FOLK) return; const way = k & 1 ? 1 : -1; let i = 1, j = 0;
    for (let s = 70; s < p.len - 60; s += 69, j++) {
      if (N(s * 0.0043 + k * 9.1, 3.3) < -0.3) continue; while (p.s[i] < s) i++; const a = p[i - 1], b = p[i], l = p.s[i] - p.s[i - 1], t = (s - p.s[i - 1]) / l, dx = (b[0] - a[0]) / l * way, dz = (b[1] - a[1]) / l * way, m = j & 1 ? 1 : -1, o = (k & 2 ? 1 : -1) * (23 + N(s * 0.0029 + k * 5.7, 8.1) * 20) + m * 8; // to one side, clear of the wheel tracks
      const x = lerp(a[0], b[0], t) - dz * o, z = lerp(a[1], b[1], t) + dx * o, q = streamAt(x, z); if (wildAt(x, z) < 0.9 || q.d < q.w + 22 || shore(x, z).d < 24 || trailEdge(x, z) > -15 || low(x, z) > 0.2 || low(x + dx * 11, z + dz * 11) > 0.2 || low(x - dx * 11, z - dz * 11) > 0.2) continue;
      const y = Math.atan2(dx, dz) - m * 0.13, P = { x, z, s: Math.sin(y), c: Math.cos(y), m, wet: N(s * 0.7 + k, 1.7) > 0.12 ? 1 : 0 };
      for (let X = Math.floor((x - 18) / 32); X <= Math.floor((x + 18) / 32); X++) for (let Z = Math.floor((z - 18) / 32); Z <= Math.floor((z + 18) / 32); Z++) { const c = X * 4096 + Z; let L = PRINTS.get(c); if (!L) PRINTS.set(c, L = []); L.push(P); }
    } });
}
// 1 in the wild, 0 where people keep the ground tidy (lawns, paving, roads, floors)
export function wildAt(x, z) { if (!NOVIL && x > VIL.x - 180 && x < VIL.x + 180 && z > VIL.z - 290 && z < VIL.z + 180) { const v = Math.max(vilW(x, z), laneW(x, z)); if (v > 0) return 1 - v; } if (x > 2210 && x < 3270) return 0; if (z > -4600 && z < -760 && x > -1800 && x < 2000) { if (z < -1900) return 0; return x < -900 && z > -1200 ? 0 : 0.12; } for (const p of PADS) if (x > p[0] - 40 && x < p[1] + 40 && z > p[2] - 40 && z < p[3] + 40) return 0; if (Math.abs(x - RAIL.x) < RAIL.w + 60) return 0; return 1; }

// --- stream -----------------------------------------------------------------
export const STREAM = (() => {
  const c = catmull([[-330, -640, 34, 7], [-190, -490, 29, 11], [-60, -370, 24, 13], [8, -260, 19.5, 13], [18, -170, 16, 12], [34, -98, 12, 12], [50, -62, 10.5, 14], [54, -28, 9, 16], [74, 4, 7.6, 16], [130, 26, 5.8, 16], [230, 64, 3, 15], [360, 130, -1, 16], [500, 220, -5, 18], [640, 306, -8.5, 22], [730, 350, -10, 28]], 4);
  let s = 0; const pts = c.map((p, i) => { if (i) s += Math.hypot(p[0] - c[i - 1][0], p[1] - c[i - 1][1]); return { x: p[0], z: p[1], raw: p[2], w: p[3], s }; });
  // turn a steady slope into flat pools joined by little waterfalls
  const SEC = 58, F = 11, at = (q) => { let i = 1; while (i < pts.length - 1 && pts[i].s < q) i++; const a = pts[i - 1], b = pts[i]; return lerp(a.raw, b.raw, sat((q - a.s) / (b.s - a.s))); };
  for (const p of pts) { const k = Math.floor(p.s / SEC), a = at(k * SEC), b = at((k + 1) * SEC), t = smooth(SEC - F, SEC, p.s - k * SEC); p.y = lerp(a, b, t); p.fall = t > 0.02 && t < 0.98 ? sat((a - b) / 3) : 0; }
  return pts;
})();
const streamGrid = new LineGrid(100); streamGrid.add(STREAM.map((p) => [p.x, p.z]), 0); streamGrid.add(RIVER.map((p) => [p.x, p.z]), 1);
const SQ = { d: 1e9, y: 0, w: 0, s: 0, i: 0, l: STREAM, river: false }; let NOVIL = false; // NOVIL: how the ground lay before the village was there
export function beforeVillage(f) { NOVIL = true; try { return f(); } finally { NOVIL = false; } }
export function streamAt(x, z) {
  const h = streamGrid.near(x, z); if (!h) { SQ.d = 1e9; return SQ; }
  const rv = h.seg.id === 1; if (rv && NOVIL) { SQ.d = 1e9; return SQ; } const l = rv ? RIVER : STREAM, a = l[h.seg.i], b = l[h.seg.i + 1], t = h.t; SQ.l = l; SQ.river = rv;
  SQ.d = h.d; SQ.y = lerp(a.y, b.y, t); SQ.w = lerp(a.w, b.w, t) + n2(x * 0.09, z * 0.09) * (rv ? 0.7 : 2.2); SQ.s = lerp(a.s, b.s, t); SQ.i = h.seg.i; return SQ;
}
export function poolR(P, x, z) { const a = Math.atan2(z - P.z, x - P.x), k = P.r / 300; return P.r + k * (34 * Math.sin(a * 3 + 1) + 20 * Math.sin(a * 5 + 2.4)) + 8 * n2(x * 0.03, z * 0.03); }
export const pondR = (x, z) => poolR(POND, x, z);
const PQ = { d: 1e9, P: POND };
export function shore(x, z) { PQ.d = 1e9; for (const P of POOLS) { const d = hyp(x - P.x, z - P.z); if (d < P.r * 1.6) { PQ.d = d - poolR(P, x, z); PQ.P = P; break; } } return PQ; } // signed distance to the nearest shoreline
export const WET = { flood: 0 };
// water surface height (or -1e9 where there is none)
export function waterAt(x, z) {
  const q = shore(x, z); if (q.d < 6 + WET.flood * 9) return q.P.level + WET.flood;
  const s = streamAt(x, z); if (s.d < s.w + 1.5 + WET.flood * 4) return s.y - 0.45 + WET.flood;
  return -1e9;
}

stampBoots();

// --- height -----------------------------------------------------------------
export const boxW = (x, z, x0, x1, z0, z1, f) => Math.min(smooth(x0 - f, x0 + f, x), 1 - smooth(x1 - f, x1 + f, x), smooth(z0 - f, z0 + f, z), 1 - smooth(z1 - f, z1 + f, z));
export function regW(r, x, z) { const d = hyp(x - r.x, z - r.z); if (d > r.r * 1.35) return 0; return 1 - smooth(r.r * 0.8, r.r * 1.15, d + n2(x * 0.008, z * 0.008) * r.r * 0.16); }

export const TREES = [
  { x: -500, z: 1900, r: 92, h: 980, main: 1 }, { x: -760, z: 1720, r: 54, h: 700 }, { x: -250, z: 2120, r: 60, h: 760 }, { x: -820, z: 2130, r: 48, h: 640 }, { x: -210, z: 1700, r: 44, h: 600 },
];
export function hillT(x, z) { // returns ledge info on the ant hill
  const dx = x - HILL.x, dz = z - HILL.z, d = hyp(dx, dz); return 1 - d / HILL.r;
}
function hillH(x, z, L = HILL) {
  const dx = x - L.x, dz = z - L.z, d = hyp(dx, dz); if (d > L.r + 30) return 0;
  const th = Math.atan2(dz, dx) / TAU + 0.5, N = L.turns, t = 1 - d / L.r + n2(x * 0.02, z * 0.02) * 0.035;
  const u = t * N - th, k = Math.floor(u), f = u - k, g = smooth(0.24, 0.94, f);
  let v = (k + g * 0.86 + 0.14 * f + th) / N; v = clamp(v, -0.2, 1.05);
  const s = v <= 0 ? v * 0.25 : Math.pow(v, 1.22);
  let h = L.h * s; h *= smooth(-0.14, 0.08, t); // melt into the meadow
  const off = smooth(0.24, 0.5, f);
  h += (n2(x * 0.06, z * 0.06) * 3.6 + n2(x * 0.15, z * 0.15) * 1.3) * off * smooth(0, 0.12, t);
  if (d < 26 && L === HILL) h -= 16 * (1 - smooth(6, 24, d));
  return h;
}
export function hillPath(phi, L = HILL) { // phi in turns 0..N → position on the spiral ledge
  const N = L.turns, t = (phi + 0.13) / N, r = L.r * (1 - t), a = (phi - Math.floor(phi) - 0.5) * TAU; return [L.x + Math.cos(a) * r, L.z + Math.sin(a) * r];
}

// --- the wider neighbourhood -------------------------------------------------
const isFar = (x, z) => x < -2250 || x > 3200 || z > 2350 || z < -2900 || (z < -2850 && x < -1700);
export const PIT = [3700, 4010, 560, 800], MOUND = { x: 4390, z: 1190, r: 210, h: 128 };
function farHeight(x, z, h, hills, calm) {
  let w;
  if (x < -2250 && z > -100) { w = regW(R.pine, x, z); if (w > 0) h += w * lerp(4, Math.abs(n2(x * 0.0105, z * 0.0105)) * 58 - 12, 0.3 + 0.7 * calm); }
  if (z > 2350) { w = regW(R.picnic, x, z); if (w > 0) h = lerp(h, 16 + hills * 0.32, w); w = regW(R.camp, x, z); if (w > 0) h = lerp(h, 18 + hills * 0.34, w); }
  if (x > 3200) {
    w = regW(R.site, x, z); if (w > 0) { h = lerp(h, 13 + hills * 0.34, w); const d = hyp(x - MOUND.x, z - MOUND.z) / MOUND.r; if (d < 1) h += MOUND.h * (1 - smooth(0, 1, d + n2(x * 0.02, z * 0.02) * 0.07)) * (1 + n2(x * 0.05, z * 0.05) * 0.05); w = boxW(x, z, PIT[0], PIT[1], PIT[2], PIT[3], 26); if (w > 0) h = lerp(h, -62 + n2(x * 0.03, z * 0.03) * 5, w); }
    w = regW(R.fair, x, z); if (w > 0) h = lerp(h, 14 + hills * 0.25, w);
    w = 1 - smooth(RAIL.w, RAIL.w + 125, Math.abs(x - RAIL.x)); if (w > 0) h = lerp(h, RAIL.y, w);
  }
  if (x < -1700 && z < -3000) { const d = hyp(x - CRAG.x, z - CRAG.z); if (d < CRAG.r * 1.65) h = lerp(16 + hills * 0.25, h, smooth(CRAG.r * 0.78, CRAG.r * 1.62, d)) + hillH(x, z, CRAG); }
  for (const p of PADS) { if (x < p[0] - p[5] || x > p[1] + p[5] || z < p[2] - p[5] || z > p[3] + p[5]) continue; w = boxW(x, z, p[0], p[1], p[2], p[3], p[5]); h = lerp(h, p[4], w); }
  return h;
}
function farSurface(x, z, o, n, ny) {
  let w; const M = (i, v) => { if (v > o[i]) o[i] = v; };
  if (x < -2250) {
    M(3, regW(R.pine, x, z) * (0.95 + n * 0.5)); w = boxW(x, z, -3900, -3100, -1420, -380, 40); M(7, w); w = boxW(x, z, -3812, -3188, -1342, -458, 3); if (w > 0) { M(5, w); o[7] *= 1 - w; }
  }
  if (x < -1700 && z < -3000) { const d = hyp(x - CRAG.x, z - CRAG.z) / CRAG.r; if (d < 1.2) { M(2, smooth(0.9, 0.72, ny) * (1 - smooth(1.02, 1.15, d))); M(0, (1 - smooth(0.9, 1.05, d)) * smooth(0.8, 0.95, ny) * (0.4 + n)); } }
  if (z > 2350) { const d = hyp(x - R.camp.x, z - R.camp.z); M(0, 1 - smooth(170, 260, d + n * 50)); M(3, regW(R.camp, x, z) * (0.3 + n * 0.8)); }
  if (z < -2900) { w = boxW(x, z, -900, 900, -4600, -3000, 40); M(7, w); w = boxW(x, z, -64, 64, -3130, -2850, 3); if (w > 0) { M(5, w); o[7] *= 1 - w; } M(0, Math.max(boxW(x, z, -420, 420, -4270, -3430, 8), 0) * 0.9); }
  if (x > 3200) {
    w = boxW(x, z, 3490, 4490, -1410, -430, 6); if (w > 0) { M(5, w); o[0] *= 1 - w; } w = boxW(x, z, 3500, 3780, -1400, -440, 4); if (w > 0) { M(6, w); }
    w = regW(R.site, x, z); if (w > 0) { M(0, w * (0.85 + n * 0.5)); const d = hyp(x - MOUND.x, z - MOUND.z) / MOUND.r; M(1, 1 - smooth(0.92, 1.12, d + n * 0.1)); M(4, boxW(x, z, PIT[0] - 14, PIT[1] + 14, PIT[2] - 14, PIT[3] + 14, 12)); }
    w = regW(R.fair, x, z); M(7, w); M(0, w * (0.15 + n * 0.9)); w = 1 - smooth(RAIL.w + 4, RAIL.w + 22, Math.abs(x - RAIL.x) + n * 9); if (w > 0) { M(2, w); }
  }
}

export function height(x, z) {
  const e = trailEdge(x, z), td = trailD, tw = 1 - smooth(-2, 5, e), calm = e < 38 && !NARROW ? 0.18 + 0.82 * smooth(-8, 30, e) : 1; // people walk where it is level, and wear it flatter still
  let hills = fbm(x * 0.0021 + 3, z * 0.0021, 3) * 34 + n2(x * 0.0093, z * 0.0093) * 7 + n2(x * 0.031, z * 0.031) * 1.7 * calm;
  const micro = n2(x * 0.11, z * 0.11) * 0.42;
  let amp = 1, base = 14;
  // rolling character per region
  if (x < -600 && z > -100) { const w = regW(R.mush, x, z); if (w > 0) { hills += w * lerp(3, Math.abs(n2(x * 0.016, z * 0.016)) * 26 - 4, calm); } const s = regW(R.spider, x, z); if (s > 0) hills += s * lerp(5, Math.abs(n2(x * 0.02 + 9, z * 0.02)) * -34 + 14, calm); }
  // grassland: a sunny valley opens around the start
  { const d = hyp(x - 30, (z + 60) * 0.8); if (d < 420) { const w = 1 - smooth(120, 420, d); hills = lerp(hills, hills * 0.35 + 2, w); } }
  let h = base + hills * amp;
  let k;
  if (z < -700) {
    k = boxW(x, z, -1760, 1960, -1900, -830, 60); if (k > 0) h = lerp(h, 11 + hills * 0.16, k);
    k = boxW(x, z, -900, 900, -3040, -1880, 70); if (k > 0) h = lerp(h, 11, k);
  }
  if (z > 1000) {
    const w = regW(R.farm, x, z); if (w > 0) { h = lerp(h, 13 + hills * 0.12 + Math.sin(x * TAU / 120) * 5.5, w); }
    for (let i = 0; i < TREES.length; i++) { const t = TREES[i], d = hyp(x - t.x, z - t.z); if (d < t.r * 5.5) { const a = Math.atan2(z - t.z, x - t.x); const q = 1 - smooth(t.r, t.r * 5.5, d); h += q * q * t.r * (0.5 + 0.28 * Math.cos(a * 5 + i * 2 + d * 0.006)); } }
  }
  if (z < -800 && x < -700) for (let i = 0; i < 4; i++) { const b = BEDS[i]; k = boxW(x, z, b[0] - b[2], b[0] + b[2], b[1] - b[3], b[1] + b[3], 9); if (k > 0) h = lerp(h, 25 + n2(x * 0.05, z * 0.05) * 2.4, k); }
  if (z < -800 && x > 800) { const s = 1 - smooth(150, 172, Math.max(Math.abs(x - 1250), Math.abs(z + 1500))); if (s > 0) h = lerp(h, 17 + n2(x * 0.022, z * 0.022) * 9 + n2(x * 0.06, z * 0.03) * 2, s); }
  if (x > 2200) { k = smooth(2240, 2370, x) * (1 - smooth(3110, 3240, x)); if (k > 0) { const road = smooth(ST.b - 3, ST.b + 5, x) * (1 - smooth(ST.c - 5, ST.c + 3, x)); const crown = 1 - Math.abs(x - 2740) / 220; h = lerp(h, lerp(12, 2 + crown * 2.5, road), k); } }
  if (isFar(x, z)) h = farHeight(x, z, h, hills, calm);
  // ant hill
  { const dx = x - HILL.x, dz = z - HILL.z; if (dx * dx + dz * dz < 330 * 330) { const d = hyp(dx, dz); h = lerp(15 + hills * 0.2, h, smooth(150, 320, d)); h += hillH(x, z); } }
  if (x > 600 && x < 840 && z < -360 && z > -600) { const d = hyp(x - NEST2.x, z - NEST2.z) + n2(x * 0.05, z * 0.05) * 7; h += NEST2.h * smooth(NEST2.r, 8, d); }
  { const dx = x - SPAWN.x, dz = z - SPAWN.z - 6, d2 = dx * dx + dz * dz; if (d2 < 14000) h += 11 * Math.exp(-d2 / 1500); }
  // paths smooth the micro relief, are worn hollow by feet, and have soft banks on both sides
  let bw = 0;
  if (e < 38) {
    const sx = x - SPAWN.x, sz = z - SPAWN.z - 6, low = 1 - 0.65 * Math.exp(-(sx * sx + sz * sz) / 3000); // the first hill is already a slope: keep its banks low
    trailD = td; const w = wildAt(x, z); bw = w; h += micro * (1 - tw) - tw * (0.4 + 0.5 * w) - 1.5 * smooth(-3, -36, e) * w;
    if (w > 0) { // banks, wheel tracks down the middle, boot prints and puddles
      const k = n2(x * 0.03 + 11, z * 0.03) * 0.5 + 0.5, pd = puddleAt(x, z, e); h += w * low * smooth(-0.5, 12, e) * (1 - smooth(17, 37.4, e)) * (2.6 + 4.6 * k + n2(x * 0.09, z * 0.09) * 1.5);
      if (e < 3) {
        const q = (td - 2.3) / 0.72, rough = (n2(x * 0.2, z * 0.2) * 0.34 + n2(x * 0.43, z * 0.43) * 0.13) * tw; let g = rough - 0.34 * Math.exp(-q * q) * (0.55 + 0.45 * k) + 0.2 * Math.exp(-td * td * 0.7);
        if (e < -4 && !NARROW) { const f = bootAt(x, z); if (f > -4) g += 0.6 * Math.exp(-(f + 1.4) * (f + 1.4) * 0.7) - smooth(-0.3, 1.3, f) * (1.9 - 0.6 * smooth(-0.2, 0.7, Math.sin(BOOT.u * 1.3))); }
        h += w * (g * (1 - pd * 0.92) - pd * 0.42);
      }
    }
  } else h += micro;
  // the village stands on its own levelled ground, and a graded lane leads down to it
  const vw = NOVIL ? 0 : vilW(x, z), lw = NOVIL || vw >= 1 ? 0 : laneW(x, z); if (lw > 0) h = lerp(h, laneY(z) + micro * 0.5, lw * smooth(-2, 26, e)); if (vw > 0) h = lerp(h, vilY(x, z), vw); if (vw + lw > 0) h -= 0.1 * (1 - smooth(-1, 0.6, paved(x, z))) * Math.max(vw, lw);
  // stream
  const s = streamAt(x, z), B = s.river ? lerp(52, 5.5, vw) : 52;
  let hs = h, act = false;
  if (s.d < s.w + B + 8) {
    act = true; const dep = (3.4 + s.w * 0.16) * lerp(1, 0.3 + 0.7 * smooth(LANE - 1, LANE + 9, td), bw); // shallow where the wheel tracks ford it
    if (s.d < s.w) { const q = s.d / s.w; hs = s.y + 0.15 - dep * (1 - q * q * q) + n2(x * 0.16, z * 0.16) * 0.8 * (1 - q); }
    else { const e = s.d - s.w, q = smooth(0, B, e); hs = lerp(s.y + 0.15 + e * 0.16, Math.max(h, lerp(s.y + 2.6, h, smooth(B * 0.385, B * 1.13, e))), q); }
  }
  // pond and lake
  for (const P of POOLS) {
    const pd = hyp(x - P.x, z - P.z); if (pd > P.r * 1.57) continue;
    const pr = poolR(P, x, z); let hp = h;
    if (pd < pr) { const q = 1 - pd / pr; hp = P.level + 0.2 - P.depth * smooth(0, 0.72, q) * (0.9 + 0.18 * n2(x * 0.013, z * 0.013)) - 3.4 * sat(q * 12) + n2(x * 0.05, z * 0.05) * 3 * sat(q * 5); }
    else hp = lerp(P.level + 0.3 + (pd - pr) * 0.1, Math.max(h, lerp(P.level + 4, h, smooth(50, P.r * 1.57 - pr - 1, pd - pr))), smooth(0, 90, pd - pr));
    if (P === LAKE) hp = Math.max(hp, ISLE.h - Math.pow(hyp(x - ISLE.x, z - ISLE.z) / ISLE.r, 2) * 34);
    return act ? Math.min(hs, hp) : hp;
  }
  return act ? hs : h;
}

// --- ground cover -----------------------------------------------------------
// writes 8 weights: dirt, sand, rock, litter, soil, concrete, asphalt, lawn
export const X = new Float32Array(5); // … and cobbles
export function surface(x, z, y, ny, o) {
  o.fill(0);
  const e = trailEdge(x, z), n = n2(x * 0.05, z * 0.05);
  const wl = e < 38 ? wildAt(x, z) : 1; o[0] = (1 - smooth(-1.5, 2.5, e + n * 3 + n2(x * 0.19, z * 0.19) * 1.6)) * (e > -30 ? 1 - 0.7 * wl * smooth(-30, -5, e) * smooth(0.02, 0.4, n2(x * 0.055 + 3, z * 0.055) + n2(x * 0.17, z * 0.17) * 0.4) : 1); // moss creeps in from the sides
  // extras for the ground shader: standing water, how wet the mud is, mossy bank, gloom under the plants
  X[0] = e < 2 ? puddleAt(x, z, e) : 0; X[1] = wl * (0.3 + 0.7 * sat(n2(x * 0.017 + 5, z * 0.017) * 1.5 + 0.42)); X[2] = wl * smooth(-2, 1, e) * (1 - smooth(9, 17, e)); X[3] = wl * smooth(6, 24, e) * 0.8;
  if (e < -4) { const f = bootAt(x, z); if (f > -0.6) { const k = smooth(-0.6, 0.8, f); X[1] = Math.max(X[1], wl * k); X[3] = Math.max(X[3], wl * k * 0.75); o[0] = Math.max(o[0], k * wl); } }
  { const v = Math.max(vilW(x, z), laneW(x, z)); X[4] = 0; if (v > 0) { const p = paved(x, z); X[4] = (1 - smooth(-0.7, 0.5, p + n * 1.2 + n2(x * 0.4, z * 0.4) * 0.8)) * smooth(-3, 3, e); X[1] *= 1 - v; X[2] = lerp(X[2], 1.5, v); X[3] *= 1 - v; o[0] = Math.max(o[0], v * 0.75 * smooth(3.4, 0.6, p + n * 2)); } }
  const s = streamAt(x, z);
  if (s.d < s.w + 14) { const k = s.river ? 1 - vilW(x, z) * 0.75 : 1, q = smooth(s.w + 6 * k, s.w - 3, s.d + n * 3 * k); o[1] = Math.max(o[1], q * 0.85); }
  const pq = shore(x, z).d; if (pq < 40) o[1] = Math.max(o[1], smooth(22, -4, pq + n * 8));
  const hd = hyp(x - HILL.x, z - HILL.z); o[2] = smooth(0.8, 0.62, ny) * 0.9 * smooth(190, 230, hd); if (hd < 280) o[4] = Math.max(o[4], 1 - smooth(168, 212, hd + n * 26));
  if (x > 600 && x < 840 && z < -360 && z > -600) o[4] = Math.max(o[4], 1 - smooth(60, 92, hyp(x - NEST2.x, z - NEST2.z) + n * 10));
  if (x < -600 && z > -200) { o[3] = Math.max(o[3], regW(R.mush, x, z) * (0.42 + n * 0.5)); o[4] = Math.max(o[4], regW(R.spider, x, z) * (0.75 + n * 0.3)); }
  if (z > 1000) { o[4] = Math.max(o[4], regW(R.farm, x, z) * (0.92)); o[3] = Math.max(o[3], regW(R.tree, x, z) * (0.6 + n * 0.5)); }
  if (z < -700) {
    o[7] = boxW(x, z, -1760, 1960, -1900, -830, 40);
    for (const b of BEDS) o[4] = Math.max(o[4], boxW(x, z, b[0] - b[2], b[0] + b[2], b[1] - b[3], b[1] + b[3], 5));
    o[1] = Math.max(o[1], 1 - smooth(148, 156, Math.max(Math.abs(x - 1250), Math.abs(z + 1500))));
    const pa = Math.max(boxW(x, z, -330, 330, -2010, -1840, 3), e < 0 ? boxW(x, z, -900, 900, -1900, -830, 12) * smooth(-0.6, -2.2, e) : 0); if (pa > 0) { o[5] = Math.max(o[5], pa); o[0] *= 1 - pa; } // the patio, and the paved path that leads to it
    if (x > 900) o[0] = Math.max(o[0], regW(R.play, x, z) * (0.35 + n * 0.8));
  }
  if (isFar(x, z)) farSurface(x, z, o, n, ny);
  if (x > 1500) { o[0] = Math.max(o[0], regW(R.trash, x, z) * (0.6 + n * 0.6)); if (x > ST.a) { const side = x < ST.b - 1 || (x > ST.c && x < ST.d) ? 1 : 0, road = x >= ST.b - 1 && x <= ST.c ? 1 : 0; if (side || road) { o[5] = side; o[6] = road; o[0] = o[1] = o[2] = o[3] = o[4] = o[7] = 0; } } }
}

export function regionAt(x, y, z, zone) {
  if (zone === 'ants') return R.ants; if (zone === 'caves') return R.caves; if (zone === 'sewer') return R.sewer; if (zone === 'spider') return R.spider;
  if (x > 2230 && x < 3240) return R.street; if (x > 5130) return R.rail;
  if (x > -900 && x < 900 && z < -1880 && z > -3040) return R.house;
  let best = null, bd = 1.12;
  for (const r of REGIONS) { if (!r.r) continue; const d = hyp(x - r.x, z - r.z) / r.r; if (d < bd) { bd = d; best = r; } }
  if (!best && x > -1760 && x < 1960 && z < -800 && z > -1900) return R.yard;
  return best;
}
LANE_END.y = height(LANE_END.x, LANE_END.z - 8);
