// Modelling toolkit. Smooth creatures are sculpted as distance fields and skinned with surface nets.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { LIN } from './materials.js';
import { rng, n3, lerp, TAU } from './util.js';

// f(x,y,z) < 0 inside. returns indexed geometry with smooth gradient normals
export function sdfGeo(f, mn, mx, cell, opt = {}) {
  const nx = Math.ceil((mx[0] - mn[0]) / cell) + 1, ny = Math.ceil((mx[1] - mn[1]) / cell) + 1, nz = Math.ceil((mx[2] - mn[2]) / cell) + 1;
  const g = new Float32Array(nx * ny * nz); let k = 0, any = false, all = true;
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const v = f(mn[0] + x * cell, mn[1] + y * cell, mn[2] + z * cell); g[k++] = v; if (v < 0) any = true; else all = false; }
  if (!any || all) return null;
  const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [], sy = nx, sz = nx * ny, E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  const c = new Float32Array(8);
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const o = x + y * sy + z * sz; let m = 0;
    for (let i = 0; i < 8; i++) { c[i] = g[o + (i & 1) + ((i >> 1) & 1) * sy + ((i >> 2) & 1) * sz]; if (c[i] < 0) m |= 1 << i; }
    if (m === 0 || m === 255) continue;
    let px = 0, py = 0, pz = 0, n = 0;
    for (const [a, b] of E) { if (((m >> a) & 1) === ((m >> b) & 1)) continue; const t = c[a] / (c[a] - c[b]); px += lerp(a & 1, b & 1, t); py += lerp((a >> 1) & 1, (b >> 1) & 1, t); pz += lerp((a >> 2) & 1, (b >> 2) & 1, t); n++; }
    vid[o] = pos.length / 3; pos.push(mn[0] + (x + px / n) * cell, mn[1] + (y + py / n) * cell, mn[2] + (z + pz / n) * cell);
  }
  const quad = (a, b, d, e, flip) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; if (flip) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d); };
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const o = x + y * sy + z * sz, s = g[o] < 0;
    if (y > 0 && z > 0 && s !== g[o + 1] < 0) quad(vid[o - sy - sz], vid[o - sz], vid[o - sy], vid[o], !s);
    if (x > 0 && z > 0 && s !== g[o + sy] < 0) quad(vid[o - 1 - sz], vid[o - 1], vid[o - sz], vid[o], !s);
    if (x > 0 && y > 0 && s !== g[o + sz] < 0) quad(vid[o - 1 - sy], vid[o - sy], vid[o - 1], vid[o], !s);
  }
  const N = pos.length / 3, nor = new Float32Array(N * 3), e = opt.eps || cell * 0.6, col = opt.col ? new Float32Array(N * 3) : null;
  for (let i = 0; i < N; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), d = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(a, b, d) || 1; a /= l; b /= l; d /= l;
    nor[i * 3] = a; nor[i * 3 + 1] = b; nor[i * 3 + 2] = d; if (col) { const q = opt.col(x, y, z, a, b, d); col[i * 3] = q[0]; col[i * 3 + 1] = q[1]; col[i * 3 + 2] = q[2]; }
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (col) G.setAttribute('color', new THREE.BufferAttribute(col, 3)); G.setIndex(idx); return G;
}
// distance primitives for sculpting
export const S = {
  ell: (x, y, z, cx, cy, cz, rx, ry, rz) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k = Math.sqrt(a * a + b * b + c * c); return (k - 1) * Math.min(rx, ry, rz); },
  cap: (x, y, z, ax, ay, az, bx, by, bz, r0, r1 = r0) => { const dx = bx - ax, dy = by - ay, dz = bz - az; let t = ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - lerp(r0, r1, t); },
  box: (x, y, z, cx, cy, cz, hx, hy, hz, r) => { const a = Math.abs(x - cx) - hx + r, b = Math.abs(y - cy) - hy + r, c = Math.abs(z - cz) - hz + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r; },
};
export function paint(g, hex, fn) {
  const c = LIN(hex), n = g.attributes.position.count, a = new Float32Array(n * 3), p = g.attributes.position;
  for (let i = 0; i < n; i++) { const k = fn ? fn(p.getX(i), p.getY(i), p.getZ(i), i) : 1; if (Array.isArray(k)) { a[i * 3] = k[0]; a[i * 3 + 1] = k[1]; a[i * 3 + 2] = k[2]; } else { a[i * 3] = c[0] * k; a[i * 3 + 1] = c[1] * k; a[i * 3 + 2] = c[2] * k; } }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
// Joins geometries into one indexed mesh. Loose triangles are welded with a small integer hash; indexed parts keep their indices.
const full = (g) => (g.userData.slim ? g.userData.slim[0] : g.index.count); // skip the shadow-only triangles
export function merge(list) {
  const l = list.filter(Boolean); let N = 0, I = 0; for (const g of l) { const n = g.attributes.position.count; N += n; I += g.index ? full(g) : n; }
  const P = new Float32Array(N * 3), O = new Float32Array(N * 3), C = new Float32Array(N * 3), T = new Float32Array(N * 2), X = new Uint32Array(I), F = new Float32Array(11), K = new Int32Array(11); let v = 0, w = 0;
  for (const g of l) {
    const A = g.attributes, n = A.position.count, p = A.position.array, o = A.normal.array, c = A.color?.array, t = A.uv?.array, base = v;
    if (g.index) { const x = g.index.array; P.set(p.subarray(0, n * 3), v * 3); O.set(o.subarray(0, n * 3), v * 3); if (c) C.set(c.subarray(0, n * 3), v * 3); else C.fill(1, v * 3, (v + n) * 3); if (t) T.set(t.subarray(0, n * 2), v * 2); else T.fill(0.5, v * 2, (v + n) * 2); for (let i = 0, e = full(g); i < e; i++) X[w++] = x[i] + base; v += n; continue; }
    let cap = 16; while (cap < n * 2) cap *= 2; const tab = new Int32Array(cap).fill(-1), keys = new Int32Array(n * 11); let m = 0;
    for (let i = 0; i < n; i++) {
      const a = i * 3, b = i * 2; for (let k = 0; k < 3; k++) { F[k] = p[a + k]; F[3 + k] = o[a + k]; F[6 + k] = c ? c[a + k] : 1; } F[9] = t ? t[b] : 0.5; F[10] = t ? t[b + 1] : 0.5; let h = 2166136261; for (let k = 0; k < 11; k++) { K[k] = Math.round(F[k] * 1e4); h = Math.imul(h ^ K[k], 16777619); h ^= h >>> 13; }
      let q = h & (cap - 1), hit = -1; for (;;) { const e = tab[q]; if (e < 0) break; let same = true; const eo = e * 11; for (let k = 0; k < 11; k++) if (keys[eo + k] !== K[k]) { same = false; break; } if (same) { hit = e; break; } q = (q + 1) & (cap - 1); }
      if (hit < 0) { hit = tab[q] = m++; keys.set(K, hit * 11); const z = base + hit; for (let k = 0; k < 3; k++) { P[z * 3 + k] = F[k]; O[z * 3 + k] = F[3 + k]; C[z * 3 + k] = F[6 + k]; } T[z * 2] = F[9]; T[z * 2 + 1] = F[10]; } X[w++] = base + hit;
    }
    v += m;
  }
  const g = new THREE.BufferGeometry(), at = (a, s) => new THREE.BufferAttribute(v < N ? a.slice(0, v * s) : a, s); g.setAttribute('position', at(P, 3)); g.setAttribute('normal', at(O, 3)); g.setAttribute('uv', at(T, 2)); g.setAttribute('color', at(C, 3)); g.setIndex(new THREE.BufferAttribute(v < 65536 ? new Uint16Array(X) : X, 1)); return g;
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
export const xf = (g, p = [0, 0, 0], r = [0, 0, 0], s = 1) => { g.applyMatrix4(M.compose(V1.set(...p), Q.setFromEuler(EU.set(...r)), Array.isArray(s) ? V2.set(...s) : V2.set(s, s, s))); return g; };
export const ball = (r, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h);
export const box = (x, y, z, r = 0.1, s = 2) => new RoundedBoxGeometry(x, y, z, s, Math.min(r, x / 2, y / 2, z / 2));
export const cyl = (a, b, h, s = 20, open = false) => new THREE.CylinderGeometry(a, b, h, s, 1, open);
export const cone = (r, h, s = 16) => new THREE.ConeGeometry(r, h, s);
export const torus = (r, t, a = 10, b = 28, arc = TAU) => new THREE.TorusGeometry(r, t, a, b, arc);
export const lathe = (pts, s = 28) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), s);
export function tube(pts, rad, seg = 24, sides = 8, taper = null) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, seg, 1, sides, false), p = g.attributes.position, P = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, P); const r = rad * (taper ? taper(i / seg) : 1); for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j; p.setXYZ(k, P.x + (p.getX(k) - P.x) * r, P.y + (p.getY(k) - P.y) * r, P.z + (p.getZ(k) - P.z) * r); } }
  return g;
}
export function rockGeo(seed, detail = 3, squash = 0.72) {
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, detail).deleteAttribute('uv').deleteAttribute('normal')), p = g.attributes.position, r = rng(seed), o = r() * 90, cuts = Array.from({ length: 7 }, () => { const a = r() * TAU, y = r() * 1.6 - 0.8, q = Math.sqrt(1 - Math.min(1, y * y)); return [Math.cos(a) * q, y, Math.sin(a) * q, 0.72 + r() * 0.2]; });
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); let s = 1 + n3(x * 1.4 + o, y * 1.4, z * 1.4) * 0.22 + n3(x * 3.2, y * 3.2 + o, z * 3.2) * 0.06; for (const c of cuts) { const d = (x * c[0] + y * c[1] + z * c[2]) * s; if (d > c[3]) s *= 1 - (1 - c[3] / d) * 0.75; } p.setXYZ(i, x * s, y * s * squash, z * s); }
  g.computeVertexNormals(); return g;
}
// a grass blade: curve is shared with the collision code
export function bladeCurve(v, t) { // returns [out, up] for a blade of height 1
  const A = [[0.16, 1], [0.42, 0.95], [0.78, 0.86], [1.02, 0.7]][v]; const [reach, top] = A; const o = reach * Math.pow(t, 2.1); const dr = [0.02, 0.09, 0.26, 0.5][v]; return [o, top * (t * (1 + 0.32 * (1 - t)) - dr * t * t * t * t)];
}
export function bladeGeo(v, seg, w = 0.052, flat = false) {
  const pos = [], uv = [], idx = [], cols = flat ? 2 : 3;
  for (let i = 0; i <= seg; i++) { const t = i / seg, [o, y] = bladeCurve(v, t), ww = w * Math.pow(1 - t, 0.62) * (0.62 + 0.9 * t * (1 - t) * 2) * (t > 0.999 ? 0 : 1);
    const [o2, y2] = bladeCurve(v, Math.min(1, t + 0.01)), [o1, y1] = bladeCurve(v, Math.max(0, t - 0.01)); const l = Math.hypot(o2 - o1, y2 - y1) || 1, nx = -(y2 - y1) / l, ny = (o2 - o1) / l;
    for (let j = 0; j < cols; j++) { const u = j / (cols - 1), s = u * 2 - 1, f = cols === 3 && j === 1 ? 0 : 0.34 * ww; pos.push(o + nx * f, y + ny * f, s * ww); uv.push(u, t); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < cols - 1; j++) { const a = i * cols + j, b = a + cols; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// leaf / petal: length along +z from origin, cupped and drooping
export function leafGeo({ len = 1, w = 0.4, seg = 8, cols = 4, cup = 0.12, droop = 0.2, curl = 0, tip = 1, shape = null, wave = 0 } = {}) {
  const pos = [], uv = [], idx = [], C = cols + 1;
  for (let i = 0; i <= seg; i++) { const t = i / seg, ww = w * (shape ? shape(t) : Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.8) * (1 - (1 - tip) * t)); for (let j = 0; j <= cols; j++) { const s = j / cols * 2 - 1; pos.push(s * ww, cup * len * s * s * Math.sin(Math.PI * t) + curl * len * Math.sin(t * Math.PI) - droop * len * t * t + wave * Math.sin(t * 14 + s * 3) * Math.abs(s) * len, t * len); uv.push(j / cols, t); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < cols; j++) { const a = i * C + j, b = a + C; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export const petals = (n, o, { tilt = 0, r = 0, y = 0, jit = 0, seed = 1, hex = '#fff', tipHex = null } = {}) => { const R = rng(seed), l = []; for (let i = 0; i < n; i++) { const g = leafGeo(o), a = i / n * TAU + (R() - 0.5) * jit; if (tipHex) { const A = LIN(hex), B = LIN(tipHex), L = o.len; paint(g, hex, (x, yy, z) => A.map((v, k) => lerp(v, B[k], Math.min(1, z / L)))); } else paint(g, hex); xf(g, [0, 0, r], [-tilt + (R() - 0.5) * jit, 0, 0]); xf(g, [0, y, 0], [0, a, 0]); l.push(g); } return merge(l); };
export { mergeVertices, THREE };

// Vertex-clustering simplifier: snaps vertices to a coarse grid and drops the triangles that collapse. Used for every distance LOD.
export function decimate(geo, cells = 9, abs = 0) {
  const P = geo.attributes.position, N = geo.attributes.normal, C = geo.attributes.color, U = geo.attributes.uv, ix = geo.index, n = ix ? full(geo) : P.count; geo.computeBoundingBox(); const b = geo.boundingBox, s = abs || Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) / cells || 1, map = new Map(), of = new Int32Array(P.count), A = []; const cs = C ? C.itemSize : 3;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = Math.round((x - b.min.x) / s) + Math.round((y - b.min.y) / s) * 8192 + Math.round((z - b.min.z) / s) * 67108864; let j = map.get(k); if (j === undefined) { map.set(k, j = A.length); A.push([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, U ? U.getX(i) : 0, U ? U.getY(i) : 0]); } const a = A[j]; a[0]++; a[1] += x; a[2] += y; a[3] += z; if (N) { a[4] += N.getX(i); a[5] += N.getY(i); a[6] += N.getZ(i); } if (C) { a[7] += C.getX(i); a[8] += C.getY(i); a[9] += C.getZ(i); } of[i] = j; }
  const T = [], seen = new Set(); for (let i = 0; i < n; i += 3) { const a = of[ix ? ix.getX(i) : i], c = of[ix ? ix.getX(i + 1) : i + 1], d = of[ix ? ix.getX(i + 2) : i + 2]; if (a === c || c === d || a === d) continue; const lo = Math.min(a, c, d), hi = Math.max(a, c, d), k = lo * 4294967296 + (a + c + d - lo - hi) * 65536 + hi; if (A.length < 65536) { if (seen.has(k)) continue; seen.add(k); } T.push(a, c, d); }
  const o = new THREE.BufferGeometry(), f = (k, w) => { const r = new Float32Array(A.length * w); A.forEach((a, i) => { for (let j = 0; j < w; j++) r[i * w + j] = a[k + j]; }); return new THREE.BufferAttribute(r, w); }; for (const a of A) { for (let j = 1; j < 4; j++) a[j] /= a[0]; for (let j = 7; j < 10; j++) a[j] /= a[0]; const l = Math.hypot(a[4], a[5], a[6]) || 1; a[4] /= l; a[5] /= l; a[6] /= l; }
  o.setAttribute('position', f(1, 3)); if (N) o.setAttribute('normal', f(4, 3)); if (C) o.setAttribute('color', f(7, 3)); if (U) o.setAttribute('uv', f(10, 2)); o.setIndex(T); return o;
}
// The triangles left over when every corner snaps to the first one found in its grid cell. key(i) keeps unlike corners apart; -1 leaves one alone.
export function coarse(g, cell, n, key) {
  const P = g.attributes.position.array, S = g.attributes.skinIndex?.array, src = g.index.array, rep = new Int32Array(P.length / 3), map = new Map(), T = [];
  for (let i = 0; i < rep.length; i++) { const u = key ? key(i) : 0; if (u < 0) { rep[i] = i; continue; } const k = Math.round(P[i * 3] / cell) + 900 + (Math.round(P[i * 3 + 1] / cell) + 900) * 2000 + (Math.round(P[i * 3 + 2] / cell) + 900) * 4e6 + (S ? S[i * 4] * 8e9 : 0) + u * 1e12; let j = map.get(k); if (j === undefined) map.set(k, (j = i)); rep[i] = j; }
  for (let i = 0; i < n; i += 3) { const a = rep[src[i]], b = rep[src[i + 1]], c = rep[src[i + 2]]; if (a !== b && b !== c && a !== c) T.push(a, b, c); }
  return T;
}
// instancing and colours are untouched) and simply sits after the full one in the index buffer.
// Lets a mesh cast its shadow from a much lighter triangle list. The light list reuses the same vertices (so skinning,
export function slimShadow(mesh, cell) {
  const g = mesh.geometry, ix = g.index; if (!ix || g.userData.slim === 0) return mesh; let q = g.userData.slim;
  if (!q) {
    const n = ix.count, src = ix.array, T = coarse(g, cell, n);
    if (T.length > n * 0.7 || T.length < 24) { g.userData.slim = 0; return mesh; } const all = new src.constructor(n + T.length); all.set(src); all.set(T, n); g.setIndex(new THREE.BufferAttribute(all, 1)); g.setDrawRange(0, n); q = g.userData.slim = [n, T.length];
  }
  mesh.onBeforeShadow = () => { g.drawRange.start = q[0]; g.drawRange.count = q[1]; }; mesh.onAfterShadow = () => { const r = mesh.userData.range; g.drawRange.start = r ? r[0] : 0; g.drawRange.count = r ? r[1] : q[0]; }; return mesh;
}
