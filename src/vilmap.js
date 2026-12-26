// Clover Town, the village of the little people: where its ground, streets, river and houses are.
// Everything is planned in the village's own frame (u east, v south of the fountain) and only here, so the ground,
// the plants, the builders, the villagers and the map all agree.
import { n2, smooth, sat, lerp, clamp, catmull, LineGrid, hyp, rng, TAU } from './util.js';

export const VIL = { x: 200, z: 608, r: 120, y: 15.6, name: 'Clover Town' }, PLAZA = 21;
const SOFT = 46, REACH = VIL.r + SOFT + 12;

// --- terraces: three steps of higher ground that curl round the south side of the square ---------
const FC = { u: 6, v: -62 }, FRONTS = [[104, 4.6], [128.5, 4.8], [154.5, 4.6]], EDGE = 1.1;
const ring = (u, v) => hyp((u - FC.u) * 0.9, v - FC.v);
export const onRing = (d, u) => FC.v + Math.sqrt(Math.max(0, d * d - ((u - FC.u) * 0.9) ** 2)); // the v of a terrace line
// stairs: [u at the foot, which front, half width]
export const STAIRS = [[1, 0, 4], [-27, 1, 3.2], [40, 1, 3.2], [70, 0, 3.2], [7, 2, 3]].map(([u, k, w]) => { const d = FRONTS[k][0], v = onRing(d, u), l = hyp((u - FC.u) * 0.81, v - FC.v), du = (u - FC.u) * 0.81 / l, dv = (v - FC.v) / l; return { u, v, k, w, du, dv, run: 5, rise: FRONTS[k][1], y0: FRONTS.slice(0, k).reduce((a, f) => a + f[1], 0) }; });
export function terrace(u, v) { // height above the square
  const d = ring(u, v); if (d < FRONTS[0][0] - 7) return 0; let h = 0;
  for (let k = 0; k < 3; k++) { const [f, r] = FRONTS[k]; let t = smooth(f - EDGE, f + EDGE, d); if (t !== (d > f ? 1 : 0) || Math.abs(d - f) < 7) for (const s of STAIRS) { if (s.k !== k) continue; const a = (u - s.u) * s.du + (v - s.v) * s.dv, b = Math.abs((u - s.u) * s.dv - (v - s.v) * s.du); if (b < s.w + 1.2 && Math.abs(a) < s.run + 2) t = lerp(clamp((a + s.run) / (2 * s.run), 0, 1), t, smooth(s.w, s.w + 1.2, b)); } h += t * r; }
  return h;
}
// --- the river: a spring on the top terrace, down past the square and away to the garden pond ------
// u, v, water level, half width
function rivD(u, v) { let b = 1e9; for (let i = 1; i < RL.length; i++) { const A = RL[i - 1], B = RL[i], du = B[0] - A[0], dv = B[1] - A[1], t = sat(((u - A[0]) * du + (v - A[1]) * dv) / (du * du + dv * dv)); b = Math.min(b, hyp(u - A[0] - du * t, v - A[1] - dv * t)); } return b; }
const RL = catmull([[-73, 116, 3], [-70, 104, 3.4], [-65, 84, 3.8], [-58, 66, 4], [-51, 46, 4.2], [-47, 24, 4.4], [-45, 4, 4.5], [-41, -16, 4.6], [-31, -34, 4.7], [-14, -46, 4.8], [6, -50, 4.9], [30, -48, 5], [54, -42, 5.1], [78, -38, 5.2], [102, -36, 5.4], [126, -32, 5.6]], 2.5);
// the walls that hold the terraces up, as lines of [u, v] with gaps where the stairs and the river are
export const WALLS = FRONTS.map(([d], k) => { const out = []; let l = []; const end = () => { if (l.length > 2) out.push(l); l = []; }; for (let u = -118; u <= 122; u += 1.5) { const v = onRing(d, u); if (v < 6 || hyp(u, v) > VIL.r + 6 || rivD(u, v) < 7.5 || STAIRS.some((s) => s.k === k && hyp(u - s.u, v - s.v) < s.w + 0.9)) { end(); continue; } l.push([u, v]); } end(); return out; });

export const RIVER = (() => {
  const Y = VIL.y - 1.25, far = catmull([[326, 576, 6], [372, 590, 7], [430, 604, 8], [500, 610, 9], [570, 616, 11], [636, 618, 14], [700, 612, 20]], 4), pts = []; let s = 0, px, pz;
  const add = (x, z, w, y) => { if (pts.length) s += hyp(x - px, z - pz); px = x; pz = z; pts.push({ x, z, w, s, y, raw: y, fall: 0 }); };
  for (const [u, v, w] of RL) add(u + VIL.x, v + VIL.z, w, Y + FRONTS.reduce((a, [f, r]) => a + r * smooth(f - 1.6, f + 2.4, ring(u, v)), 0));
  const n = pts.length, S = s; for (const [x, z, w] of far.slice(1)) add(x, z, w, Y); const L = s - S;
  // beyond the village it goes down to the pond in pools and little falls
  const SEC = 44, F = 9, at = (q) => lerp(Y, -10, sat(q / (L - 30))); for (const p of pts.slice(n)) { const q = p.s - S, k = Math.floor(q / SEC), t = smooth(SEC - F, SEC, q - k * SEC); p.y = lerp(at(k * SEC), at((k + 1) * SEC), t); }
  pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; p.fall = sat((a.y - b.y) / Math.max(0.5, b.s - a.s) * 1.6 - 0.12); }); return pts;
})();

// --- streets ----------------------------------------------------------------------------------------
// name, half width, line. The first one comes in from the garden path.
const arc = (d, a, b, n = 9) => Array.from({ length: n }, (_, i) => { const u = lerp(a, b, i / (n - 1)); return [u, onRing(d, u)]; });
const S1 = STAIRS[0], S2 = STAIRS[1], S3 = STAIRS[2], S4 = STAIRS[3], S5 = STAIRS[4], up = (s, k) => [s.u + s.du * k, s.v + s.dv * k];
export const STREETS = [
  ['High Street', 4.4, [[46, -262], [40, -225], [24, -186], [20, -150], [15, -116], [7, -84], [4, -62], [3, -50], [1, -36], [0, -18]]],
  ['Acorn Steps', 3.8, [[0, 18], [1, 28], up(S1, -5), up(S1, 5), [2, onRing(111, 2)]]],
  ['Sunny Row', 3.2, arc(111, -40, 82, 13)],
  ['Lark Steps', 3, [[-26.5, onRing(111, -26.5)], up(S2, -5), up(S2, 5), [-27.5, onRing(135.5, -27.5)]]],
  ['Bramble Steps', 3, [[39.5, onRing(111, 39.5)], up(S3, -5), up(S3, 5), [40.5, onRing(135.5, 40.5)]]],
  ['Hilltop Row', 3, arc(135.5, -50, 86, 13)],
  ['Crown Steps', 2.8, [[7, onRing(135.5, 7)], up(S5, -5), up(S5, 5), [7, onRing(161.5, 7)]]],
  ['Crown Row', 2.8, arc(161.5, -42, 52, 11)],
  ['Mill Lane', 3.6, [[18, 6], [34, 10], [54, 10], [72, 4], [90, -4], [106, -8]]],
  ['Daisy Steps', 3, [[64, 7], up(S4, -5), up(S4, 5), [70.5, onRing(111, 70.5)]]],
  ['Willow Walk', 3.6, [[-18, 4], [-30, 8], [-46, 10], [-62, 12], [-80, 8], [-96, -4], [-102, -22]]],
  ['Fern Bank', 3.4, [[-102, -22], [-92, -44], [-74, -62], [-52, -74], [-26, -80], [6, -82]]],
  ['Clover Bank', 3.4, [[8, -84], [34, -80], [58, -72], [80, -66], [100, -64]]],
  ['Duck Bridge Lane', 3.2, [[70, 4], [70, -14], [68, -30], [66, -42], [66, -56], [66, -70]]],
].map(([name, w, p]) => ({ name, w, p: catmull(p, 2.5) }));
export const BRIDGES = [{ u: 3.2, v: -50.2, a: 0.08, w: 4.2 }, { u: -45.6, v: 10, a: Math.PI / 2 - 0.12, w: 3.6 }, { u: 66.2, v: -40.4, a: 0.05, w: 3.4 }];
const grid = new LineGrid(24); STREETS.forEach((s, i) => grid.add(s.p.map(([u, v]) => [u + VIL.x, v + VIL.z]), i, s.w));
export function paved(x, z) { // how far outside the cobbles: below 0 is on them
  if (Math.abs(x - VIL.x) > REACH && z > VIL.z - 300) return 99; if (z < VIL.z - 280 || z > VIL.z + REACH) return 99; const h = grid.near(x, z), d = hyp(x - VIL.x, z - VIL.z) - PLAZA; let e = Math.min(h ? h.e : 99, d); for (const y of YARDS) { const a = Math.abs((x - y.x) * y.c - (z - y.z) * y.s) - y.hw, b = Math.abs((x - y.x) * y.s + (z - y.z) * y.c) - y.hd; if (a < 6 && b < 6) e = Math.min(e, Math.max(a, b)); } return e;
}
export function vilW(x, z) { const dx = x - VIL.x, dz = z - VIL.z; if (Math.abs(dx) > REACH || Math.abs(dz) > REACH) return 0; const d = hyp(dx, dz) + n2(x * 0.03, z * 0.03) * 7; return 1 - smooth(VIL.r - 4, VIL.r + SOFT, d); }
export function laneW(x, z) { if (z > VIL.z - 90 || z < VIL.z - 285 || Math.abs(x - VIL.x - 26) > 60) return 0; const h = grid.near(x, z); return h ? 1 - smooth(1, 17, h.e) : 0; }
export const vilY = (x, z) => VIL.y + terrace(x - VIL.x, z - VIL.z) + n2(x * 0.05, z * 0.05) * 0.16;

// --- plots ----------------------------------------------------------------------------------------------
// kind, u, v, yaw (which way the door looks), half width, half depth. Shops first, then a home wherever there is room.
const YARDS = []; export const LOTS = [];
const face = (u, v, tu, tv) => Math.atan2(tu - u, tv - v);
const SHOP = [ // [kind, u, v, look u, look v, hw, hd]
  ['quest', -20.5, -30.5, 0, -6, 6.2, 5.2], ['bakery', 22, -25, 2, -2, 5.8, 5], ['smith', 33, 24, 22, 4, 6.4, 5.2], ['craft', 15.5, 32, 3, 6, 5.6, 4.6],
  ['pets', -13.5, 32.5, -3, 6, 5.6, 4.6], ['market', -30.5, 21, -8, 5, 6, 4.8], ['inn', -13, onRing(120.4, -13), -11, onRing(100, -11), 6.4, 4.9], ['home', 13.5, onRing(120.2, 13.5), 13, onRing(100, 13), 5.4, 4.7],
  ['mill', -42.6, onRing(120.4, -42.6), -39, onRing(108, -39), 4.8, 4.8], ['tailor', -61, 0, -61, 12, 5.4, 4.8], ['school', -78.5, -6, -80, 8, 6, 4.9], ['healer', 32, -66, 34, -80, 5.4, 4.8], ['station', 60, -98, 58, -74, 21, 13],
].filter((s) => s[5]);
const near = (u, v) => { const h = grid.near(u + VIL.x, v + VIL.z); return h ? h.e : 99; };
const corners = (l, m = 0) => { const c = Math.cos(l.a), s = Math.sin(l.a), o = []; for (const i of [-1, 1]) for (const j of [-1, 1]) { const p = i * (l.hw + m), q = j * (l.hd + m); o.push([l.u + p * c + q * s, l.v - p * s + q * c]); } return o; };
const apart = (A, B, m) => { if (hyp(A.u - B.u, A.v - B.v) > hyp(A.hw, A.hd) + hyp(B.hw, B.hd) + m) return true; const a = corners(A, m / 2), b = corners(B, m / 2); for (const t of [A.a, A.a + Math.PI / 2, B.a, B.a + Math.PI / 2]) { const c = Math.cos(t), s = Math.sin(t), f = (l) => { let lo = 1e9, hi = -1e9; for (const [x, y] of l) { const q = x * c - y * s; lo = Math.min(lo, q); hi = Math.max(hi, q); } return [lo, hi]; }, [p, q] = f(a), [r, w] = f(b); if (q < r || w < p) return true; } return false; };
function fits(l, gap, st) {
  if (hyp(l.u, l.v) > VIL.r - 7) return false; const cs = corners(l, 0.8); for (let i = 0; i < 4; i++) cs.push([(cs[i][0] + l.u) / 2, (cs[i][1] + l.v) / 2]); cs.push([(cs[0][0] + cs[1][0]) / 2, (cs[0][1] + cs[1][1]) / 2], [(cs[2][0] + cs[3][0]) / 2, (cs[2][1] + cs[3][1]) / 2], [(cs[0][0] + cs[2][0]) / 2, (cs[0][1] + cs[2][1]) / 2], [(cs[1][0] + cs[3][0]) / 2, (cs[1][1] + cs[3][1]) / 2]);
  const k = level(l.u, l.v); for (const [u, v] of cs) { if (hyp(u, v) < PLAZA + 1.5 || near(u, v) < st || rivD(u, v) < 7.6) return false; const d = ring(u, v); if (level(u, v) !== k || FRONTS.some((f) => Math.abs(d - f[0]) < 1.8)) return false; }
  if (STAIRS.some((s) => hyp(l.u - s.u, l.v - s.v) < s.w + s.run + Math.max(l.hw, l.hd) - 1.5)) return false; return LOTS.every((o) => apart(l, o, gap));
}
const level = (u, v) => { const d = ring(u, v); return FRONTS.reduce((a, f) => a + (d > f[0] ? 1 : 0), 0); };
{
  for (const [kind, u, v, a, b, hw, hd] of SHOP) LOTS.push({ kind, u, v, a: face(u, v, a, b), hw, hd });
  const r = rng(77), SZ = [[4.9, 4.5], [5.3, 4.6], [4.7, 4.9], [5.5, 4.8]]; let n = 0;
  for (const back of [0, 1]) for (const [j, w, p] of ['Sunny Row', 'Hilltop Row', 'Crown Row', 'High Street', 'Mill Lane', 'Willow Walk', 'Clover Bank', 'Duck Bridge Lane', 'Fern Bank'].map((k) => STREETS.findIndex((s) => s.name === k)).map((i) => [i, STREETS[i].w, STREETS[i].p])) { let last = [-99, -99]; for (let i = 1; i < p.length - 1; i++) for (const e of [0, 1]) { const [a, b] = p[i], du = p[i + 1][0] - p[i - 1][0], dv = p[i + 1][1] - p[i - 1][1], l = hyp(du, dv), q = e ? 1 : -1, z = SZ[(n + e) % 4], two = n % 4 === 1; if (i * 2.5 - last[e] < z[0] * 2 && !back) continue; const o = w + 2.3 + z[1] + r() * 0.8, h = { kind: 'house', u: a - dv / l * o * q, v: b + du / l * o * q, hw: z[0], hd: z[1], two }; h.a = face(h.u, h.v, a, b); if (n >= 38 || !fits(h, 2.1, 1.6)) continue; h.st = j; LOTS.push(h); n++; last[e] = i * 2.5; } }
  // the Town Hall is broader than the plot that was measured out for it, so it stands closer to the square; the farm is the last plot, in the north meadow
  Object.assign(LOTS[0], { was: { ...LOTS[0] }, u: -16.6, v: -24.8, a: face(-16.6, -24.8, 0, -1), hw: 7.8, hd: 5.6 }); for (const [i, l] of [[LOTS.findIndex((q) => q.kind === 'market'), { kind: 'store', u: -29.4, v: 20.2, a: face(-29.4, 20.2, -8, 5), hw: 6.8, hd: 5.2 }], [LOTS.findIndex((q) => q.kind === 'healer'), { kind: 'clinic', u: 31.6, v: -68, a: face(31.6, -68, 33.4, -80), hw: 7.1, hd: 5.4 }], [LOTS.findIndex((q) => q.kind === 'tailor'), { kind: 'fish', u: -59.2, v: -0.7, a: 0.03, hw: 6.8, hd: 5.5, yard: 2 }]]) Object.assign(LOTS[i], { was: { ...LOTS[i] } }, l); // three ordinary plots that were given to the shopkeeper, the doctor and the fisherman later on
  LOTS.push({ kind: 'farm', u: 46, v: -96, a: face(46, -96, 45, -76), hw: 5.6, hd: 5, yard: 6.4 });
  LOTS.forEach((l, i) => { l.id = i; l.lv = level(l.u, l.v); l.x = l.u + VIL.x; l.z = l.v + VIL.z; l.y = VIL.y + FRONTS.slice(0, l.lv).reduce((q, f) => q + f[1], 0) + ({ bakery: 0.67, pets: 0.67, quest: 1.24, farm: 0.3, store: 1.24, clinic: 1.24, fish: 2.3 }[l.kind] ?? 0.22); l.seed = r(); }); // the two shops stand on a course of boulders
  for (const l of LOTS) { const d = l.yard || 1.5, c = Math.cos(l.a), s = Math.sin(l.a); if (l.kind === 'station') continue; /* the meadow, where the strawberries grow */ YARDS.push({ x: l.x + s * (l.hd + d), z: l.z + c * (l.hd + d), c, s, hw: ['quest', 'store', 'clinic'].includes(l.kind) ? 3 : 1.7, hd: d + 0.7 }); }
}
// how far from the nearest street, plot or river: below 0 is on one of them
const plots = new Map(); LOTS.forEach((l) => { if (l.kind === 'station') return; const R = hyp(l.hw, l.hd) + 12; for (let i = Math.floor((l.x - R) / 24); i <= Math.floor((l.x + R) / 24); i++) for (let k = Math.floor((l.z - R) / 24); k <= Math.floor((l.z + R) / 24); k++) { const q = i * 4096 + k; if (!plots.has(q)) plots.set(q, []); plots.get(q).push(l); } });
export function lotAt(x, z) { let b = 12; for (const l of plots.get(Math.floor(x / 24) * 4096 + Math.floor(z / 24)) || []) { const c = Math.cos(l.a), s = Math.sin(l.a), a = Math.abs((x - l.x) * c - (z - l.z) * s) - l.hw, d = Math.abs((x - l.x) * s + (z - l.z) * c) - l.hd, e = a > 0 && d > 0 ? hyp(a, d) : Math.max(a, d); if (e < b) b = e; } return b; }
// the strawberry field beside the farm
const FL = LOTS[LOTS.length - 1]; export const FIELD = { x: VIL.x + 64.5, z: VIL.z - 97.5, a: FL.a, hw: 9.6, hd: 7 };
export const fieldAt = (x, z) => { const dx = x - FIELD.x, dz = z - FIELD.z; if (Math.abs(dx) + Math.abs(dz) > 40) return 12; const c = Math.cos(FIELD.a), s = Math.sin(FIELD.a); return Math.max(Math.abs(dx * c - dz * s) - FIELD.hw, Math.abs(dx * s + dz * c) - FIELD.hd); };
export const openAt = (x, z) => Math.min(paved(x, z), lotAt(x, z), fieldAt(x, z));
// the lane from the garden path is graded evenly between the two heights
export const LANE_END = { x: VIL.x + 46, z: VIL.z - 262, y: VIL.y }; const L0 = STREETS[0].p;
export function laneY(z) { return lerp(LANE_END.y, VIL.y, smooth(0, 1, sat((z - LANE_END.z) / (VIL.z - 118 - LANE_END.z)))); } void L0;
export const lot = (k) => LOTS.find((l) => l.kind === k);
export { rivD, ring, YARDS, TAU };
