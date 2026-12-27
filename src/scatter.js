// Streams vegetation tiles in rings around the camera and gives nearby plants real collision.
import * as THREE from 'three';
import { SP, MAT, KIN, bladeCurve, stemC } from './flora.js';
import { windDepth, toon, noiseAt } from './materials.js';
import { height, trailEdge, trackAt, wildAt, LANE, TRAILS, streamAt, shore, regW, boxW, R, HILL, CRAG, RAIL, PIT, MOUND, ST, BEDS } from './layout.js';
import { VIL, vilW, laneW, openAt, paved, lotAt, ring, terrace } from './vilmap.js';
import { hasCave, cave } from './caves.js';
import { addShape, removeShape, capsule, ellipsoid, sphere } from './physics.js';
import { G } from './g.js';
import { rng, hash2, n2, smooth, sat, lerp, hyp, TAU } from './util.js';

// from a plant's own space (out, up, across; 1 = its height) to the world
export const local = (it) => { const { x, y, z, s } = it, c = Math.cos(it.yaw), n = Math.sin(it.yaw), a = Math.sin(it.lean), b = Math.cos(it.lean); return (o, u, w = 0) => { const X = o * b + u * a, Y = u * b - o * a; return [x + (X * c + w * n) * s, y + Y * s, z + (-X * n + w * c) * s]; }; };
// the solid run of a blade or flower: points up the stem (p), how high each is on the plant (u), thickness (r) and the flower on top
export function limb(it) {
  const S = SP[it.sp], s = it.s, at = local(it), p = [at(0, 0)], u = [0], r = [];
  if (S.col === 'blade') { const w = 0.052 * s * 0.42; for (const t of [0.28, 0.55, 0.8, 0.97]) { const k = bladeCurve(S.v, t); p.push(at(k[0], k[1])); u.push(k[1]); r.push([Math.max(0.5, w * (1.05 - t * 0.45)), Math.max(0.4, w * (0.8 - t * 0.5))]); } return { p, u, r }; }
  for (const t of [0.5, 0.94]) { const k = stemC(t); p.push(at(k[0], k[1], k[2])); u.push(k[1]); r.push([Math.max(0.45, s * 0.014), Math.max(0.4, s * 0.011)]); } if (!S.hr) return { p, u, r };
  const o = at(0, 0), q = at(0, Math.cos(S.tilt || 0), Math.sin(S.tilt || 0)), n = [0, 1, 2].map((i) => (q[i] - o[i]) / s), c = p[2].map((v, i) => v + n[i] * s * 0.01); return { p, u, r, head: { c, n, u: u[2], R: s * S.hr * 0.9, h: s * (S.ball ? S.hr * 0.9 : 0.03), r: S.btn && s * S.btn[0], k: S.btn && s * S.btn[1] } };
}
// distance to a flower's face: a round plate, with the raised button in its middle
export const bloom = (x, y, z, n, h) => { const d = plate(x, y, z, n, h.R, h.h); return h.r ? Math.min(d, plate(x, y, z, n, h.r, h.k)) : d; };
// distance to a thin round plate facing n
export const plate = (x, y, z, n, R, h) => { const v = x * n[0] + y * n[1] + z * n[2], k = Math.max(0, x * x + y * y + z * z - v * v) / (R * R), w = v * v / (h * h), l = Math.sqrt(k + w); return l < 1e-4 ? -h : l * (l - 1) / Math.sqrt(k / (R * R) + w / (h * h)); };
const E = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), QY = new THREE.Quaternion(), EU = new THREE.Euler(), P = new THREE.Vector3(), SC = new THREE.Vector3();
export const BLOCKS = []; // {x,z,r} landmark footprints with no wild plants
const inside = (b, x, z, p) => (b.x0 !== undefined ? x > b.x0 - p && x < b.x1 + p && z > b.z0 - p && z < b.z1 + p : (x - b.x) * (x - b.x) + (z - b.z) * (z - b.z) < (b.r + p) * (b.r + p));
const CL = 96, PAD = 10; let grid = null, gn = -1; // footprints sorted into squares, because every plant asks
export const reblock = () => { gn = -1; };
export function blocked(x, z, p = 0) {
  if (p > PAD) { for (const b of BLOCKS) if (inside(b, x, z, p)) return true; return false; }
  if (gn !== BLOCKS.length) { grid = new Map(); gn = BLOCKS.length; for (const b of BLOCKS) { const X0 = b.x0 ?? b.x - b.r, X1 = b.x1 ?? b.x + b.r, Z0 = b.z0 ?? b.z - b.r, Z1 = b.z1 ?? b.z + b.r; for (let i = Math.floor((X0 - PAD) / CL); i <= Math.floor((X1 + PAD) / CL); i++) for (let k = Math.floor((Z0 - PAD) / CL); k <= Math.floor((Z1 + PAD) / CL); k++) { const q = i * 4096 + k, l = grid.get(q); if (l) l.push(b); else grid.set(q, [b]); } } }
  const l = grid.get(Math.floor(x / CL) * 4096 + Math.floor(z / CL)); if (l) for (const b of l) if (inside(b, x, z, p)) return true; return false;
}
// the short grass between a house and its path: [x, z, X, Z, r]. Only small plants grow here, so the front door can be seen.
export const LAWNS = [], mown = (x, z) => { for (const l of LAWNS) { const m = (l[0] + l[2]) / 2, k = (l[1] + l[3]) / 2; if (Math.abs(x - m) > l[5] || Math.abs(z - k) > l[5]) continue; const dx = l[2] - l[0], dz = l[3] - l[1], t = Math.max(0, Math.min(1, ((x - l[0]) * dx + (z - l[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - l[0] - dx * t, z - l[1] - dz * t) < l[4]) return true; } return false; };
function envAt(x, z) {
  // E.e: how far outside the nearest path (below 0 is on it); E.sd, E.pd: the same for the stream and the ponds
  E.x = x; E.z = z; E.e = trailEdge(x, z); E.w = E.e < 60 ? wildAt(x, z) : 0; const s = streamAt(x, z); E.sd = s.d > 1e8 ? 99 : s.d - s.w; E.pd = Math.min(160, shore(x, z).d); E.hd = hyp(x - HILL.x, z - HILL.z) / HILL.r;
  E.mush = regW(R.mush, x, z); E.spider = regW(R.spider, x, z); E.farm = regW(R.farm, x, z); E.tree = regW(R.tree, x, z); E.trash = regW(R.trash, x, z); E.play = z < -700 ? regW(R.play, x, z) : 0; E.flower = z < -500 ? regW(R.flower, x, z) : 0;
  E.lawn = z < -2980 ? boxW(x, z, -800, 800, -4500, -3040, 30) : z < -780 ? boxW(x, z, -1760, 1960, -1900, -830, 30) : 0;
  E.pine = x < -2300 ? regW(R.pine, x, z) : 0; E.camp = z > 2500 && x < -900 ? regW(R.camp, x, z) : 0; E.picnic = z > 2500 ? regW(R.picnic, x, z) : 0; E.site = x > 3200 ? regW(R.site, x, z) : 0; E.fair = x > 3200 && z > 2000 ? regW(R.fair, x, z) : 0; E.crag = x < -1700 && z < -3000 ? hyp(x - CRAG.x, z - CRAG.z) / CRAG.r : 9; E.rail = x > 5100 ? Math.abs(x - RAIL.x) : 999; E.bed = 0; if (E.flower) for (const b of BEDS) E.bed = Math.max(E.bed, boxW(x, z, b[0] - b[2] + 8, b[0] + b[2] - 8, b[1] - b[3] + 8, b[1] + b[3] - 8, 3));
  E.v = Math.max(vilW(x, z), laneW(x, z)); E.o = E.v > 0 ? openAt(x, z) : 99;
  E.no = (x > ST.a - 14 && x < ST.d + 14) || (x > -900 && x < 900 && z < -1880 && z > -3040) || (Math.max(Math.abs(x - 1250), Math.abs(z + 1500)) < 172) || E.rail < 118 || (Math.abs(x) < 74 && z < -2840 && z > -3140) || (x > PIT[0] - 16 && x < PIT[1] + 16 && z > PIT[2] - 16 && z < PIT[3] + 16); return E;
}
const pick = (r, l) => { let t = 0; for (let i = 1; i < l.length; i += 2) t += l[i]; r *= t; for (let i = 1; i < l.length; i += 2) { r -= l[i]; if (r <= 0) return l[i - 1]; } return l[0]; };

// in the village: a wall of tall grass round the outside, big daisies between the houses, small flowers along the walls
function hedge(e, r, put) {
  const { x, z } = e, u = x - VIL.x, v = z - VIL.z, d = hyp(u, v), a = r(); if (e.o < 3.2 || e.sd < 2.4 || steep(u, v)) return;
  if (e.o < 11.5 && v < -VIL.r) { if (a < 0.14) put(r() < 0.6 ? 'violet' : 'fern', x, z, 4 + r() * 5); return; }
  if (d > 101 + n2(x * 0.05, z * 0.05) * 10 && e.o > 5.5) { if (a < 0.42) blades(e, r, put, 0.95, 52, 3); else if (a < 0.6) put('daisy', x, z, 30 + r() * 26); else if (a < 0.72) put('fernB', x, z, 11 + r() * 9); else if (a < 0.8) put('rock' + (r() * 4 | 0), x, z, 2.5 + r() * 5, 1); return; }
  if (e.o < 5 || blocked(x, z, 3)) return; if (a < 0.16) put('daisy', x, z, 17 + r() * 21); else if (a < 0.24) put('blade' + (r() * 4 | 0), x, z, 24 + r() * 26, 0, null, r() * TAU, 0.06 + r() * 0.14); else if (a < 0.33) put('bush', x, z, 6 + r() * 5); else if (a < 0.4) put('fernB', x, z, 7 + r() * 6); else if (a < 0.48) put('rock' + (r() * 4 | 0), x, z, 1.4 + r() * 2.6, 1);
}
const steep = (u, v) => { const d = ring(u, v); return d > 100 && Math.abs(terrace(u, v - 1.6) - terrace(u, v + 1.6)) > 0.8; };
function posy(e, r, put) {
  const { x, z } = e, a = r(); if (e.o < 0.7 || e.sd < 1.6 || steep(x - VIL.x, z - VIL.z) || blocked(x, z, 0.6)) return; const w = lotAt(x, z), p = paved(x, z);
  if (w < 2.6 && p > 0.9) { if (a < 0.5) put('violet', x, z, 1.5 + r() * 1.3); else if (a < 0.8) put('white', x, z, 1.1 + r() * 0.9); else if (a < 0.92) put('fern', x, z, 1.8 + r() * 1.6); else put('clover', x, z, 1.2 + r()); return; }
  if (p < 2.2) { if (a < 0.24) put('gtuft', x, z, 0.8 + r() * 1.1); else if (a < 0.36) put('peb' + (r() * 4 | 0), x, z, 0.25 + r() * 0.7, 1); else if (a < 0.48) put('white', x, z, 1 + r() * 0.8); return; }
  if (a < 0.2) put('tufM', x, z, 1.8 + r() * 2.6); else if (a < 0.36) put('clover', x, z, 1.2 + r() * 2); else if (a < 0.5) put(r() < 0.5 ? 'violet' : 'white', x, z, 1.6 + r() * 2); else if (a < 0.6) put('fern', x, z, 2.4 + r() * 4); else if (a < 0.66) put('sorrel', x, z, 2.4 + r() * 2.4); else if (a < 0.7) put('shS', x, z, 1.6 + r() * 1.8); else if (a < 0.76) put('peb' + (r() * 4 | 0), x, z, 0.4 + r() * 1.5, 1);
}

// --- what grows where -------------------------------------------------------
function giant(e, r, put) {
  const { x, z } = e; if (e.no) return; if (e.v > 0.3) return hedge(e, r, put); if (blocked(x, z, 6) || mown(x, z)) return; const c = n2(x * 0.011, z * 0.011) * 0.6 + n2(x * 0.034 + 5, z * 0.034) * 0.4, a = r();
  if (e.bed > 0.5) { if (r() < 0.95) { const k = Math.floor((x + 3000) / 150) + Math.floor((z + 3000) / 110) * 3, F = ['tulipR', 'lavender', 'rose', 'tulipP', 'sunflower', 'tulipY', 'daisy']; put(F[(k + (r() < 0.12 ? 1 : 0)) % 7], x, z, F[k % 7] === 'sunflower' ? 130 + r() * 60 : 55 + r() * 45); } return; }
  if (e.farm > 0.5) { if (e.e < 26) return; const row = Math.round((x - 30) / 120), rx = 30 + row * 120, zz = Math.round(z / 46) * 46; if (Math.abs(x - rx) < 60 && r() < 0.62) { const k = ((row % 5) + 5) % 5, id = ['pumpkin', 'carrot', 'cabbage', 'tomato', 'corn'][k]; put(id, rx + (r() - 0.5) * 6, zz + (r() - 0.5) * 8, [58, 78, 52, 105, 165][k] * (0.75 + r() * 0.45), 0, `f${row},${zz}`); } return; }
  if (e.e < 38 && e.w > 0.5 && e.sd > 6 && e.pd > 6 && e.hd > 1.15 && r() < 1.03 - Math.max(0, e.e) * 0.008) return bank(e, r, put);
  const near = Math.min(e.sd < 0 ? 0 : e.sd, 60), clear = smooth(0.4, 17.4, e.e) * smooth(3, 22, near) * smooth(-2, 26, e.pd);
  if (e.pd > -26 && e.pd < 9 && e.pd < 160) { if (r() < 0.16) put('cattail', x, z, 70 + r() * 60); if (r() < 0.14) put('rock' + (r() * 4 | 0), x, z, 5 + r() * 14, 1); return; }
  if (e.sd < 12 && e.sd > -5) { if (r() < 0.62) put('rock' + (r() * 4 | 0), x, z, 3 + r() * r() * 13, 1); return; }
  if (e.hd < 1.12) { if (e.hd > 0.95 && r() < 0.3) put('rock' + (r() * 4 | 0), x, z, 3 + r() * 8, 1); return; }
  if (e.mush > 0.35) { if (e.e < 3.4) return; const big = a < 0.006 * e.mush, ring = n2(x * 0.018 + 40, z * 0.018); if (big || a < (ring > 0.1 ? 0.13 : 0.02) * e.mush) { put(['shA', 'shB', 'shC', 'shD', 'shE'][(hash2(x / 90, z / 90) + (r() < 0.25 ? 1 : 0)) % 5], x, z, big ? 105 + r() * 95 : 14 + r() * r() * 58, 0); } else if (a > 0.5 && a < 0.6) put('rock' + (r() * 4 | 0), x, z, 5 + r() * 16, 1); else if (a > 0.975) blades(e, r, put, 0.7, 34, 3); return; }
  if (e.spider > 0.4) { if (a < 0.22) put('rock' + (r() * 4 | 0), x, z, 6 + r() * 26, 1); else if (a > 0.9) blades(e, r, put, 0.6, 46, 2); return; }
  if (e.crag < 1.25) { if (e.e < 3.4) return; if (a < 0.09) put(pick(r(), ['daisy', 3, 'lavender', 5, 'tulipP', 2, 'puff', 1]), x, z, 24 + r() * 26); else if (a > 0.9) put('rock' + (r() * 4 | 0), x, z, 4 + r() * 13, 1); return; }
  if (e.pine > 0.35) { if (e.e < 3.4) return; if (a < 0.035) put(['shA', 'shC', 'shE'][hash2(x / 70, z / 70) % 3], x, z, 16 + r() * 30); else if (a < 0.13) put('rock' + (r() * 4 | 0), x, z, 4 + r() * r() * 26, 1); else if (a > 0.955) blades(e, r, put, 0.7, 44, 2); return; }
  if (e.site > 0.35) { if (a < 0.12) put('rock' + (r() * 4 | 0), x, z, 3 + r() * r() * 22, 1); else if (a > 0.965 && e.e > 5.4 && hyp(x - MOUND.x, z - MOUND.z) > MOUND.r) blades(e, r, put, 0.6, 46, 3); return; }
  if (e.fair > 0.35) { if (a < 0.03) put('daisy', x, z, 26 + r() * 20); else if (a > 0.955 && e.e > 5.4) blades(e, r, put, 0.55, 42, 3); return; }
  if (e.camp > 0.35 && hyp(x - R.camp.x, z - R.camp.z) < 400) { if (a < 0.05) put('rock' + (r() * 4 | 0), x, z, 3 + r() * 12, 1); else if (a > 0.95 && e.e > 5.4) blades(e, r, put, 0.7, 50, 3); return; }
  if (e.lawn > 0.5) { if (e.e < 1.5) return; if (e.play > 0.5 ? a < 0.1 : a < 0.022) put(r() < 0.6 ? 'dandelion' : r() < 0.5 ? 'daisy' : 'puff', x, z, 26 + r() * 22); else if (e.play > 0.5 && a > 0.88 && e.e > 3.4) blades(e, r, put, 0.5, 34); return; }
  if (e.trash > 0.4) { if (a < 0.1) put('rock' + (r() * 4 | 0), x, z, 3 + r() * 10, 1); else if (a > 0.86 && e.e > 5.4) blades(e, r, put, 0.6, 50, 2); return; }
  if (clear < 0.25) { if (e.e < 7.4 && e.e > -0.6 && a < 0.09) put('rock' + (r() * 4 | 0), x, z, 2 + r() * 5, 1); return; }
  // meadow proper: thickets, glades, flowers
  const open = 1 - smooth(60, 330, hyp(x - 25, (z + 95) * 0.75)), dens = sat(smooth(-0.22, 0.28, c) * (1 - open * 0.72) + 0.1) * clear * (e.tree > 0.4 ? 0.35 : 1) * smooth(1.05, 1.5, e.hd);
  if (a < dens) blades(e, r, put, 1, lerp(66, 46, open));
  else if (e.picnic > 0.3 && a < dens + 0.2) put(pick(r(), ['daisy', 6, 'tulipR', 2, 'tulipY', 2, 'lavender', 2, 'puff', 1]), x, z, 40 + r() * 46);
  else if (a < dens + 0.085) { if (!sight(x, z) || r() < 0.3) put(pick(r(), ['daisy', 5, 'dandelion', 5, 'puff', 3]), x, z, 44 + r() * 50); }
  else if (a < dens + 0.13) put('rock' + (r() * 4 | 0), x, z, 3 + r() * r() * 16, 1);
}
// the soft mossy banks beside every track: ferns, bilberry, slate, and gloom behind them
function bank(e, r, put) {
  const { x, z } = e, q = e.e, a = r(), g = n2(x * 0.017 + 60, z * 0.017) * 0.5 + 0.5, low = sight(x, z) ? 0.45 : 1;
  if (q < -5) { if (a < 0.045 && trackAt(x, z).d > LANE + 6) put(r() < 0.6 ? 'slab' + (r() * 2 | 0) : 'rock' + (r() * 4 | 0), x, z, 1.6 + r() * r() * 5.5, 1); return; } // loose stones on the path
  if (q < 5) { if (a < 0.13) put('slab' + (r() * 2 | 0), x, z, 1.6 + r() * 3.2, 1); return; }
  if (a < 0.1) { put(r() < 0.65 ? 'slab' + (r() * 2 | 0) : 'rock' + (r() * 4 | 0), x, z, 3 + r() * r() * 11, 1); return; }
  if (q < 10) { if (a < 0.22) put('sprig', x, z, (8 + r() * 9) * low); else if (a < 0.3) put('fernB', x, z, (10 + r() * 9) * low); return; }
  if (a < 0.2 + g * 0.42) put('fernB', x, z, (24 + r() * 30) * low * (q < 16 ? 0.62 : 1)); else if (a < 0.72) put(r() < 0.7 ? 'sprig' : 'bush', x, z, (18 + r() * 24) * low); else if (a < 0.76 && low === 1) blades(e, r, put, 0.62, 52, 2);
}
function verge(e, r, put) { // small things on and beside the path
  const { x, z } = e, q = e.e, a = r(), c = n2(x * 0.045 + 20, z * 0.045);
  if (q < -1) {
    const d = trackAt(x, z).d, gr = n2(x * 0.021 + 71, z * 0.021) * 0.5 + 0.5, side = smooth(-26, -2, q); // gravel in drifts, kicked clear of the wheel tracks; green at the sides
    if (a < 0.13) put('peb' + (r() * 4 | 0), x, z, 0.16 + r() * r() * 0.75, 1); else if (a < 0.13 + gr * 0.2 && d > LANE - 2) put('peb' + (r() * 4 | 0), x, z, 0.5 + r() * r() * 2.7, 1);
    else if (a > 0.985) put('dry', x, z, 4 + r() * 6); else if (a > 0.978 && d > LANE) put('twig' + (r() * 2 | 0), x, z, 9 + r() * 16); else if (a > 0.95 - side * 0.12 && d > LANE && r() < 0.15 + side) put(r() < 0.75 ? 'gtuft' : 'sorrelL', x, z, 1.8 + r() * (2 + side * 3)); return;
  }
  if (q < 3) { if (a < 0.16) put('peb' + (r() * 4 | 0), x, z, 0.3 + r() * r() * 1.8, 1); else if (a < 0.24) put('gtuft', x, z, 2 + r() * 3); else if (a < 0.28) put('sorrelL', x, z, 2.4 + r() * 2); else if (a < 0.3) put('dry', x, z, 3 + r() * 4); return; }
  if (a < 0.17 + c * 0.16) put(r() < 0.45 ? 'sorrel' : 'sorrelL', x, z, 3.8 + r() * 4.6); else if (a < 0.38) put('gtuft', x, z, 3 + r() * r() * 9); else if (a < 0.4 + Math.max(0, -c) * 0.07) put('shS', x, z, 4 + r() * 4.5); else if (a < 0.47) put('peb' + (r() * 4 | 0), x, z, 0.5 + r() * r() * 2.6, 1); else if (a < 0.5) put('dry', x, z, 4 + r() * 5); else if (a < 0.525) put('twig' + (r() * 2 | 0), x, z, 12 + r() * 18); else if (a < 0.545) put('violet', x, z, 3.4 + r() * 2.6); else if (a < 0.556) put('dewleaf', x, z, 7 + r() * 5); else if (a < 0.6) put('fern', x, z, 5 + r() * 7);
}
// fallen branches lying on the paths, to bounce over or steer around
const ACROSS = new Map(); TRAILS.forEach((p, k) => { const r = rng(k * 71 + 5); let s = 60 + r() * 60; while (s < p.len - 40) { let i = 1; while (p.s[i] < s) i++; const a = p[i - 1], b = p[i], t = (s - p.s[i - 1]) / (p.s[i] - p.s[i - 1]), l = p.s[i] - p.s[i - 1], o = r() < 0.4 ? 0 : (r() - 0.5) * 1.5 * p.w, x = lerp(a[0], b[0], t) - (b[1] - a[1]) / l * o, z = lerp(a[1], b[1], t) + (b[0] - a[0]) / l * o; if (wildAt(x, z) > 0.5) { const q = Math.floor(x / 128) + ',' + Math.floor(z / 128); let L = ACROSS.get(q); if (!L) ACROSS.set(q, L = []); L.push({ sp: 'log' + (r() * 2 | 0), x, z, s: 24 + r() * 13, key: `t${k}_${Math.round(s)}`, yaw: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) + Math.PI / 2 + (r() - 0.5) * (Math.abs(o) > 14 ? 2.6 : 0.5) }); } s += 80 + r() * 130; } });
const sight = (x, z) => { if (z > 104 || z < -190) return false; const d = Math.max(0, 84 - z), a = x / (d + 6); return hyp(x, z - 78) < 64 || (a > -0.62 && a < 0.66 && d < 215 && !(a > 0.42 && d > 150)); }; // keep the opening vista open
function blades(e, r, put, k, h, n0) { if (sight(e.x, e.z)) { if (hyp(e.x, e.z - 78) > 60 && r() < 0.3 && e.sd > 12) put('daisy', e.x, e.z, 14 + r() * 16); return; } const n = n0 || 3 + (r() * 4 | 0), a0 = r() * TAU; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU + r() * 0.8, d = 1.5 + r() * 4.5, s = h * k * (0.6 + r() * 0.95); put('blade' + pick(r(), [0, 3, 1, 4, 2, 3, 3, 1.6]), e.x + Math.cos(a) * d, e.z + Math.sin(a) * d, s, 0, null, -a + (r() - 0.5) * 0.5, 0.05 + r() * 0.16); } }
// what grows on the bed of the pond, the lake, the brook and the river
function wetland(e, big, put) {
  const { x, z } = e; let dp; if (e.pd < -5) { const P = shore(x, z).P; dp = P.level - height(x, z); } else if (e.sd < -0.5) { const s = streamAt(x, z); dp = s.y - 0.45 - height(x, z); } else return; if (dp < 0.35) return;
  const h = hash2(x * 9.1, z * 8.3), a = (h % 1009) / 1009, q = ((h >>> 11) % 997) / 997, w = ((h >>> 5) % 911) / 911, g = n2(x * 0.021 + 9, z * 0.021) * 0.6 + n2(x * 0.06, z * 0.06 + 4) * 0.4, key = 'w' + (x * 8 | 0) + '_' + (z * 8 | 0), set = (sp, s) => put(sp, x, z, s, 0, key, w * TAU, (q - 0.5) * 0.3);
  if (e.pd < -5) { if (blocked(x, z, 1)) return; if (big) { if (a < 0.62 + g * 0.6) set(g < -0.12 || q > 0.86 ? 'weedY' : 'weed', Math.min(dp * (0.42 + q * 0.5), 26 + w * 34)); } else if (dp < 46 && a < 0.2 + g * 0.16) set(w > 0.62 ? 'weedY' : 'weed', Math.min(dp * (0.3 + q * 0.5), 5 + w * 13)); return; }
  if (trailEdge(x, z) < 3) return; if (!big && a < 0.66 + g * 0.5) for (let i = 0; i < 4; i++) { const u = x + Math.cos(w * 9 + i * 1.7) * i * 0.9, v = z + Math.sin(w * 9 + i * 1.7) * i * 0.9, s = streamAt(u, v), t = s.y - 0.45 - height(u, v); if (s.d < s.w && t > 0.3) put((h >>> i) % 5 > 2 ? 'weedY' : 'weed', u, v, Math.min(t * (0.55 + ((h >>> (i * 3)) % 9) * 0.05), 7), 0, key + i, w * TAU + i * 2, 0.1); } // never above the surface
}
function mid(e, r, put) {
  const { x, z } = e; if (e.no) return; if (e.v > 0.3) return posy(e, r, put); if (blocked(x, z, 2)) return; const a = r(), c = n2(x * 0.03 + 40, z * 0.03); if (mown(x, z)) { if (e.e > 3 && e.lawn < 0.5) { if (a < 0.16) put('gtuft', x, z, 1.6 + r() * 1.8); else if (a < 0.24) put('peb' + (r() * 4 | 0), x, z, 0.4 + r() * 1.4, 1); else if (a < 0.28) put('white', x, z, 1.4 + r()); } else if (e.lawn > 0.5 && a < 0.8) put('lawn', x, z, 2.6 + r() * 1.4, 0, null, r() * TAU); return; }
  if (e.hd < 1.02) { if (a < 0.1) put('peb' + (r() * 4 | 0), x, z, 0.5 + r() * 1.8, 1); return; }
  if (e.sd < 2.5) { if (e.sd > -9 && a < 0.4) put('peb' + (r() * 4 | 0), x, z, 0.6 + r() * 2.6, 1); return; } if (e.pd < 4) { if (a < 0.14) put('peb' + (r() * 4 | 0), x, z, 1 + r() * 4, 1); return; }
  if (e.e < 35.4 && e.w > 0.5) return verge(e, r, put);
  if (e.e < -1.6) { if (a < 0.16) put('peb' + (r() * 4 | 0), x, z, 0.25 + r() * r() * 1.5, 1); return; }
  if (e.lawn > 0.5) { if (e.bed > 0.3) { if (a < 0.2) put('clover', x, z, 3 + r() * 3); return; } if (e.play > 0.5 && c > 0) { if (a < 0.4) put('tufM', x, z, 4 + r() * 8); return; } if (a < 0.93) put('lawn', x, z, 6.5 + r() * 2.6, 0, null, r() * TAU); else if (a < 0.95) put('clover', x, z, 4 + r() * 4); return; }
  if (e.mush > 0.35) { const g = n2(x * 0.014 + 21, z * 0.014 + 5); if (a < (c > 0 ? 0.2 : 0.05)) put('shS', x, z, 2 + r() * r() * 12); else if (a < (g > 0.25 ? 0.24 : 0.202)) { if (a > 0.2) put('fern', x, z, 7 + r() * 13); } else if (a > 0.3 && a < 0.31) put('dry', x, z, 9 + r() * 9); else if (a > 0.44 && a < 0.452) put('twig' + (r() * 2 | 0), x, z, 22 + r() * 30); else if (a > 0.6 && a < 0.67) put('clover', x, z, 1.5 + r() * 2.5); return; }
  if (e.spider > 0.4) { if (a < 0.1) put('twig' + (r() * 2 | 0), x, z, 24 + r() * 40); else if (a < 0.2) put('dry', x, z, 10 + r() * 14); else if (a < 0.3) put('peb' + (r() * 4 | 0), x, z, 1 + r() * 4, 1); return; }
  if (e.farm > 0.5) { if (a < 0.1) put('tufM', x, z, 3 + r() * 6); else if (a < 0.2) put('peb' + (r() * 4 | 0), x, z, 0.6 + r() * 2.5, 1); return; }
  if (e.trash > 0.5) { if (a < 0.14) put('tufM', x, z, 3 + r() * 8); else if (a < 0.26) put('peb' + (r() * 4 | 0), x, z, 0.6 + r() * 3, 1); else if (a < 0.31) put('dry', x, z, 10 + r() * 10); return; }
  if (e.tree > 0.35) { const g = n2(x * 0.011 + 7, z * 0.011 - 3) * 0.5 + 0.5; if (a < 0.008 + g * 0.024) put('dry', x, z, 9 + r() * 13); else if (a > 0.945 && g > 0.45) put('fern', x, z, 12 + r() * 20); else if (a > 0.2 && a < 0.225) put('twig' + (r() * 2 | 0), x, z, 22 + r() * 36); else if (a > 0.3 && a < 0.5) put('tufM', x, z, 3 + r() * 8); else if (a > 0.5 && a < 0.55) put('shS', x, z, 3 + r() * 7); return; }
  if (e.crag < 1.25) { if (a < 0.16) put('peb' + (r() * 4 | 0), x, z, 0.8 + r() * 4, 1); else if (a < 0.34) put(c > 0 ? 'violet' : 'white', x, z, 2.6 + r() * 3.4); else if (a < 0.5) put('tufM', x, z, 2 + r() * 6); else if (a < 0.53) put('fern', x, z, 7 + r() * 9); return; }
  if (e.pine > 0.35) { const g = n2(x * 0.013 + 3, z * 0.013) * 0.5 + 0.5; if (a < 0.03 + g * 0.05) put('fern', x, z, 11 + r() * 20); else if (a < 0.13) put('shS', x, z, 2.4 + r() * 7); else if (a < 0.16) put('twig' + (r() * 2 | 0), x, z, 24 + r() * 40); else if (a < 0.18) put('dry', x, z, 8 + r() * 10); else if (a < 0.3) put('tufM', x, z, 3 + r() * 8); else if (a < 0.36) put('peb' + (r() * 4 | 0), x, z, 0.8 + r() * 3, 1); return; }
  if (e.site > 0.35) { if (a < 0.17) put('peb' + (r() * 4 | 0), x, z, 0.8 + r() * r() * 5, 1); else if (a < 0.24) put('tufM', x, z, 3 + r() * 7); return; }
  if (e.fair > 0.35) { if (a < 0.3) put('tufM', x, z, 2.2 + r() * 5); else if (a < 0.36) put('clover', x, z, 1.6 + r() * 3); else if (a < 0.4) put('peb' + (r() * 4 | 0), x, z, 0.6 + r() * 2, 1); return; }
  if (e.camp > 0.35 && hyp(x - R.camp.x, z - R.camp.z) < 330) { if (a < 0.13) put('peb' + (r() * 4 | 0), x, z, 0.7 + r() * 3, 1); else if (a < 0.25) put('tufM', x, z, 3 + r() * 6); else if (a < 0.28) put('twig' + (r() * 2 | 0), x, z, 20 + r() * 30); else if (a < 0.3) put('dry', x, z, 8 + r() * 9); return; }
  const v = n2(x * 0.045 - 20, z * 0.045); if (v > 0.32 && a < 0.42) { put('violet', x, z, 4.2 + r() * 4); return; } if (v < -0.34 && a < 0.45) { put('clover', x, z, 2 + r() * 5); return; }
  if (c > 0.3 && a < 0.35) { put('white', x, z, 1.7 + r() * 1.9); return; }
  if (a < 0.38) put('tufM', x, z, 2.4 + r() * r() * 11); else if (a < 0.45) put('clover', x, z, 1.4 + r() * 3.4); else if (a < 0.485) put('white', x, z, 1.6 + r() * 1.8); else if (a < 0.505) put('peb' + (r() * 4 | 0), x, z, 0.7 + r() * 2.8, 1); else if (a < 0.514) put('shS', x, z, 2.6 + r() * 6); else if (a < 0.52) put('dry', x, z, 10 + r() * 13); else if (a < 0.524) put('twig' + (r() * 2 | 0), x, z, 18 + r() * 24);
}

// One draw call per plant shape: nearby tiles pour their ready-made matrices into it whenever the view changes.
const DUMMY = new THREE.Sphere(new THREE.Vector3(), 1e9);
class Batch {
  constructor(parent, geo, mat, cap, depth) { const m = this.m = new THREE.InstancedMesh(geo, mat, cap); m.count = 0; m.visible = false; m.frustumCulled = false; m.boundingSphere = DUMMY; m.matrixAutoUpdate = false; m.receiveShadow = !depth; m.castShadow = !!depth; if (depth && depth !== 1) m.customDepthMaterial = depth; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(m); this.cap = cap; this.n = 0; }
  add(a, n) { if (!n) return 0; if (this.n + n > this.cap) { this.cap = Math.ceil((this.n + n) * 1.5); const o = this.m.instanceMatrix, q = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 16), 16); q.array.set(o.array.subarray(0, this.n * 16)); q.setUsage(THREE.DynamicDrawUsage); this.m.dispose(); this.m.instanceMatrix = q; } this.m.instanceMatrix.array.set(n * 16 === a.length ? a : a.subarray(0, n * 16), this.n * 16); this.n += n; return this.n - n; }
  // one plant moved: send only the stretch of the list that changed
  poke(i, m) { const A = this.m.instanceMatrix, a = A.array, o = i * 16; a[o + 3] = m[0]; a[o + 7] = m[1]; a[o + 11] = m[2]; a[o + 15] = 1 + m[3]; const R = A.updateRanges; let lo = o, hi = o + 16; for (const r of R) { if (r.start < lo) lo = r.start; if (r.start + r.count > hi) hi = r.start + r.count; } if (R.length === 1) { R[0].start = lo; R[0].count = hi - lo; } else { A.clearUpdateRanges(); A.addUpdateRange(lo, hi - lo); } A.needsUpdate = true; }
  end() { const m = this.m; m.count = this.n; m.visible = this.n > 0; if (this.n) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, this.n * 16); m.instanceMatrix.needsUpdate = true; } this.n = 0; }
}
// plants away from the camera never need the see-through dither, which lets the graphics card skip hidden pixels
const plainMat = (m) => { if (m.userData.far) return m.userData.far; const f = toon({ ...m.userData.o, nocam: 1, far: 1 }); f.userData.u.uFadeR = m.userData.u.uFadeR; return (m.userData.far = f); };
const depthMat = (m) => (m.userData.o.wind ? m.userData.dm || (m.userData.dm = windDepth(m)) : 1);

// both versions of every plant material, plus its shadow, ready before play starts
export const plantMats = () => { const o = new Set(); for (const k in SP) { const m = SP[k].mat; o.add(m).add(plainMat(m)); if (SP[k].cast && m.userData.o.wind) o.add(depthMat(m)); } return o; };
class Tile { constructor(tx, tz) { this.tx = tx; this.tz = tz; this.items = []; this.sets = []; this.shapes = null; } }
const FR = new THREE.Frustum(), WC = new THREE.PerspectiveCamera(), PM = new THREE.Matrix4(), DIR = new THREE.Vector3(), BS = new THREE.Sphere();
class Layer {
  constructor(scene, shade, name, size, rad, cand, rule, lod) { Object.assign(this, { scene, shade, name, size, rad, cand, rule, lod }); this.tiles = new Map(); this.q = []; this.ox = 1e9; this.B = new Map(); this.lp = new THREE.Vector3(1e9, 0, 0); this.ld = new THREE.Vector3(); this.dirty = true; this.job = null; }
  begin(tx, tz) {
    const t = new Tile(tx, tz), s = this.size, r = rng(hash2(tx, tz, this.name.charCodeAt(0) * 77)); let n = 0; const seen = new Set(); t.x = tx * s; t.z = tz * s;
    const put = (sp, x, z, sc, sink, key, yaw, lean) => { const id = `${this.name}${tx},${tz},${key || n++}`; if (key) { if (seen.has(key)) return; seen.add(key); } if (this.dead(id)) return; if (G.build?.covers(x, height(x, z), z)) return; if (sink && sp.startsWith('rock') && trackAt(x, z).d < LANE * 0.7 + sc * 1.15) { r(); r(); return; } const y = height(x, z); if (hasCave(x, y, z) && cave(x, y - 2, z) < 3) return; t.items.push({ sp, x, y: y - (sink ? sc * 0.22 : sp[0] === 'b' ? 1.2 : 0.12), z, s: sc, yaw: yaw ?? r() * TAU, lean: lean ?? (sink ? (r() - 0.5) * 0.5 : (r() - 0.5) * 0.16), id, hp: SP[sp].hp }); };
    if (this.name === 'g') for (const q of ACROSS.get(tx + ',' + tz) || []) if (streamAt(q.x, q.z).d > 60 && shore(q.x, q.z).d > 20 && !blocked(q.x, q.z, 8)) put(q.sp, q.x, q.z, q.s, 0, q.key, q.yaw, 0);
    return { t, i: 0, r, put };
  }
  work(j, until) { const s = this.size, { t, r, put } = j; while (j.i < this.cand) { const x = t.x + r() * s, z = t.z + r() * s; this.rule(envAt(x, z), r, put); if (E.pd < -5 || E.sd < -0.5) wetland(E, this.name === 'g', put); if (!(++j.i & 7) && performance.now() > until) return j.i >= this.cand; } return true; }
  mat(it) { QY.setFromEuler(EU.set(0, it.yaw, 0)); Q.setFromEuler(EU.set(it.sp === 'dry' ? it.lean * 2 : 0, 0, -it.lean)); QY.multiply(Q); P.set(it.x, it.y, it.z); SC.setScalar(it.s); return M.compose(P, QY, SC); }
  pack(t) {
    const by = new Map(); let lo = 1e9, hi = -1e9; t.sets.length = 0; for (const it of t.items) { it.set = null; if (it.gone) continue; let l = by.get(it.sp); if (!l) by.set(it.sp, l = []); l.push(it); if (it.y < lo) lo = it.y; if (it.y + it.s > hi) hi = it.y + it.s; }
    for (const [sp, l] of by) { if (this.name === 'm') l.sort((a, b) => b.s - a.s); const set = { sp, n: l.length, far: l.length, a: new Float32Array(l.length * 16) }; l.forEach((it, i) => { this.mat(it).toArray(set.a, i * 16); it.set = set; it.i = i; const w = it.sw?.m, o = i * 16; if (w) { set.a[o + 3] = w[0]; set.a[o + 7] = w[1]; set.a[o + 11] = w[2]; set.a[o + 15] = 1 + w[3]; } }); if (this.name === 'm') { let k = l.length; while (k && l[k - 1].s < 2.6) k--; set.far = k; } t.sets.push(set); }
    if (lo > hi) lo = hi = 0; t.cx = t.x + this.size / 2; t.cz = t.z + this.size / 2; t.cy = (lo + hi) / 2; t.br = Math.hypot(this.size * 0.75, (hi - lo) / 2) + (hi - lo) * 0.3; this.dirty = true;
  }
  batch(sp, k) { const id = sp + k; let b = this.B.get(id); if (!b) { const S = SP[sp], cap = this.name === 'c' ? 4096 : 128; b = k === 'n' ? new Batch(this.scene, S.geo, S.mat, cap) : k === 'h' ? new Batch(this.scene, S.geo, plainMat(S.mat), cap) : k === 'l' ? new Batch(this.scene, S.lo || S.geo, plainMat(S.mat), cap) : new Batch(this.shade, S.sh || S.lo || S.geo, S.mat, cap, depthMat(S.mat)); this.B.set(id, b); } return b; }
  // refill the draw calls from the tiles in view (plus a margin, so small turns cost nothing)
  fill(cam, sc) {
    const c = cam.position; cam.getWorldDirection(DIR); const mv = this.name === 'g' ? 8 : this.name === 'm' ? 4 : 2; if (!this.dirty && c.distanceToSquared(this.lp) < mv * mv && DIR.dot(this.ld) > 0.9965) return false; this.dirty = false; this.lp.copy(c); this.ld.copy(DIR);
    WC.fov = Math.min(150, cam.fov + 12); WC.aspect = cam.aspect * 1.06; WC.near = 0.1; WC.far = 5000; WC.updateProjectionMatrix(); FR.setFromProjectionMatrix(PM.multiplyMatrices(WC.projectionMatrix, cam.matrixWorldInverse));
    const L = this.vis || (this.vis = []); L.length = 0; for (const t of this.tiles.values()) if (t.sets.length) { t.vd = hyp(t.cx - c.x, t.cz - c.z); L.push(t); } L.sort((a, b) => a.vd - b.vd); const half = this.size * 0.71, nr = this.near, lo = this.lod;
    for (const t of L) {
      for (const s of t.sets) s.vb = s.sb = null; BS.center.set(t.cx, t.cy, t.cz); BS.radius = t.br + mv; if (FR.intersectsSphere(BS)) { const k = t.vd - half < nr ? 'n' : lo && t.vd > lo ? 'l' : 'h'; for (const s of t.sets) { const b = s.vb = this.batch(s.sp, k); s.vo = b.add(s.a, s.vn = k === 'l' ? s.far : s.n); } }
      if (sc && this.shadow && hyp(t.cx - sc.x, t.cz - sc.z) < (this.name === 'm' ? sc.r * 0.5 : sc.r + half)) for (const s of t.sets) if (SP[s.sp].cast) { const b = s.sb = this.batch(s.sp, 's'); s.so = b.add(s.a, s.far); } }
    for (const b of this.B.values()) b.end(); return true;
  }
  shapes(t, on) {
    if (on && !t.shapes) { t.shapes = []; for (const it of t.items) if (!it.gone) this.shape(t, it); } else if (!on && t.shapes) { for (const s of t.shapes) removeShape(s); t.shapes = null; for (const it of t.items) it.sh = null; }
  }
  shape(t, it) {
    const S = SP[it.sp], { x, y, z, s, yaw } = it, c = Math.cos(yaw), n = Math.sin(yaw), L = [], md = { item: it, tile: t, layer: this }; if (!S.col) return; const at = local(it);
    if (S.col === 'blade' || S.col === 'flower' || S.col === 'stem') { const l = limb(it); for (let i = 1; i < l.p.length; i++) L.push(capsule(l.p[i - 1], l.p[i], l.r[i - 1][0], l.r[i - 1][1], md)); if (l.head) { const h = l.head, e = h.R; L.push({ ...md, min: [h.c[0] - e, h.c[1] - e, h.c[2] - e], max: [h.c[0] + e, h.c[1] + e, h.c[2] + e], f: (a, b, d) => bloom(a - h.c[0], b - h.c[1], d - h.c[2], h.n, h) }); } }
    else if (S.col === 'rock' || S.col === 'peb') { if (s > 0.8) L.push(ellipsoid(x, y, z, s * 0.93, s * 0.72, s * 0.93, 0, md)); }
    else if (S.col === 'shroom') { const q = S.prof === 0 ? [0.46, 0.79, 0.19] : S.prof === 1 ? [0.355, 0.72, 0.26] : S.prof === 3 ? [0.19, 0.93, 0.08] : [0.55, 0.86, 0.075]; L.push(capsule(at(0, 0), at(0, S.prof === 3 ? 0.84 : 0.66), s * (S.prof === 3 ? 0.03 : 0.13), s * (S.prof === 3 ? 0.025 : 0.1), md)); const p = at(0, q[1]); L.push(ellipsoid(p[0], p[1], p[2], s * q[0], s * q[2], s * q[0], 0, { ...md, bounce: 1 })); if (S.prof < 2) for (const [kx, kz, k] of KIN) { const a = at(kx, 0, kz), t = at(kx, q[1] * k, kz); L.push(capsule(a, t, s * 0.13 * k, s * 0.1 * k, md), ellipsoid(t[0], t[1], t[2], s * q[0] * k, s * q[2] * k, s * q[0] * k, 0, { ...md, bounce: 1 })); } }
    else if (S.col === 'slab') L.push(ellipsoid(x, y, z, s * 0.92, s * 0.33, s * 0.68, yaw, md)); else if (S.col === 'log') { L.push(capsule(at(-0.5, 0), at(0, 0), s * 0.036, s * 0.034, md), capsule(at(0, 0), at(0.5, 0), s * 0.034, s * 0.026, md)); }
    else if (S.col === 'twig') L.push(capsule(at(-0.5, 0.02), at(0.5, 0.02), s * 0.026, s * 0.016, md)); else if (S.col === 'pump') L.push(ellipsoid(x, y + s * 0.37, z, s * 0.52, s * 0.38, s * 0.52, 0, md)); else if (S.col === 'cab') L.push(ellipsoid(x, y + s * 0.32, z, s * 0.5, s * 0.34, s * 0.5, 0, md)); if (it.sp === 'tomato') for (let i = 0; i < 6; i++) { const a = i * 2.1, p = at(Math.cos(a) * 0.16, 0.25 + i * 0.1, Math.sin(a) * 0.16); L.push(ellipsoid(p[0], p[1], p[2], s * 0.095, s * 0.082, s * 0.095, 0, md)); }
    it.sh = L; for (const a of L) t.shapes.push(addShape(a));
  }
  remove(it, t) { it.gone = true; it.sw?.free(); if (it.set) { it.set.a.fill(0, it.i * 16, it.i * 16 + 16); this.dirty = true; } if (it.sh) for (const s of it.sh) removeShape(s); }
  clear(x, y, z, w) { // something now stands where these were growing
    for (const t of this.tiles.values()) { if (x > t.x + this.size || x + w < t.x || z > t.z + this.size || z + w < t.z) continue; let hit = false; for (const it of t.items) { if (it.gone || it.x < x - 0.2 || it.x > x + w + 0.2 || it.z < z - 0.2 || it.z > z + w + 0.2 || it.y > y + w || it.y + 3 < y) continue; if (/^(rock|slab|log)/.test(it.sp) || (it.sp.startsWith('peb') && it.s > 1.3)) continue; if (this !== G.sct.carpet && it.s > 3) G.props.fall(it, t, this); else { this.remove(it, t); hit = true; } } if (hit) this.pack(t); }
  }
  sink(p) { // the ground has gone from under these
    for (const t of this.tiles.values()) { if (p.min[0] > t.x + this.size + 2 || p.max[0] < t.x - 2 || p.min[2] > t.z + this.size + 2 || p.max[2] < t.z - 2) continue; let hit = false; for (const it of t.items) if (!it.gone && it.x > p.min[0] && it.x < p.max[0] && it.z > p.min[2] && it.z < p.max[2] && hasCave(it.x, it.y, it.z) && cave(it.x, height(it.x, it.z) - 0.35, it.z) < 0) { this.remove(it, t); hit = true; } if (hit) this.pack(t); }
  }
  dead() { return false; }
  update(c, budget) {
    const s = this.size, R0 = this.rad, tx = Math.floor(c.x / s), tz = Math.floor(c.z / s), k = Math.ceil(R0 / s);
    if (tx !== this.ox || tz !== this.oz || this.re) { this.ox = tx; this.oz = tz; this.re = false; this.q.length = 0; const jt = this.job?.t; for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) { const X = tx + i, Z = tz + j, d = hyp((X + 0.5) * s - c.x, (Z + 0.5) * s - c.z); if (d < R0 + s * 0.7 && !this.tiles.has(X + ',' + Z) && !(jt && jt.tx === X && jt.tz === Z)) this.q.push([d, X, Z]); } this.q.sort((a, b) => b[0] - a[0]);
      for (const [key, t] of this.tiles) { const d = hyp((t.tx + 0.5) * s - c.x, (t.tz + 0.5) * s - c.z); t.d = d; if (d > R0 + s * 1.7) { this.shapes(t, false); for (const q of t.sets) q.vb = q.sb = null; for (const it of t.items) it.sw?.free(); this.tiles.delete(key); this.dirty = true; } } }
    const until = performance.now() + budget; while ((this.job || this.q.length) && performance.now() < until) { if (!this.job) { const [, X, Z] = this.q.pop(); this.job = this.begin(X, Z); } const j = this.job; if (!this.work(j, until)) break; this.job = null; const t = j.t; t.d = hyp((t.tx + 0.5) * s - c.x, (t.tz + 0.5) * s - c.z); this.tiles.set(t.tx + ',' + t.tz, t); this.pack(t); }
    if (this.col) for (const t of this.tiles.values()) { const d = t.d = hyp((t.tx + 0.5) * s - c.x, (t.tz + 0.5) * s - c.z); if (!t.shapes && d < this.col) { this.shapes(t, true); if (d > s && performance.now() > until) break; } else if (t.shapes && d > this.col * 1.3) this.shapes(t, false); }
  }
}
export class Scatter {
  constructor(world, shade, Q) {
    const scene = this.root = new THREE.Group(); world.add(scene); this.removed = new Map(); this.big = new Layer(scene, shade, 'g', 128, 620, 104, giant, 230); this.mid = new Layer(scene, shade, 'm', 64, 215, 267, mid, 70); this.carpet = new Layer(scene, shade, 'c', 16, 60, 1, null, 0); this.big.col = 190; this.mid.col = 90; this.big.near = 24; this.mid.near = 4; this.carpet.near = 6; this.layers = [this.big, this.mid, this.carpet]; for (const l of this.layers) l.dead = (id) => this.removed.has(id);
    this.carpet.begin = (tx, tz) => ({ t: this.genCarpet(tx, tz) }); this.carpet.work = () => true; this.setQ(Q);
  }
  show(v) { this.root.visible = v; }
  setQ(Q) { const O = this.Q; this.Q = Q; this.big.rad = Q.rBig; this.big.lod = Q.lodBig; this.mid.rad = Q.rMid; this.mid.cand = Math.round(267 * Q.dMid); this.mid.lod = Q.lodMid; this.carpet.rad = Q.rCarpet; this.big.shadow = this.mid.shadow = Q.shadow > 0; const f = (m, r) => m.forEach((k) => MAT[k].userData.u.uFadeR.value.set(r * 0.8, r)); f(['weed'], Math.min(Q.rBig, 300)); f(['blade', 'bloom', 'rock', 'slate', 'shroom', 'veg', 'frond'], Q.rBig); f(['mid', 'leafMid', 'tuftMid', 'lawn', 'pebble', 'shroomS', 'twig', 'herb'], Q.rMid); f(['tuft', 'mossC'], Q.rCarpet);
    // tiles stay where they are when the settings change; only the ones whose density changed grow again
    for (const l of this.layers) { l.re = l.dirty = true; if (O && ((l === this.mid && O.dMid !== Q.dMid) || (l === this.carpet && O.dCarpet !== Q.dCarpet))) { for (const t of l.tiles.values()) l.shapes(t, false); l.tiles.clear(); l.job = null; } } }
  genCarpet(tx, tz) { // tiny ground cover; heights interpolated from a small grid
    const s = 16, t = new Tile(tx, tz), ox = t.x = tx * s, oz = t.z = tz * s, r = rng(hash2(tx, tz, 991)), n = Math.round(s * s * this.Q.dCarpet), G = 9, st = s / (G - 1), H = new Float32Array(G * G); for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) H[j * G + i] = height(ox + i * st, oz + j * st);
    const e = envAt(ox + 8, oz + 8), vil = e.v > 0 && e.o < 12.5, flat = e.lawn > 0.5, bare = e.no || blocked(ox + 8, oz + 8, -4) ? 0 : e.hd < 0.98 ? 0.03 : e.spider > 0.4 ? 0.12 : e.farm > 0.5 ? 0.14 : e.mush > 0.4 ? 0.45 : e.crag < 1.02 ? 0.3 : e.pine > 0.4 ? 0.3 : e.site > 0.4 ? 0.1 : e.fair > 0.4 ? 0.4 : e.camp > 0.4 && hyp(ox - R.camp.x, oz - R.camp.z) < 230 ? 0.15 : e.tree > 0.4 ? 0.5 : e.trash > 0.5 ? 0.2 : flat ? 0.55 : 1; if (bare) for (let i = 0; i < n; i++) { const u = r() * s, v = r() * s, x = ox + u, z = oz + v, q = r(); if (q > bare) continue; const ed = trailEdge(x, z); if (ed < 0.4 + q * 3.5 && !(ed > -30 && !flat && n2(x * 0.055 + 3, z * 0.055) + n2(x * 0.17, z * 0.17) * 0.4 > 0.42 - smooth(-30, -4, ed) * 0.26)) continue; const sm = streamAt(x, z); if (sm.d < sm.w + 0.8 + q * 2) continue; if (vil && openAt(x, z) < 0.35 + q * 0.8) continue; if (e.pd < 30 && shore(x, z).d < 1.5) continue; const gi = Math.min(G - 2, u / st | 0), gj = Math.min(G - 2, v / st | 0), fu = u / st - gi, fv = v / st - gj, k = gj * G + gi; const y = lerp(lerp(H[k], H[k + 1], fu), lerp(H[k + G], H[k + G + 1], fu), fv); const cl = 0.75 + n2(x * 0.16, z * 0.16) * 0.55; const lawnish = flat || e.farm > 0.5, m = lawnish ? 0 : 0.45 * noiseAt(x * 0.0061 + 0.2, z * 0.0061 + 0.2) + 0.55 * noiseAt(x * 0.043 + 0.37, z * 0.043 + 0.37) + (ed > 0 && ed < 14 ? 0.13 : 0); if (!lawnish && (m > 0.36 || (ed < 0 && r() < 0.6))) { t.items.push({ sp: i & 1 ? 'moss1' : 'moss2', x, y: y - 0.06, z, s: (0.42 + r() * 0.5) * (0.8 + 0.5 * cl), yaw: r() * TAU, lean: (r() - 0.5) * 0.4 }); continue; } if (!lawnish && r() < 0.6) continue; t.items.push({ sp: i & 1 ? 'tuft' : 'tuft2', x, y: y - 0.08, z, s: (0.55 + r() * 0.95) * cl, yaw: r() * TAU, lean: (r() - 0.5) * 0.3 }); }
    return t;
  }
  update(cam, ms, sc) { const c = cam.position; this.big.update(c, ms * 0.6); this.mid.update(c, ms * 0.6); this.carpet.update(c, ms * 0.5); let n = 0; const o = this.turn = (this.turn + 1) % 3 || 0; for (let i = 0; i < 3; i++) { const l = this.layers[(i + o) % 3]; if (n < 2 || l.lp.x > 1e8) n += l.fill(cam, sc) ? 1 : 0; } }
  settle(cam, sc) { for (const l of this.layers) { l.update(cam.position, 1e6); l.dirty = true; l.fill(cam, sc); } }
  get pending() { return this.big.q.length + this.mid.q.length; }
}
