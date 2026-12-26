// Every solid thing is a signed-distance shape, so walking, climbing, camera and creatures share one query.
import * as THREE from 'three';
import { height } from './layout.js';
import { cave, hasCave } from './caves.js';

const C = 32, PAD = 4, key = (x, y, z) => (x + 4096) * 67108864 + (y + 512) * 8192 + (z + 4096);
const grid = new Map(); export const dyn = [];
let ID = 1;
export function addShape(s) {
  s.id = ID++; s.cells = []; const { min: a, max: b } = s;
  const x0 = Math.floor((a[0] - PAD) / C), x1 = Math.floor((b[0] + PAD) / C), y0 = Math.floor((a[1] - PAD) / C), y1 = Math.floor((b[1] + PAD) / C), z0 = Math.floor((a[2] - PAD) / C), z1 = Math.floor((b[2] + PAD) / C);
  const hollow = s.surf; // very large boxes only register near their faces
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
    if (hollow && Math.abs(s.f((x + 0.5) * C, (y + 0.5) * C, (z + 0.5) * C)) > C * 0.95 + PAD) continue;
    const k = key(x, y, z); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(s); s.cells.push(l);
  }
  return s;
}
export function removeShape(s) { for (const l of s.cells) { const i = l.indexOf(s); if (i >= 0) { l[i] = l[l.length - 1]; l.pop(); } } s.cells.length = 0; s.dead = true; }
export const sphere = (x, y, z, r, m) => ({ ...m, min: [x - r, y - r, z - r], max: [x + r, y + r, z + r], f: (a, b, c) => Math.sqrt((a - x) * (a - x) + (b - y) * (b - y) + (c - z) * (c - z)) - r });
export const ellipsoid = (x, y, z, rx, ry, rz, yaw = 0, m) => { const c = Math.cos(yaw), s = Math.sin(yaw), R = Math.max(rx, rz), k = Math.min(rx, ry, rz); return { ...m, min: [x - R, y - ry, z - R], max: [x + R, y + ry, z + R], f: (a, b, d) => { const X = a - x, Z = d - z, u = (X * c - Z * s) / rx, v = (b - y) / ry, w = (X * s + Z * c) / rz, l = Math.sqrt(u * u + v * v + w * w); if (l < 1e-4) return -k; const g = Math.sqrt(u * u / (rx * rx) + v * v / (ry * ry) + w * w / (rz * rz)); return l * (l - 1) / g; } }; };
export const capsule = (a, b, r0, r1 = r0, m) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l2 = dx * dx + dy * dy + dz * dz || 1e-6, R = Math.max(r0, r1); return { ...m, min: [0, 1, 2].map((i) => Math.min(a[i], b[i]) - R), max: [0, 1, 2].map((i) => Math.max(a[i], b[i]) + R), f: (x, y, z) => { let t = ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const X = x - a[0] - dx * t, Y = y - a[1] - dy * t, Z = z - a[2] - dz * t; return Math.sqrt(X * X + Y * Y + Z * Z) - r0 - (r1 - r0) * t; } }; };
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4();
export const boxS = (p, h, rot = [0, 0, 0], r = 0.2, m) => {
  _m.makeRotationFromQuaternion(_q.setFromEuler(_e.set(rot[0], rot[1], rot[2], rot[3] || 'XYZ'))); const e = _m.elements, a = [e[0], e[1], e[2]], b = [e[4], e[5], e[6]], c = [e[8], e[9], e[10]], ex = [0, 1, 2].map((i) => Math.abs(a[i]) * h[0] + Math.abs(b[i]) * h[1] + Math.abs(c[i]) * h[2]); r = Math.min(r, ...h);
  const [px, py, pz] = p, hx = h[0] - r, hy = h[1] - r, hz = h[2] - r;
  return { ...m, surf: Math.max(...h) > 70, min: p.map((v, i) => v - ex[i]), max: p.map((v, i) => v + ex[i]), f: (x, y, z) => { x -= px; y -= py; z -= pz; const u = Math.abs(x * a[0] + y * a[1] + z * a[2]) - hx, v = Math.abs(x * b[0] + y * b[1] + z * b[2]) - hy, w = Math.abs(x * c[0] + y * c[1] + z * c[2]) - hz, U = u > 0 ? u : 0, V = v > 0 ? v : 0, W = w > 0 ? w : 0, i = Math.max(u, v, w); return Math.sqrt(U * U + V * V + W * W) + (i < 0 ? i : 0) - r; } };
};
// upright cylinder / cone frustum
export const cylS = (x, y0, y1, z, r0, r1 = r0, m) => { const R = Math.max(r0, r1), h = (y1 - y0) / 2, cy = (y0 + y1) / 2; return { ...m, surf: R > 70, min: [x - R, y0, z - R], max: [x + R, y1, z + R], f: (a, b, c) => { const t = Math.max(0, Math.min(1, (b - y0) / (y1 - y0))), dr = Math.sqrt((a - x) * (a - x) + (c - z) * (c - z)) - r0 - (r1 - r0) * t, dh = Math.abs(b - cy) - h, U = dr > 0 ? dr : 0, V = dh > 0 ? dh : 0, i = Math.max(dr, dh); return Math.sqrt(U * U + V * V) + (i < 0 ? i : 0); } }; };
// open tube lying along yaw (flower pots, cans, pipes). shut closes the far end
export const tubeS = (x, y, z, r, len, yaw, th, shut, m, taper = 0) => { const c = Math.cos(yaw), s = Math.sin(yaw), h = len / 2, E = Math.hypot(r + th, h) + 1; return { ...m, min: [x - E, y - r - th, z - E], max: [x + E, y + r + th, z + E], f: (a, b, d) => { const X = a - x, Z = d - z, u = X * c - Z * s, w = X * s + Z * c, k = Math.sqrt(u * u + (b - y) * (b - y)), rr = r + taper * w / h; const wall = Math.max(Math.abs(k - rr) - th, Math.abs(w) - h); if (!shut) return wall; const cap = Math.max(k - rr, Math.abs(w + h - th) - th); return Math.min(wall, cap); } }; };
export const custom = (min, max, f, m) => ({ ...m, min, max, f });

// --- blocks knocked out of the hand-made things ---------------------------------------------------
// The world is cut into cubes of side B. A cube in `holes` has had everything solid taken out of it.
export const B = 2, holes = new Map(), bkey = (x, y, z) => (x + 4096) * 33554432 + (y + 1024) * 8192 + (z + 4096); const full = new Map();
export let rawShape = null;
export function raw(x, y, z, far = PAD) { // distance to the hand-made shapes as they were first built
  rawShape = null; const l = grid.get(key(Math.floor(x / C), Math.floor(y / C), Math.floor(z / C))); let d = far;
  if (l) for (let i = 0; i < l.length; i++) { const s = l[i]; if (s.item || s.build || s.off || x < s.min[0] - d || x > s.max[0] + d || y < s.min[1] - d || y > s.max[1] + d || z < s.min[2] - d || z > s.max[2] + d) continue; const v = s.f(x, y, z); if (v < d) { d = v; rawShape = s; } } return d;
}
export function filled(ix, iy, iz) { // does this cube hold anything solid?
  const k = bkey(ix, iy, iz); let f = full.get(k); if (f !== undefined) return f; const x = (ix + 0.5) * B, y = (iy + 0.5) * B, z = (iz + 0.5) * B, d = raw(x, y, z); f = d < 0;
  if (!f && d < B * 0.88) for (let i = 0; i < 27 && !f; i++) f = raw(x + (i % 3 - 1) * B * 0.48, y + ((i / 3 | 0) % 3 - 1) * B * 0.48, z + ((i / 9 | 0) - 1) * B * 0.48) < 0.03;
  if (full.size > 60000) full.clear(); full.set(k, f); return f;
}
export function addHole(ix, iy, iz, v) { holes.set(bkey(ix, iy, iz), v); for (let i = 0; i < 8; i++) { const l = grid.get(key(Math.floor((ix * B + (i & 1 ? 2 * B : -B)) / C), Math.floor((iy * B + (i & 2 ? 2 * B : -B)) / C), Math.floor((iz * B + (i & 4 ? 2 * B : -B)) / C))); if (l) l.cut = true; } }
function room(x, y, z) { // how far to the nearest cube that still stands
  const ix = Math.floor(x / B), iy = Math.floor(y / B), iz = Math.floor(z / B); if (!holes.has(bkey(ix, iy, iz)) && filled(ix, iy, iz)) return 0; let m = B * B;
  for (let a = -1; a < 2; a++) { const u = a < 0 ? x - ix * B : a > 0 ? (ix + 1) * B - x : 0; for (let b = -1; b < 2; b++) { const v = b < 0 ? y - iy * B : b > 0 ? (iy + 1) * B - y : 0; for (let c = -1; c < 2; c++) { const w = c < 0 ? z - iz * B : c > 0 ? (iz + 1) * B - z : 0, e = u * u + v * v + w * w; if (e < m && (a || b || c) && !holes.has(bkey(ix + a, iy + b, iz + c)) && filled(ix + a, iy + b, iz + c)) m = e; } } } return Math.sqrt(m);
}
function broken(l, x, y, z, far) { // the same search, where something has been broken
  let d = far, ds = far, hs = null; hitShape = null;
  for (let i = 0; i < l.length; i++) { const s = l[i], own = s.item || s.build, e = own ? d : ds; if (x < s.min[0] - e || x > s.max[0] + e || y < s.min[1] - e || y > s.max[1] + e || z < s.min[2] - e || z > s.max[2] + e) continue; if (s.off || (skip && skip(s))) continue; const v = s.f(x, y, z); if (v >= e) continue; if (own) { d = v; hitShape = s; } else { ds = v; hs = s; } }
  if (hs && ds < B) ds = Math.max(ds, room(x, y, z)); if (ds < d) { d = ds; hitShape = hs; } return d;
}

// --- blocks you have placed ----------------------------------------------------------------------
// They sit on the same grid the world is broken on. Codes: 1 solid, 2 door, +4 has a footing down to uneven ground, +8 see-through.
export const cubes = new Map(), FOOT = 1.2; const bits = new Map(); let bk = -1, ba = null;
export function occ(x, y, z) { const k = ((x >> 4) + 512) * 524288 + ((y >> 4) + 256) * 1024 + (z >> 4) + 512; if (k !== bk) { bk = k; ba = bits.get(k) || null; } return ba ? ba[(x & 15) | (y & 15) << 4 | (z & 15) << 8] : 0; }
export function setCube(c, code) { // code 0 takes it away
  const k = ((c.x >> 4) + 512) * 524288 + ((c.y >> 4) + 256) * 1024 + (c.z >> 4) + 512, i = (c.x & 15) | (c.y & 15) << 4 | (c.z & 15) << 8, id = bkey(c.x, c.y, c.z), had = cubes.has(id); let a = bits.get(k); if (!a) bits.set(k, a = new Uint8Array(4096)); a[i] = code; bk = -1; if (code) cubes.set(id, c); else cubes.delete(id); if (had === !!code) return;
  const s = code ? 1 : -1; for (let x = Math.floor((c.x * B - PAD) / C); x <= Math.floor((c.x * B + B + PAD) / C); x++) for (let y = Math.floor((c.y * B - PAD - FOOT) / C); y <= Math.floor((c.y * B + B + PAD) / C); y++) for (let z = Math.floor((c.z * B - PAD) / C); z <= Math.floor((c.z * B + B + PAD) / C); z++) { const q = key(x, y, z); let l = grid.get(q); if (!l) grid.set(q, l = []); l.cub = (l.cub || 0) + s; }
}
export function doorBox(c) { const x = c.x * B, y = c.y * B, z = c.z * B, w = 0.16, a = c.open ? 1 - (c.r || 0) : c.r || 0; return a ? [c.open ? x + w : x + 1, y + 1, z + 1, w, 1, 1] : [x + 1, y + 1, c.open ? z + w : z + 1, 1, 1, w]; } // centre and half sizes
let cx = 0, cy = 0, cz = 0;
function cubeD(x, y, z, d) { // how far to the nearest of them, exact up to two cubes away
  const ix = Math.floor(x / B), iy = Math.floor(y / B), iz = Math.floor(z / B), fx = x - ix * B, fy = y - iy * B, fz = z - iz * B;
  if (occ(ix, iy, iz) & 1) { let m = -9; if (!(occ(ix - 1, iy, iz) & 1)) m = -fx; if (!(occ(ix + 1, iy, iz) & 1)) m = Math.max(m, fx - B); if (!(occ(ix, iy - 1, iz) & 1)) m = Math.max(m, -fy); if (!(occ(ix, iy + 1, iz) & 1)) m = Math.max(m, fy - B); if (!(occ(ix, iy, iz - 1) & 1)) m = Math.max(m, -fz); if (!(occ(ix, iy, iz + 1) & 1)) m = Math.max(m, fz - B); if (m < -8) m = -1; cx = ix; cy = iy; cz = iz; return Math.min(d, m); }
  if (d <= 0) return d; let e = d * d;
  for (let j = 0; j < 5; j++) { const b = j & 1 ? -((j + 1) >> 1) : j >> 1, v = b < 0 ? fy - (b + 1) * B : b > 0 ? b * B - fy : 0, vf = b > 0 ? Math.max(0, v - FOOT) : v; if (vf * vf >= e) continue; for (let i = 0; i < 5; i++) { const a = i & 1 ? -((i + 1) >> 1) : i >> 1, u = a < 0 ? fx - (a + 1) * B : a > 0 ? a * B - fx : 0; if (u * u + vf * vf >= e) continue; for (let k = 0; k < 5; k++) { const c = k & 1 ? -((k + 1) >> 1) : k >> 1, w = c < 0 ? fz - (c + 1) * B : c > 0 ? c * B - fz : 0; let q = u * u + w * w; if (q + vf * vf >= e) continue; const o = occ(ix + a, iy + b, iz + c); if (!o) continue;
    if (o & 2) { const D = doorBox(cubes.get(bkey(ix + a, iy + b, iz + c))), X = Math.max(0, Math.abs(x - D[0]) - D[3]), Y = Math.max(0, Math.abs(y - D[1]) - D[4]), Z = Math.max(0, Math.abs(z - D[2]) - D[5]); q = X * X + Y * Y + Z * Z; if (!q) { cx = ix + a; cy = iy + b; cz = iz + c; return Math.max(Math.abs(x - D[0]) - D[3], Math.abs(y - D[1]) - D[4], Math.abs(z - D[2]) - D[5]); } } else { const h = o & 4 ? vf : v; q += h * h; if (!q) q = 1e-4; }
    if (q < e) { e = q; cx = ix + a; cy = iy + b; cz = iz + c; } } } }
  const r = Math.sqrt(e); return r < d ? r : d;
}

export let hitShape = null;
export let skip = null; export const setSkip = (f) => { skip = f; };
export function solids(x, y, z, far = PAD) {
  hitShape = null; const l = grid.get(key(Math.floor(x / C), Math.floor(y / C), Math.floor(z / C))); let d = far;
  if (l && l.cut) d = broken(l, x, y, z, far); else if (l) for (let i = 0; i < l.length; i++) { const s = l[i]; if (x < s.min[0] - d || x > s.max[0] + d || y < s.min[1] - d || y > s.max[1] + d || z < s.min[2] - d || z > s.max[2] + d) continue; if (s.off || (skip && skip(s))) continue; const v = s.f(x, y, z); if (v < d) { d = v; hitShape = s; } }
  if (l && l.cub) { const v = cubeD(x, y, z, d); if (v < d) { d = v; hitShape = cubes.get(bkey(cx, cy, cz)) || null; } }
  for (let i = 0; i < dyn.length; i++) { const q = dyn[i]; if (skip && skip(q)) continue; const v = q.f(x, y, z); if (v < d) { d = v; hitShape = dyn[i]; } }
  return d;
}
let gk = 0.8; export const slopeK = (k) => { gk = k; };
export function ground(x, y, z) { // free space above the soil or inside a cave
  const h = height(x, z); let d = (y - h) * gk;
  if (d < 6 && hasCave(x, y, z)) { const c = -cave(x, y, z); if (c > d) d = c; }
  return d;
}
export let hitTerrain = false;
export function dist(x, y, z) { const g = ground(x, y, z), s = solids(x, y, z); if (s < g) { hitTerrain = false; return s; } hitTerrain = true; return g; }
export function normal(x, y, z, out, e = 0.12) {
  const a = dist(x + e, y - e, z - e), b = dist(x - e, y - e, z + e), c = dist(x - e, y + e, z - e), d = dist(x + e, y + e, z + e);
  out.set(a - b - c + d, -a - b + c + d, -a + b - c + d); const l = out.length(); return l < 1e-6 ? out.set(0, 1, 0) : out.multiplyScalar(1 / l);
}
// march a ray; returns distance travelled (max if clear)
export function march(ox, oy, oz, dx, dy, dz, max, r = 0.1, fn = dist) { let t = 0; for (let i = 0; i < 70 && t < max; i++) { const d = fn(ox + dx * t, oy + dy * t, oz + dz * t) - r; if (d < 0.02) return t; t += Math.max(d * 0.92, 0.04); } return Math.min(t, max); }
export const outdoors = (x, y, z) => { const h = height(x, z); return y > h - 2.5 ? 0 : hasCave(x, y, z) ? Math.min(1, (h - 2.5 - y) / 22) : 0; };

// creatures nearby use this cheap, smoothed normal
export const shapesAt = (x, y, z) => grid.get(key(Math.floor(x / C), Math.floor(y / C), Math.floor(z / C))) || [];
