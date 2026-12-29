// How clothes sit on a body and on each other, and how they move.
//
// Shells   remembers how far out the body and everything already put on reaches, seen from the middle of the trunk,
//          of each leg and of each arm. A new layer is let out until it clears all of it.
// weave    covers a garment with cloth points a few centimetres apart, joined along the cloth itself.
// Cloth    moves those points: they hang, swing and stretch, stay outside every layer below them, and carry the
//          garment with them through a small texture the vertex shader reads.
import * as THREE from 'three';
import { clamp, lerp, smooth } from './form.js';
import { BI } from './human.js';

const TH = 72, YN = 168, PH = 32, AN = 70, CM = 0.01, TAU = Math.PI * 2;
const pt = { u: 0, v: 0, r: 0, dx: 0, dy: 0, dz: 0 };
/** seen from the middle of the trunk */
const mid = (f, x, y, z) => { const c = f.zc(y), q = z - c, r = Math.hypot(x, q) || 1e-5; pt.u = Math.atan2(x, q); pt.v = y; pt.r = r; pt.dx = x / r; pt.dy = 0; pt.dz = q / r; return pt; };
/** seen from the middle of one leg; s is 1 for the left, -1 for the right */
const leg = (f, x, y, z, s) => { const p = x * s - f.lx(y), q = z - f.lz(y), r = Math.hypot(p, q) || 1e-5; pt.u = Math.atan2(p, q); pt.v = y; pt.r = r; pt.dx = (p / r) * s; pt.dy = 0; pt.dz = q / r; return pt; };
/** seen from the middle of one arm; v runs down the sleeve */
const arm = (f, x, y, z, s) => {
  const S = f.S, E = f.J.farmL, d1 = f.d1, d2 = f.d2, ax = x * s, D = (f.dm ||= d1.clone().add(d2).normalize()), t = smooth(-0.07, 0.07, (ax - E.x) * D.x + (y - E.y) * D.y + (z - E.z) * D.z);
  const a = (ax - S.x) * d1.x + (y - S.y) * d1.y + (z - S.z) * d1.z, b = (ax - E.x) * d2.x + (y - E.y) * d2.y + (z - E.z) * d2.z;
  const px = ax - lerp(S.x + d1.x * a, E.x + d2.x * b, t), py = y - lerp(S.y + d1.y * a, E.y + d2.y * b, t), pz = z - lerp(S.z + d1.z * a, E.z + d2.z * b, t), r = Math.hypot(px, py, pz) || 1e-5, dx = lerp(d1.x, d2.x, t), dy = lerp(d1.y, d2.y, t);
  pt.u = Math.atan2(pz, (py * dx - px * dy) / (Math.hypot(dx, dy) || 1)); pt.v = lerp(a, f.L1 + b, t) + 0.05; pt.r = r; pt.dx = (px / r) * s; pt.dy = py / r; pt.dz = pz / r; return pt;
};

class Field {
  constructor(n, m) { this.n = n; this.m = m; this.a = new Float32Array(n * m); }
  clone() { const q = new Field(this.n, this.m); q.a.set(this.a); return q; }
  /** draws a triangle given as [u, v, r] corners; keep: 1 the outermost, -1 the innermost */
  tri(p, keep) {
    const { n, m, a } = this, k = m / TAU; let u0 = p[0] * k, u1 = p[3] * k, u2 = p[6] * k; const v0 = p[1] / CM, v1 = p[4] / CM, v2 = p[7] / CM; const h = Math.max(u0, u1, u2);
    if (h - u0 > m / 2) u0 += m; if (h - u1 > m / 2) u1 += m; if (h - u2 > m / 2) u2 += m;
    const put = (i, j, r) => { if (j < 0 || j >= n) return; const q = j * m + (((i % m) + m) % m); if (keep > 0 ? r > a[q] : a[q] === 0 || r < a[q]) a[q] = r; };
    put(Math.round(u0), Math.round(v0), p[2]); put(Math.round(u1), Math.round(v1), p[5]); put(Math.round(u2), Math.round(v2), p[8]);
    const det = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0); if (Math.abs(det) < 1e-6) return;
    const i0 = Math.ceil(Math.min(u0, u1, u2)), i1 = Math.floor(Math.max(u0, u1, u2)), j0 = Math.max(0, Math.ceil(Math.min(v0, v1, v2))), j1 = Math.min(n - 1, Math.floor(Math.max(v0, v1, v2))); if (i1 - i0 > m / 2) return;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const b = ((i - u0) * (v2 - v0) - (u2 - u0) * (j - v0)) / det, c = ((u1 - u0) * (j - v0) - (i - u0) * (v1 - v0)) / det; if (b < -0.01 || c < -0.01 || b + c > 1.01) continue; put(i, j, p[2] + (p[5] - p[2]) * b + (p[8] - p[2]) * c); }
  }
  /** widened by one cell and softened, so that nothing slips between the samples */
  wide(times = 1) {
    const { n, m } = this, N = n * m, o = new Field(n, m), t = new Float32Array(N), d = o.a, a = this.a;
    for (let j = 0; j < n; j++) { const q = j * m; for (let i = 0; i < m; i++) { const l = a[q + (i ? i - 1 : m - 1)], r = a[q + (i < m - 1 ? i + 1 : 0)], c = a[q + i]; t[q + i] = l > c ? (l > r ? l : r) : c > r ? c : r; } }
    for (let i = 0; i < N; i++) { let v = t[i]; if (i >= m && t[i - m] > v) v = t[i - m]; if (i < N - m && t[i + m] > v) v = t[i + m]; d[i] = v; }
    for (let k = 0; k < times; k++) {
      for (let j = 0; j < n; j++) { const q = j * m; for (let i = 0; i < m; i++) t[q + i] = (d[q + (i ? i - 1 : m - 1)] + d[q + (i < m - 1 ? i + 1 : 0)] + 2 * d[q + i]) / 4; }
      for (let i = 0; i < N; i++) d[i] = (t[i < m ? i : i - m] + t[i >= N - m ? i : i + m] + 2 * t[i]) / 4;
    }
    return o;
  }
  at(u, v) { const { n, m, a } = this, y = clamp(v / CM, 0, n - 1.001), x = ((((u / TAU) * m) % m) + m) % m, j = y | 0, i = x | 0, fy = y - j, fx = x - i, i1 = (i + 1) % m, p = j * m, q = p + m; return (a[p + i] * (1 - fx) + a[p + i1] * fx) * (1 - fy) + (a[q + i] * (1 - fx) + a[q + i1] * fx) * fy; }
}
const fields = () => { const o = { c: new Field(YN, TH), l: new Field(YN, TH), r: new Field(YN, TH), al: new Field(AN, PH), ar: new Field(AN, PH), h: new Field(60, 160) }; return o; };
const KEYS = ['c', 'l', 'r', 'al', 'ar', 'h']; // h looks down on the shoulders

const e3 = (q, o, P, i) => { q[o] = P[i * 3] * 4; q[o + 1] = P[i * 3 + 2] + 0.3; q[o + 2] = P[i * 3 + 1] - 0.9; };
/** draws a surface into the views. part: which vertices are sleeve; legs: whether it splits below the crotch */
function paint(F, f, P, I, part, legs, keep, both) {
  const n = P.length / 3, A = paint, cap = (A.n || 0) < n ? ((A.n = n), (A.c = new Float32Array(n * 3)), (A.g = new Float32Array(n * 3)), (A.s = new Int8Array(n))) : 0, { c, g, s } = A, cr = f.crotch - 0.004; void cap;
  for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = part ? part[i] > 0.5 && part[i] < 2.5 : f.arm[i], sd = x >= 0 ? 1 : -1; let k = 0; if (a) { arm(f, x, y, z, sd); g[i * 3] = pt.u; g[i * 3 + 1] = pt.v; g[i * 3 + 2] = pt.r; k = sd > 0 ? 3 : 4; } else { mid(f, x, y, z); c[i * 3] = pt.u; c[i * 3 + 1] = pt.v; c[i * 3 + 2] = pt.r; if (legs && y < cr + 0.05) { leg(f, x, y, z, sd); g[i * 3] = pt.u; g[i * 3 + 1] = pt.v; g[i * 3 + 2] = pt.r; k = sd > 0 ? 1 : 2; } } s[i] = k; }
  const q = new Float32Array(9), put = (T, W, a, b, d) => { for (let e = 0; e < 3; e++) { q[e] = W[a * 3 + e]; q[3 + e] = W[b * 3 + e]; q[6 + e] = W[d * 3 + e]; } T.tri(q, keep); };
  for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], d = I[t + 2]; if (part && (Math.abs(part[a]) > 2.5 || part[a] === 0.25)) continue; const k = s[a]; if (k === s[b] && k === s[d] && k) put(F[KEYS[k]], g, a, b, d); if (P[a * 3 + 1] > f.bust && P[b * 3 + 1] > f.bust && P[d * 3 + 1] > f.bust) { const x0 = P[a * 3], y0 = P[a * 3 + 1], z0 = P[a * 3 + 2], ux = P[b * 3] - x0, uy = P[b * 3 + 1] - y0, uz = P[b * 3 + 2] - z0, vx = P[d * 3] - x0, vy = P[d * 3 + 1] - y0, vz = P[d * 3 + 2] - z0, X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx; if (Y > 0.45 * Math.hypot(X, Y, Z)) { e3(q, 0, P, a); e3(q, 3, P, b); e3(q, 6, P, d); F.h.tri(q, keep); } }
    if (k < 3 && s[b] < 3 && s[d] < 3 && (both || !k || k !== s[b])) put(F.c, c, a, b, d); }
}

export class Shells {
  constructor(f) { this.f = f; let b = f.shells; if (!b) { b = fields(); paint(b, f, f.P, f.tris, null, true, 1, true); f.shells = b; } this.F = Object.fromEntries(KEYS.map((k) => [k, b[k].clone()])); this.W = null; }
  get wide() { return (this.W ||= Object.fromEntries(KEYS.map((k) => [k, k === 'h' ? this.F[k] : this.F[k].wide(1)]))); }
  /** lets a garment out until it clears what is under it. Returns its new positions and leaves the shells as they were. */
  fit(geo, spec, eps = 0.0045) {
    const f = this.f, P = geo.attributes.position.array, part = geo.attributes.aPart.array, I = geo.index.array, n = part.length, legs = spec.kind === 'legs', U = this.wide, own = fields(), use = legs ? ['c', 'l', 'r'] : spec.kind === 'skirt' || !(spec.slv > 0) ? ['c', 'h'] : ['c', 'al', 'ar', 'h'], nr = geo.attributes.normal.array;
    paint(own, f, P, I, part, legs, -1, false); const D = { ...own }; let any = false;
    for (const k of KEYS) if (!use.includes(k)) D[k] = new Field(own[k].n, own[k].m); for (const k of use) { if (k === 'h' && !this.worn) { D[k] = new Field(own[k].n, own[k].m); continue; } const d = new Field(own[k].n, own[k].m), a = own[k].a, b = U[k].a; for (let i = 0; i < a.length; i++) if (a[i] > 0 && b[i] > 0) { const q = b[i] + (k === 'h' ? 0.002 : eps) - a[i]; if (q > 0) { d.a[i] = Math.min(q, 0.09); any = true; } } if (k === 'c' && spec.kind !== 'legs') for (let j = Math.min(YN - 2, Math.round(f.hip / CM)); j >= 0; j--) for (let i = 0; i < TH; i++) { const q = d.a[(j + 1) * TH + i] * 0.985; if (own[k].a[j * TH + i] > 0 && d.a[j * TH + i] < q) d.a[j * TH + i] = q; } D[k] = d.wide(2); }
    const out = P.slice(); if (!any) return out;
    for (let i = 0; i < n; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], sd = x >= 0 ? 1 : -1; let k = 0, dx = 0, dy = 0, dz = 0;
      if (part[i] > 0.5 && part[i] < 2.5) { arm(f, x, y, z, sd); k = D[sd > 0 ? 'al' : 'ar'].at(pt.u, pt.v) * smooth(0.05, 0.12, pt.v); dx = pt.dx * k; dy = pt.dy * k; dz = pt.dz * k; } else {
        const w = legs ? smooth(f.crotch + 0.03, f.crotch - 0.05, y) : 0; mid(f, x, y, z); k = D.c.at(pt.u, pt.v) * (1 - w) * smooth(f.S.y + 0.01, f.bust + 0.03, y); dx = pt.dx * k; dz = pt.dz * k; if (w) { leg(f, x, y, z, sd); k = D[sd > 0 ? 'l' : 'r'].at(pt.u, pt.v) * w; dx += pt.dx * k; dz += pt.dz * k; if ((x + dx) * sd < 0.003) dx = 0.003 * sd - x; }
      }
      if (!legs && y > f.bust && nr[i * 3 + 1] > 0.1) dy += Math.min(0.05, D.h.at(x * 4, z + 0.3)) * smooth(0.15, 0.5, nr[i * 3 + 1]) * smooth(f.bust, f.armpit, y);
      out[i * 3] = x + dx; out[i * 3 + 1] = y + dy; out[i * 3 + 2] = z + dz;
    }
    return out;
  }
  /** room between a point of a garment and whatever is under it */
  room(x, y, z, sleeve, legs) { const f = this.f, W = this.wide, sd = x >= 0 ? 1 : -1; if (sleeve) { arm(f, x, y, z, sd); return pt.r - W[sd > 0 ? 'al' : 'ar'].at(pt.u, pt.v); } if (legs && y < f.crotch) { leg(f, x, y, z, sd); return pt.r - W[sd > 0 ? 'l' : 'r'].at(pt.u, pt.v); } mid(f, x, y, z); return pt.r - W.c.at(pt.u, pt.v); }
  add(P, geo, spec) { if (spec.kind !== 'legs' && spec.kind !== 'skirt') this.worn = true; paint(this.F, this.f, P, geo.index.array, geo.attributes.aPart.array, spec.kind === 'legs', 1, true); this.W = null; }
  /** a frozen copy for cloth to press against */
  snap() { const w = this.wide; return w; }
}

// ------------------------------------------------------------------ cloth points
/** covers a cut garment with points `s` metres apart, measured along the cloth, and ties every vertex to up to four */
export function weave(geo, s) {
  const key = 'w' + s; if (geo.userData[key]) return geo.userData[key];
  const P = geo.attributes.position.array, I = geo.index.array, n = P.length / 3, id = new Int32Array(n), first = [], M = new Map();
  for (let i = 0; i < n; i++) { const k = ((Math.round(P[i * 3] * 1e4) + 32768) * 65536 + Math.round(P[i * 3 + 1] * 1e4) + 4096) * 65536 + Math.round(P[i * 3 + 2] * 1e4) + 32768; let q = M.get(k); if (q === undefined) { M.set(k, (q = first.length)); first.push(i); } id[i] = q; }
  const m = first.length, X = (i) => first[i] * 3, dist = (a, b) => { const p = first[a] * 3, q = first[b] * 3, x = P[p] - P[q], y = P[p + 1] - P[q + 1], z = P[p + 2] - P[q + 2]; return Math.sqrt(x * x + y * y + z * z); }, adj = Array.from({ length: m }, () => []), seen = new Set();
  const link = (a, b) => { if (a === b) return; const k = a < b ? a * m + b : b * m + a; if (seen.has(k)) return; seen.add(k); const d = dist(a, b); adj[a].push(b, d); adj[b].push(a, d); };
  for (let t = 0; t < I.length; t += 3) { const a = id[I[t]], b = id[I[t + 1]], c = id[I[t + 2]]; link(a, b); link(b, c); link(c, a); }
  // loose parts: a skirt hung from a bodice is joined up, buttons and pockets ride on the cloth below
  const comp = new Int32Array(m).fill(-1), size = []; for (let i = 0; i < m; i++) { if (comp[i] >= 0) continue; const c = size.length, st = [i]; comp[i] = c; let k = 0; while (st.length) { const a = st.pop(); k++; for (let e = 0; e < adj[a].length; e += 2) if (comp[adj[a][e]] < 0) { comp[adj[a][e]] = c; st.push(adj[a][e]); } } size.push(k); }
  const big = size.map((k) => k > Math.max(60, m * 0.06)), many = big.filter(Boolean).length > 1, cell = new Map(), G = 0.03, ck = (x, y, z) => ((Math.floor(x / G) + 512) * 1024 + Math.floor(y / G) + 64) * 1024 + Math.floor(z / G) + 512; for (let i = 0; i < m; i++) if (big[comp[i]]) { const k = ck(P[X(i)], P[X(i) + 1], P[X(i) + 2]); (cell.get(k) || cell.set(k, []).get(k)).push(i); }
  const near = (i, ok, R = 0.045) => { let b = -1, bd = R; const x = P[X(i)], y = P[X(i) + 1], z = P[X(i) + 2]; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (let e = -1; e <= 1; e++) for (const j of cell.get(ck(x + a * G, y + c * G, z + e * G)) || []) { if (!ok(j)) continue; const d = dist(i, j); if (d < bd) { bd = d; b = j; } } return b; };
  const pr = geo.attributes.aPart.array, hg = new Uint8Array(m); for (let i = 0; i < n; i++) if (pr[i] < -0.5 && pr[i] > -1.5) hg[id[i]] = 1; const hung = (i) => hg[i], joins = []; for (let i = 0; i < m; i++) if (big[comp[i]]) { if (hung(i)) { const x = P[X(i)], y = P[X(i) + 1], z = P[X(i) + 2]; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (let e = -1; e <= 1; e++) for (const j of cell.get(ck(x + a * G, y + c * G, z + e * G)) || []) if (!hung(j) && dist(i, j) < 0.034) joins.push([i, j]); } else if (many) { const j = near(i, (q) => comp[q] !== comp[i], 0.013); if (j >= 0) joins.push([i, j]); } } for (const [a, b] of joins) link(a, b);
  const rides = new Map(); for (let i = 0; i < m; i++) if (!big[comp[i]]) { const j = near(i, () => true); if (j >= 0) rides.set(i, j); }
  // spread the points
  const R = s * 1.9, best = new Float32Array(m).fill(9), nodes = [], got = Array.from({ length: m }, () => []), dd = new Float32Array(m).fill(9), links = [], nodeOf = new Int32Array(m).fill(-1);
  const order = Array.from({ length: m }, (_, i) => i).filter((i) => big[comp[i]]).sort((a, b) => P[X(b) + 1] - P[X(a) + 1]);
  for (const s0 of order) {
    if (best[s0] < s) continue; const c = nodes.length; nodes.push(first[s0]); nodeOf[s0] = c; const heap = [[0, s0]], touched = [s0]; dd[s0] = 0;
    while (heap.length) { const bi = heap.length - 1; const [d, a] = heap[bi]; heap[bi] = heap[heap.length - 1]; heap.pop(); got[a].push(c, d); if (d < best[a]) best[a] = d; if (nodeOf[a] >= 0 && a !== s0 && d < s * 1.95) links.push(nodeOf[a], c); const A = adj[a]; for (let e = 0; e < A.length; e += 2) { const b = A[e]; if (dd[b] !== 9) continue; const q = dist(s0, b); if (q < R) { touched.push(b); dd[b] = q; heap.push([q, b]); } } }
    for (const a of touched) dd[a] = 9;
  }
  const bi = new Uint16Array(n * 4), bw = new Uint8Array(n * 4), pack = (g) => { const L = []; for (let e = 0; e < g.length; e += 2) L.push([g[e], Math.max(0, 1 - g[e + 1] / R) ** 2]); L.sort((a, b) => b[1] - a[1]); const cut = L[4] ? L[4][1] : 0, Q = L.slice(0, 4).map(([a, w]) => [a, w - cut]), t = Q.reduce((a, q) => a + q[1], 0) || 1; return Q.map(([a, w]) => [a, w / t]); };
  const packs = new Map(); for (let i = 0; i < n; i++) { let a = id[i]; if (rides.has(a)) a = rides.get(a); let q = packs.get(a); if (!q) packs.set(a, (q = pack(got[a]))); let left = 255; for (let e = Math.min(q.length, 4) - 1; e >= 0; e--) { const w = e ? Math.round(q[e][1] * 255) : left; bi[i * 4 + e] = q[e][0]; bw[i * 4 + e] = w; left -= w; } }
  const res = { n: nodes.length, nodes: Uint32Array.from(nodes), links: Uint16Array.from(links), aN: new THREE.BufferAttribute(bi, 4), aNw: new THREE.BufferAttribute(bw, 4, true) };
  return (geo.userData[key] = res);
}

const half = THREE.DataUtils.toHalfFloat;
export class Cloth {
  /** o: {geo, pos, spec, f, W: weave, under: views of every layer below, room(x,y,z,...), covered(x,y,z,A,arm), stiff} */
  constructor(o) {
    const { geo, pos, spec, f, W } = o, n = (this.n = W.n), si = geo.attributes.skinIndex.array, sw = geo.attributes.skinWeight.array, part = geo.attributes.aPart.array, nr = geo.attributes.normal.array; this.f = f; this.W = W; this.under = o.under; this.legs = spec.kind === 'legs'; this.gap = spec.kind === 'coat' ? 0.013 : 0.009;
    this.rest = new Float32Array(n * 3); this.nor = new Float32Array(n * 3); this.b = new Uint8Array(n * 4); this.w = new Float32Array(n * 4); this.mob = new Float32Array(n); this.max = new Float32Array(n); this.back = new Float32Array(n); this.cls = new Uint8Array(n); this.dir = new Float32Array(n * 2); // 0 trunk, 1 hanging free, 2/3 leg, 4/5 sleeve
    const yFree = Math.min(f.crotch + 0.09, 9), hem = o.hemY, stiff = o.stiff || 0; const bones = new Set();
    for (let i = 0; i < n; i++) {
      const v = W.nodes[i], x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], slv = part[v] > 0.5 && part[v] < 2.5, tube = part[v] < -0.5; this.rest.set([x, y, z], i * 3); this.nor.set([nr[v * 3], nr[v * 3 + 1], nr[v * 3 + 2]], i * 3);
      for (let k = 0; k < 4; k++) { this.b[i * 4 + k] = si[v * 4 + k]; this.w[i * 4 + k] = sw[v * 4 + k] / 255; if (sw[v * 4 + k]) bones.add(si[v * 4 + k]); }
      const sd = x >= 0 ? 1 : -1, g = Math.max(0, o.room(x, y, z, slv, this.legs)); let m = smooth(0.004, 0.034, g), d = g * 0.85, c = 0;
      if (slv) { c = sd > 0 ? 4 : 5; arm(f, x, y, z, sd); m *= smooth(0.05, 0.16, pt.v); d = Math.min(d * m + 0.004 * m, 0.05); } else if (this.legs && y < f.crotch) { c = sd > 0 ? 2 : 3; m *= smooth(f.crotch, f.crotch - 0.14, y); d = Math.min(d * m, 0.045); } else if (tube) { const drop = Math.max(0, (o.top ?? yFree) - y); c = 1; m = Math.max(m * 0.8, smooth(0, 0.16, drop)) * smooth(0, 0.05, drop + 0.01); d = 0.014 + drop * 1.05; } else { m *= smooth(f.bust + 0.02, f.waist + 0.04, y) * 0.8; d = Math.min(d * m, 0.03); }
      if (o.covered?.(x, y, z, slv)) { m *= 0.15; d *= 0.25; }
      if (stiff) { m *= 1 - stiff * 0.55; d *= 1 - stiff * 0.4; } if (hem !== undefined && !slv && y < hem) d = Math.min(d, 0.02);
      this.mob[i] = m; this.max[i] = d; this.back[i] = Math.max(0, g - 0.0035) * 0.9; this.cls[i] = c; { const q = z - f.zc(y), r = Math.hypot(x, q) || 1; this.dir[i * 2] = x / r; this.dir[i * 2 + 1] = q / r; }
    }
    this.bones = [...bones]; const L = W.links, e = (this.len = new Float32Array(L.length / 2)); for (let i = 0; i < e.length; i++) { const a = L[i * 2] * 3, b = L[i * 2 + 1] * 3, r = this.rest; e[i] = Math.hypot(r[a] - r[b], r[a + 1] - r[b + 1], r[a + 2] - r[b + 2]); }
    this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.t = new Float32Array(n * 3); this.tn = new Float32Array(n * 3); this.g = new Float32Array(n * 3); this.k = new Float32Array(n);
    this.out = new Uint16Array(n * 8); this.tex = new THREE.DataTexture(this.out, n, 2, THREE.RGBAFormat, THREE.HalfFloatType); this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.deg = new Float32Array(n); for (let i = 0; i < L.length; i++) this.deg[L[i]]++; this.fresh = true; this.acc = 0; this.time = Math.random() * 9; this.live = this.mob.some((m) => m > 0.05); this.write(true);
  }
  target(sk) {
    const { n, rest, nor, b, w, t, tn } = this; for (let i = 0; i < n; i++) {
      const o = i * 3, x = rest[o], y = rest[o + 1], z = rest[o + 2], a = nor[o], c = nor[o + 1], d = nor[o + 2]; let X = 0, Y = 0, Z = 0, A = 0, B = 0, C = 0;
      for (let k = 0; k < 4; k++) { const W = w[i * 4 + k]; if (W <= 0) continue; const e = sk[b[i * 4 + k]].elements; X += W * (e[0] * x + e[4] * y + e[8] * z + e[12]); Y += W * (e[1] * x + e[5] * y + e[9] * z + e[13]); Z += W * (e[2] * x + e[6] * y + e[10] * z + e[14]); A += W * (e[0] * a + e[4] * c + e[8] * d); B += W * (e[1] * a + e[5] * c + e[9] * d); C += W * (e[2] * a + e[6] * c + e[10] * d); }
      t[o] = X; t[o + 1] = Y; t[o + 2] = Z; const l = Math.hypot(A, B, C) || 1; tn[o] = A / l; tn[o + 1] = B / l; tn[o + 2] = C / l;
    }
  }
  /** sk: every bone's skinning matrix in the avatar's own space, inv: their inverses; move: how the avatar's frame moved */
  step(dt, sk, inv, move, wind) {
    if (!this.live) return; this.target(sk); const { n, p, q, t, tn, mob, max, back, cls } = this; if (this.fresh) { p.set(t); q.set(t); this.fresh = false; }
    if (move) { const e = move.elements; for (const a of [p, q]) for (let o = 0; o < n * 3; o += 3) { const x = a[o], y = a[o + 1], z = a[o + 2]; a[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; a[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; a[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; } }
    const h = 1 / 60, L = this.W.links, E = this.len; this.acc = Math.min(this.acc + dt, 0.034);
    while (this.acc >= h * 0.98) {
      this.acc -= h; this.time += h; const T = this.time;
      for (let i = 0; i < n; i++) {
        const o = i * 3, m = mob[i]; if (m < 0.02) { p[o] = q[o] = t[o]; p[o + 1] = q[o + 1] = t[o + 1]; p[o + 2] = q[o + 2] = t[o + 2]; continue; } const free = cls[i] === 1, pull = lerp(0.5, free ? 0.03 : 0.075, m), keep = 0.95, gy = (free ? -5.2 : -3.4) * m * h * h; let gx = 0, gz = 0; if (wind) { const s = 0.55 + 0.75 * Math.sin(T * 2.1 + i * 0.37 + p[o + 1] * 5); gx = wind.x * h * h * s * m; gz = wind.z * h * h * s * m; }
        for (let k = 0; k < 3; k++) { const x = p[o + k]; let v = (x - q[o + k]) * keep; v = v > 0.05 ? 0.05 : v < -0.05 ? -0.05 : v; q[o + k] = x; p[o + k] = x + v + (k === 1 ? gy : k ? gz : gx) + (t[o + k] - x) * pull; }
      }
      for (let it = 0; it < 3; it++) {
        for (let e = 0; e < E.length; e++) { const a = L[e * 2], b = L[e * 2 + 1], ma = mob[a], mb = mob[b], s = ma + mb; if (s < 0.04) continue; const A = a * 3, B = b * 3, x = p[A] - p[B], y = p[A + 1] - p[B + 1], z = p[A + 2] - p[B + 2], d = Math.hypot(x, y, z) || 1e-6, l = E[e], w = d > l * 1.02 ? l * 1.02 : d < l * 0.8 ? l * 0.8 : d; if (w === d) continue; const k = (w - d) / d / s, ka = k * ma, kb = k * mb; p[A] += x * ka; p[A + 1] += y * ka; p[A + 2] += z * ka; p[B] -= x * kb; p[B + 1] -= y * kb; p[B + 2] -= z * kb; }
        if (it === 1) this.even(0.45); this.press(sk, inv, it === 2);
      }
    }
    this.write();
  }
  /** neighbouring points share their movement, which is what makes it cloth and not confetti */
  even(k) {
    const { n, p, t, g, mob, deg } = this, L = this.W.links; g.fill(0);
    for (let e = 0; e < L.length; e += 2) { const A = L[e] * 3, B = L[e + 1] * 3; for (let q = 0; q < 3; q++) { const d = p[B + q] - t[B + q] - p[A + q] + t[A + q]; g[A + q] += d; g[B + q] -= d; } }
    for (let i = 0; i < n; i++) { const o = i * 3, w = deg[i] ? (k * Math.min(1, mob[i] * 2)) / deg[i] : 0; p[o] += g[o] * w; p[o + 1] += g[o + 1] * w; p[o + 2] += g[o + 2] * w; }
  }
  /** nothing sinks into the body, or into the clothes below */
  press(sk, inv, last) {
    const { n, p, t, tn, mob, max, back, cls, f, under } = this, kn = f.knee, cr = f.crotch;
    for (let i = 0; i < n; i++) {
      if (mob[i] < 0.02) continue; const o = i * 3; let x = p[o] - t[o], y = p[o + 1] - t[o + 1], z = p[o + 2] - t[o + 2]; const D = Math.hypot(x, y, z), M = max[i], c = cls[i]; if (D > M) { const s = M / D; x *= s; y *= s; z *= s; }
      const a = tn[o], b = tn[o + 1], d = tn[o + 2], h = x * a + y * b + z * d, lim = c === 1 ? -Math.max(back[i], 0.05) : -back[i]; if (h < lim) { x += a * (lim - h); y += b * (lim - h); z += d * (lim - h); }
      p[o] = t[o] + x; p[o + 1] = t[o + 1] + y; p[o + 2] = t[o + 2] + z;
      if (c === 1) { // hanging cloth meets the legs, dressed as they are, and the hips
        for (let s = 1; s >= -1; s -= 2) { const T = s > 0 ? BI.thighL : BI.thighR, S = s > 0 ? BI.shinL : BI.shinR, Fd = under[s > 0 ? 'l' : 'r']; this.clear(i, inv[T], Fd, s, kn - 0.03, cr + 0.03); this.clear(i, inv[S], Fd, s, -0.03, kn + 0.03); } this.out1(o, inv[BI.hips], sk[BI.hips], under.c, 0, cr - 0.02, f.waist + 0.05, 1); if (p[o + 1] < 0.012) p[o + 1] = 0.012;
      } else if (c > 3) { this.out1(o, inv[BI.spine], sk[BI.spine], this.trunk || under.c, 0, f.hip - 0.02, f.waist + 0.06, 0.7); this.out1(o, inv[BI.chest], sk[BI.chest], this.trunk || under.c, 0, f.waist, f.armpit - 0.05, 0.7); } else if (c === 2 || c === 3) { const e = inv[BI.hips].elements, X = e[0] * p[o] + e[4] * p[o + 1] + e[8] * p[o + 2] + e[12], s = c === 2 ? 1 : -1; if (X * s < 0.002) { const k = 0.002 * s - X, m = sk[BI.hips].elements; p[o] += m[0] * k; p[o + 1] += m[1] * k; p[o + 2] += m[2] * k; } }
    } void last;
  }
  /** hanging cloth stays on its own side of a leg, however fast the leg swings */
  clear(i, I, F, s, y0, y1) {
    const p = this.p, o = i * 3, e = I.elements, X = p[o], Y = p[o + 1], Z = p[o + 2], y = e[1] * X + e[5] * Y + e[9] * Z + e[13]; if (y < y0 || y > y1) return; const f = this.f, x = (e[0] * X + e[4] * Y + e[8] * Z + e[12]) * s - f.lx(y), z = e[2] * X + e[6] * Y + e[10] * Z + e[14] - f.lz(y);
    const a = this.dir[i * 2], b = this.dir[i * 2 + 1]; let dx = (e[0] * a + e[8] * b) * s, dz = e[2] * a + e[10] * b; const l = Math.hypot(dx, dz); if (l < 0.25) return; dx /= l; dz /= l;
    const gap = this.gap, c = x * dx + z * dz, px = x - c * dx, pz = z - c * dz, w = Math.hypot(px, pz); let r = F.at(Math.atan2(dx, dz), y) + gap; if (w >= r) { if (w > 0.16) return; r = F.at(Math.atan2(px, pz), y) + gap; if (w >= r) return; } let h = Math.sqrt(r * r - w * w); r = F.at(Math.atan2(px + dx * h, pz + dz * h), y) + gap; if (w >= r) return; h = Math.sqrt(r * r - w * w);
    const t = ((h - c) / l) * smooth(1, 0.86, w / r); if (t <= 0) return; p[o] += a * t; p[o + 2] += b * t;
  }
  out1(o, I, M, F, s, y0, y1, k) {
    const p = this.p, e = I.elements, X = p[o], Y = p[o + 1], Z = p[o + 2], y = e[1] * X + e[5] * Y + e[9] * Z + e[13]; if (y < y0 || y > y1) return; const x = e[0] * X + e[4] * Y + e[8] * Z + e[12], z = e[2] * X + e[6] * Y + e[10] * Z + e[14]; if (s) leg(this.f, x, y, z, s); else mid(this.f, x, y, z);
    const r = F.at(pt.u, y) + 0.006, g = r - pt.r; if (g <= 0 || r < 0.02) return; const q = g * k, a = pt.dx * q, c = pt.dz * q, m = M.elements; p[o] += m[0] * a + m[8] * c; p[o + 1] += m[1] * a + m[9] * c; p[o + 2] += m[2] * a + m[10] * c;
  }
  write(zero) {
    const { n, p, t, tn, g, k, out } = this, L = this.W.links; if (zero) { out.fill(0); this.tex.needsUpdate = true; return; } g.fill(0); k.fill(0);
    for (let e = 0; e < L.length; e += 2) { const a = L[e], b = L[e + 1], A = a * 3, B = b * 3, x = t[B] - t[A], y = t[B + 1] - t[A + 1], z = t[B + 2] - t[A + 2], d = x * x + y * y + z * z + 1e-6; const ex = p[B] - t[B] - p[A] + t[A], ey = p[B + 1] - t[B + 1] - p[A + 1] + t[A + 1], ez = p[B + 2] - t[B + 2] - p[A + 2] + t[A + 2]; const ha = (ex * tn[A] + ey * tn[A + 1] + ez * tn[A + 2]) / d, hb = (ex * tn[B] + ey * tn[B + 1] + ez * tn[B + 2]) / d; g[A] -= x * ha; g[A + 1] -= y * ha; g[A + 2] -= z * ha; g[B] -= x * hb; g[B + 1] -= y * hb; g[B + 2] -= z * hb; k[a]++; k[b]++; }
    for (let i = 0; i < n; i++) { const o = i * 3, c = k[i] ? 2 / k[i] : 0; for (let q = 0; q < 3; q++) { out[i * 4 + q] = half(p[o + q] - t[o + q]); out[(n + i) * 4 + q] = half(g[o + q] * c); } } this.tex.needsUpdate = true;
  }
  dispose() { this.tex.dispose(); }
}

export const CLOTH_HEAD = `attribute vec4 aN; attribute vec4 aNw; uniform highp sampler2D uSim; uniform float uSimOn, uLay, uHang; uniform vec3 uJig; uniform vec2 uJy;
vec3 cl_at(int r){ return texelFetch(uSim, ivec2(int(aN.x+.5),r),0).xyz*aNw.x + texelFetch(uSim, ivec2(int(aN.y+.5),r),0).xyz*aNw.y + texelFetch(uSim, ivec2(int(aN.z+.5),r),0).xyz*aNw.z + texelFetch(uSim, ivec2(int(aN.w+.5),r),0).xyz*aNw.w; }`;
export const CLOTH_NORMAL = `
if (uSimOn > .5) objectNormal = normalize(objectNormal + cl_at(1));`;
/** outer layers win the depth test when two cloths touch */
export const CLOTH_DEPTH = `
{ float ly = uLay + (aPart > .2 && aPart < .3 ? 2.6 : aPart < -.5 ? uHang : 0.); if (ly > .01 && transformedNormal.z > 0.) { vec4 cq = projectionMatrix * vec4(mvPosition.xy, mvPosition.z + ly * .0045, 1.); gl_Position.z = cq.z / cq.w * gl_Position.w; } }`;
