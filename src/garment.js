// Cuts and sews a garment from a spec. Every garment in the game, on a rack, a mannequin, a person
// or the design table, comes from here.
//
// Attributes on the finished mesh:
//   aUV   (u across the front, v along the grain, u across the back, angle round the body)  metres
//   aF    distance in metres to the hem, cuff, neck and front opening: the shader sews ribs and stitches from it
//   aPart 0 body or legs, 1 left sleeve, 2 right sleeve
//   aTrim colour + kind for buttons, zips, buckles (0 cloth, .33 plain, .66 metal, 1 zip teeth)
import { openLevel } from './photo.js';
import * as THREE from 'three';
import { getForm, clamp, lerp, smooth } from './form.js';
import { BI, weldNormals } from './human.js';

export const NECKS = {
  crew: { w: 0.082, f: 0.075, b: 0.022 }, scoop: { w: 0.105, f: 0.15, b: 0.05 }, v: { w: 0.088, f: 0.18, b: 0.024, shape: 'v' },
  deepv: { w: 0.09, f: 0.235, b: 0.024, shape: 'v' }, square: { w: 0.115, f: 0.145, b: 0.075, shape: 'sq' }, sweet: { w: 0.112, f: 0.155, b: 0.10, shape: 'heart' },
  boat: { w: 0.135, f: 0.045, b: 0.03 }, turtle: { w: 0.02, f: 0.01, b: 0.01, up: 0.055 }, mock: { w: 0.02, f: 0.01, b: 0.01, up: 0.03 }, shirt: { w: 0.064, f: 0.052, b: 0.012 }, hood: { w: 0.08, f: 0.07, b: 0.016 },
  base: { w: 0.088, f: 0.115, b: 0.10 }, stand: { w: 0.068, f: 0.045, b: 0.012 }, polo: { w: 0.066, f: 0.06, b: 0.014 }, lapel: { w: 0.078, f: 0.27, b: 0.014, shape: 'v' },
};
const FAR = 9;
/** one number for a place, to a twentieth of a millimetre */
const spot = (p) => ((Math.round(p[0] * 2e4) + 32768) * 65536 + Math.round(p[1] * 2e4) + 4096) * 65536 + Math.round(p[2] * 2e4) + 32768;

/** 0 waist, 1 top of the leg, 2 knee, 3 ankle */
export function levelY(f, len) {
  const w = f.waist, c = f.crotch, k = f.knee, a = f.ankle + 0.015;
  return len <= 1 ? lerp(w, c, len) : len <= 2 ? lerp(c, k, len - 1) : lerp(k, a, len - 2);
}

function rng(seed) { let s = (seed * 9301 + 49297) >>> 0 || 1; return () => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5) >>> 0; return ((s ^ (s >>> 13)) >>> 0) / 4294967296; }; }

class Sew {
  constructor(form) { this.form = form; this.V = []; this.T = []; }

  add(p, u, f, part, w, trim) { this.V.push({ p, u, f, part, w, trim: trim || null, s: 0, sv: null }); return this.V.length - 1; }

  mix(i, j, t) {
    const a = this.V[i], b = this.V[j], m = (x, y) => x.map((v, k) => v + (y[k] - v) * t);
    const w = [];
    for (let k = 0; k < a.w.length; k += 2) w.push(a.w[k], a.w[k + 1] * (1 - t));
    for (let k = 0; k < b.w.length; k += 2) {
      let q = 0; while (q < w.length && w[q] !== b.w[k]) q += 2;
      if (q < w.length) w[q + 1] += b.w[k + 1] * t; else w.push(b.w[k], b.w[k + 1] * t);
    }
    this.V.push({ p: m(a.p, b.p), u: m(a.u, b.u), f: m(a.f, b.f), part: a.part, w, trim: a.trim, s: a.s + (b.s - a.s) * t, side: a.side, sv: null, o: a.o && b.o ? m(a.o, b.o) : null });
    return this.V.length - 1;
  }

  /** keep where val >= 0; with `both`, keep the two sides as separate pieces and hand each to `mark` */
  clip(val, both, exact) {
    const V = this.V, n0 = V.length, d = new Float32Array(n0);
    for (let i = 0; i < n0; i++) { d[i] = val(V[i]); if (Math.abs(d[i]) < 1e-5) d[i] = 1e-5; }
    const cut = new Map(), out = [], neg = [];
    const at = (i, j) => { const k = i < j ? i * 1e6 + j : j * 1e6 + i; let v = cut.get(k); if (v === undefined) {
      const a = Math.min(i, j), b = Math.max(i, j); let t = d[a] / (d[a] - d[b]);
      if (exact && V[a].o && V[b].o) { let lo = d[a] < 0 ? 0 : 1, hi = 1 - lo; const pa = V[a].o, pb = V[b].o; for (let n = 0; n < 7; n++) { if (exact([0, 1, 2].map((q) => pa[q] + (pb[q] - pa[q]) * t)) < 0) lo = t; else hi = t; t = (lo + hi) / 2; } }
      cut.set(k, (v = this.mix(a, b, clamp(t, 0.02, 0.98)))); } return v; };
    const half = (a, b, c, sg, to) => {
      const A = d[a] * sg > 0, B = d[b] * sg > 0, C = d[c] * sg > 0, k = A + B + C;
      if (k === 3) to.push(a, b, c);
      else if (k === 1) { if (B) [a, b, c] = [b, c, a]; else if (C) [a, b, c] = [c, a, b]; to.push(a, at(a, b), at(a, c)); } else if (k === 2) { if (!A) [a, b, c] = [b, c, a]; else if (!B) [a, b, c] = [c, a, b]; to.push(a, b, at(b, c), a, at(b, c), at(a, c)); }
    };
    const T = this.T;
    for (let t = 0; t < T.length; t += 3) { half(T[t], T[t + 1], T[t + 2], 1, out); if (both) half(T[t], T[t + 1], T[t + 2], -1, neg); }
    if (both) {
      const map = new Map();
      for (let i = 0; i < neg.length; i++) {
        let m = map.get(neg[i]);
        if (m === undefined) { const v = V[neg[i]]; V.push({ ...v, p: v.p.slice(), u: v.u.slice(), f: v.f.slice() }); m = V.length - 1; map.set(neg[i], m); }
        neg[i] = m;
      }
      both(new Set(out), new Set(neg));
      this.T = out.concat(neg);
    } else this.T = out;
  }

  /** Splits vertices so each triangle has one side and one unbroken angle. fn(v, tri) returns [key, patch]. */
  unshare(fn) {
    const map = new Map(), T = this.T, V = this.V;
    for (let t = 0; t < T.length; t += 3) {
      const tri = [T[t], T[t + 1], T[t + 2]], c = tri.map((i) => V[i]);
      for (let k = 0; k < 3; k++) {
        const [key, patch] = fn(c[k], c), id = tri[k] * 8 + key;
        let m = map.get(id);
        if (m === undefined) { V.push({ ...c[k], p: c[k].p, u: patch(c[k]), f: c[k].f.slice(), side: undefined }); m = V.length - 1; map.set(id, m); }
        T[t + k] = m;
      }
    }
  }

  /** edges that belong to one triangle, ignoring seams between pieces */
  border() {
    const V = this.V, T = this.T, key = (i) => spot(V[i].p);
    const id = new Map(), pid = (i) => { const k = key(i); let v = id.get(k); if (v === undefined) id.set(k, (v = id.size)); return v; };
    const E = new Map();
    for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) {
      const a = T[t + e], b = T[t + ((e + 1) % 3)], pa = pid(a), pb = pid(b);
      if (pa === pb) continue;
      const k = pa < pb ? pa * 1e6 + pb : pb * 1e6 + pa;
      if (E.has(k)) E.set(k, null); else E.set(k, [a, b]);
    }
    return [...E.values()].filter(Boolean);
  }

  normals() {
    const V = this.V, T = this.T, map = new Map();
    const nn = V.map((v) => { const k = spot(v.p); let n = map.get(k); if (!n) map.set(k, (n = [0, 0, 0])); return n; });
    for (let t = 0; t < T.length; t += 3) {
      const a = V[T[t]].p, b = V[T[t + 1]].p, c = V[T[t + 2]].p;
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      for (let e = 0; e < 3; e++) { const n = nn[T[t + e]]; n[0] += x; n[1] += y; n[2] += z; }
    }
    for (const n of map.values()) { const l = Math.hypot(n[0], n[1], n[2]) || 1; n[0] /= l; n[1] /= l; n[2] /= l; }
    return nn;
  }

  /** turns raw edges under, so hems, cuffs and necks have thickness */
  hemEdges(th, skip) {
    const B = this.border(), nn = this.normals(), V = this.V, lip = new Map();
    // average tangent pointing into the cloth, per vertex
    const into = new Map(), T = this.T, opp = new Map();
    for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) opp.set(T[t + e] * 1e6 + T[t + ((e + 1) % 3)], T[t + ((e + 2) % 3)]);
    for (const [a, b] of B) {
      const c = V[opp.get(a * 1e6 + b)].p, m = [0, 1, 2].map((k) => c[k] - (V[a].p[k] + V[b].p[k]) / 2), l = Math.hypot(...m) || 1;
      for (const i of [a, b]) { const s = into.get(i) || [0, 0, 0]; for (let k = 0; k < 3; k++) s[k] += m[k] / l; into.set(i, s); }
    }
    const mk = (i) => {
      let r = lip.get(i);
      if (!r) {
        const v = V[i], n = nn[i], t = into.get(i), l = Math.hypot(...t) || 1, f = v.f.map((x) => (x < 0.02 ? 0.3 : x));
        const p1 = [0, 1, 2].map((k) => v.p[k] - n[k] * th - (t[k] / l) * th * 0.35), p2 = [0, 1, 2].map((k) => v.p[k] - n[k] * th * 1.6 + (t[k] / l) * 0.016);
        r = [this.add(p1, v.u, f, v.part, v.w, v.trim), this.add(p2, v.u, f, v.part, v.w, v.trim)]; V[r[0]].sv = V[r[1]].sv = v.sv; lip.set(i, r);
      }
      return r;
    };
    for (const [a, b] of B) { if (skip && skip(V[a]) && skip(V[b])) continue; if (V[a].part >= 0 && V[a].part < 2.5 && Math.min(...V[a].f) > 0.02 && Math.min(...V[b].f) > 0.02) continue; const [a1, a2] = mk(a), [b1, b2] = mk(b); this.T.push(b, a, a1, b, a1, b1, b1, a1, a2, b1, a2, b2); }
  }

  /** under the arm the sleeve and the side follow different bones: share the pull out over a hand's width */
  easeArmpit(f) {
    const { V, T } = this, R = 0.15, y0 = f.armpit, x0 = Math.abs(f.S.x) - 0.005, zc = f.S.z, near = new Map(), key = (p) => Math.round(p[0] * 4000) + ',' + Math.round(p[1] * 4000) + ',' + Math.round(p[2] * 4000);
    const g = [], id = new Map(); const of = (i) => { let a = near.get(i); if (a !== undefined) return a; const v = V[i], d = Math.hypot(Math.abs(v.p[0]) - x0, (v.p[1] - y0) * (v.p[1] > y0 ? 1.5 : 1), (v.p[2] - zc) * 0.8); if (d > R || v.trim || v.part === 0.25 || v.part < -0.5) { near.set(i, -1); return -1; } const k = key(v.p); a = id.get(k); if (a === undefined) { id.set(k, (a = g.length)); const w = new Map(); for (let q = 0; q < v.w.length; q += 2) w.set(v.w[q], (w.get(v.w[q]) || 0) + v.w[q + 1]); g.push({ v: [], w, w0: w, m: 1 - d / R, n: new Set() }); } g[a].v.push(i); near.set(i, a); return a; };
    for (let t = 0; t < T.length; t += 3) { const a = of(T[t]), b = of(T[t + 1]), c = of(T[t + 2]); if (a >= 0 && b >= 0 && a !== b) { g[a].n.add(b); g[b].n.add(a); } if (b >= 0 && c >= 0 && b !== c) { g[b].n.add(c); g[c].n.add(b); } if (a >= 0 && c >= 0 && a !== c) { g[a].n.add(c); g[c].n.add(a); } }
    // the armhole: sleeve and side meet there without sharing corners
    const A = [], B = []; g.forEach((q, i) => (V[q.v[0]].part > 0.5 ? A : B).push(i)); for (const i of A) { const p = V[g[i].v[0]].p; let b = -1, bd = 0.018; for (const j of B) { const o = V[g[j].v[0]].p, d = Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]); if (d < bd) { bd = d; b = j; } } if (b >= 0) { g[i].n.add(b); g[b].n.add(i); g[i].tw = b; g[i].td = bd; } }
    this.armhole = A.filter((i) => g[i].tw !== undefined).map((i) => g[i].td);
    for (let it = 0; it < 26; it++) { const nx = g.map((q) => { if (!q.n.size) return q.w; const w = new Map(), k = Math.min(1, q.m * 2.2) * 0.8; for (const [b, x] of q.w) w.set(b, x * (1 - k)); for (const j of q.n) for (const [b, x] of g[j].w) w.set(b, (w.get(b) || 0) + (x * k) / q.n.size); return w; }); g.forEach((q, i) => (q.w = nx[i])); }
    for (const q of g) { const w = [...q.w].filter((e) => e[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4).flat(); for (const i of q.v) V[i].w = w; }
  }

  geometry() {
    // drop unused vertices
    const used = new Map(), idx = new Uint32Array(this.T.length);
    this.T.forEach((i, k) => { let m = used.get(i); if (m === undefined) used.set(i, (m = used.size)); idx[k] = m; });
    const n = used.size, pos = new Float32Array(n * 3), uv = new Float32Array(n * 4), F = new Float32Array(n * 4), part = new Float32Array(n), trim = new Uint8Array(n * 4), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), sim = new Float32Array(n * 2);
    for (const [i, m] of used) {
      const v = this.V[i];
      pos.set(v.p, m * 3); uv.set(v.u, m * 4); F.set(v.f, m * 4); part[m] = v.part; if (v.sv) sim.set(v.sv, m * 2);
      if (v.trim) for (let k = 0; k < 4; k++) trim[m * 4 + k] = v.trim[k] * 255;
      const w = []; for (let k = 0; k < v.w.length; k += 2) w.push([v.w[k], v.w[k + 1]]);
      w.sort((a, b) => b[1] - a[1]); w.length = Math.min(4, w.length);
      const s = w.reduce((a, b) => a + b[1], 0) || 1; let left = 255;
      for (let k = w.length - 1; k >= 0; k--) { const q = k ? Math.round((w[k][1] / s) * 255) : left; si[m * 4 + k] = w[k][0]; sw[m * 4 + k] = q; left -= q; }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aUV', new THREE.BufferAttribute(uv, 4)); g.setAttribute('aF', new THREE.BufferAttribute(F, 4));
    g.setAttribute('aPart', new THREE.BufferAttribute(part, 1)); g.setAttribute('aTrim', new THREE.BufferAttribute(trim, 4, true));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
    g.setAttribute('aSim', new THREE.BufferAttribute(sim, 2));
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(idx) : idx, 1));
    weldNormals(g);
    return g;
  }
}

/** height-field of the sewn cloth seen from the front (or back), to place pockets, buttons and lapels */
class Surface {
  constructor(sew, back) {
    const R = 0.01, X = 100, Y = 175; this.X = X; this.Y = Y; this.R = R; this.sg = back ? -1 : 1;
    this.z = new Float32Array(X * Y).fill(-9); this.id = new Int32Array(X * Y).fill(-1);
    const V = sew.V, T = sew.T, sg = this.sg; this.sew = sew;
    for (let t = 0; t < T.length; t += 3) {
      const a = V[T[t]], b = V[T[t + 1]], c = V[T[t + 2]];
      if (a.part > 0 || a.trim) continue;
      const ax = a.p[0] / R + 50, ay = a.p[1] / R, bx = b.p[0] / R + 50, by = b.p[1] / R, cx = c.p[0] / R + 50, cy = c.p[1] / R;
      const det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(det) < 1e-6) continue;
      for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy))); y <= Math.min(Y - 1, Math.max(ay, by, cy)); y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); x <= Math.min(X - 1, Math.max(ax, bx, cx)); x++) {
        const w1 = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / det, w2 = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / det;
        if (w1 < -0.01 || w2 < -0.01 || w1 + w2 > 1.01) continue;
        const z = sg * (a.p[2] + (b.p[2] - a.p[2]) * w1 + (c.p[2] - a.p[2]) * w2), i = y * X + x;
        if (z > this.z[i]) { this.z[i] = z; this.id[i] = w1 > w2 ? (w1 > 0.4 ? T[t + 1] : T[t]) : w2 > 0.4 ? T[t + 2] : T[t]; }
      }
    }
    for (let k = 0; k < 4; k++) {
      const z0 = this.z.slice(), i0 = this.id.slice();
      for (let y = 1; y < Y - 1; y++) for (let x = 1; x < X - 1; x++) { const i = y * X + x; if (z0[i] > -8) continue; let s = 0, n = 0, id = -1; for (const j of [i - 1, i + 1, i - X, i + X]) if (z0[j] > -8) { s += z0[j]; n++; id = i0[j]; } if (n) { this.z[i] = s / n; this.id[i] = id; } }
    }
  }

  at(x, y) {
    const fx = clamp(x / this.R + 50, 0, this.X - 1.01), fy = clamp(y / this.R, 0, this.Y - 1.01), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j;
    let s = 0, w = 0, id = -1, best = 0;
    for (const [a, b, k] of [[0, 0, (1 - u) * (1 - v)], [1, 0, u * (1 - v)], [0, 1, (1 - u) * v], [1, 1, u * v]]) {
      const q = (j + b) * this.X + i + a, z = this.z[q];
      if (z > -8) { s += z * (k + 1e-4); w += k + 1e-4; if (k >= best) { best = k; id = this.id[q]; } }
    }
    return w ? { z: (this.sg * s) / w, id } : null;
  }
}

// ------------------------------------------------------------------------------------------------
export function buildGarment(spec, build, { fine = true, layer = 0, tuck = false } = {}) {
  const f = getForm(build, fine), sew = new Sew(f), R = rng((spec.seed || 1) + 7);
  const out = { spec, build, layer };
  const kind = spec.kind, isTop = kind === 'top' || kind === 'dress' || kind === 'coat', isLeg = kind === 'legs';
  const lay = layer * 0.0055, thick = (spec.thick ?? 0.4) * 0.006;
  const fit = clamp((spec.fit ?? 0.4) + ((spec.size ?? 2) - 2) * 0.09, 0, 1.25);
  const ph = [R() * 6.3, R() * 6.3, R() * 6.3, R() * 6.3, R() * 6.3];
  if (isTop || isLeg) (isTop ? sewTop : sewLegs)(); else if (kind === 'belt') sewBelt(); else if (kind === 'skirt') sewSkirt(f.waist + 0.012 - (spec.rise ?? 0) * 0.05);
  if (sew.T.length && kind === 'belt') out.geometry = sew.geometry(); else if (sew.T.length) { const fr = frills(); details(); sew.hemEdges(0.0022 + thick * 0.55, out.seam && ((v) => Math.abs(v.p[1] - out.seam) < 0.0095 && v.f[0] > 0.02 && v.part < 1)); for (const q of fr) ruffle(q); if (spec.bow) bow(); if (kind === 'top' || kind === 'coat' || kind === 'dress') { sew.easeArmpit(f); } out.geometry = sew.geometry(); }
  return out;

  // -------- ruffles and bows
  /** finds the raw edges that get a frill: [hem, cuffs or armholes, neck, front opening], lengths in metres */
  function frills() {
    const rf = spec.ruffle || [0, 0, 0, 0], V = sew.V, T = sew.T, list = []; if (!spec.ruffle && !spec.tiers) return list;
    const nn = sew.normals(), key = (i) => { const p = V[i].p; return Math.round(p[0] * 4e3) + ',' + Math.round(p[1] * 4e3) + ',' + Math.round(p[2] * 4e3); }, opp = new Map();
    for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) opp.set(T[t + e] * 1e6 + T[t + ((e + 1) % 3)], T[t + ((e + 2) % 3)]);
    const border = sew.border();
    const chain = (edges, len, k, into) => {
      const from = new Map(), ends = new Set(), dir = new Map(), nor = new Map(), add = (m, q, v) => { const c = m.get(q) || [0, 0, 0]; for (let i = 0; i < 3; i++) c[i] += v[i]; m.set(q, c); };
      for (const [a, b] of edges) { const ka = key(a), kb = key(b); if (ka === kb) continue; from.set(ka, [a, b, ka, kb]); ends.add(kb); const t = into(a, b); for (const q of [ka, kb]) add(dir, q, t); add(nor, ka, nn[a]); add(nor, kb, nn[b]); }
      const run = (k0) => { const c = []; for (let q = k0, e; (e = from.get(q)); q = e[3]) { from.delete(q); c.push(e); } return c; }, runs = [];
      for (const k0 of [...from.keys()]) if (from.has(k0) && !ends.has(k0)) runs.push(run(k0)); while (from.size) runs.push(run(from.keys().next().value));
      for (const c of runs) { if (c.length < 4) continue; const ks = c.map((e) => e[2]).concat(c[c.length - 1][3]), loop = ks[0] === ks[ks.length - 1];
        for (const m of [dir, nor]) for (let it = 0; it < 5; it++) { const old = ks.map((q) => m.get(q)); ks.forEach((q, i) => { const N = ks.length - 1, a = old[i ? i - 1 : loop ? N - 1 : 0], b = old[i < N ? i + 1 : loop ? 1 : N]; const v = [0, 1, 2].map((j) => a[j] + b[j] + old[i][j] * 2), l = Math.hypot(...v) || 1; m.set(q, v.map((x) => x / l)); }); }
        list.push({ c, len, k, loop, dir, nor }); }
    };
    for (let k = 0; k < 4; k++) if (rf[k] > 0) chain(border.filter(([a, b]) => !V[a].trim && V[a].part !== 3 && V[a].f[k] < 0.004 && V[b].f[k] < 0.004), rf[k], k, (a, b) => { const c = V[opp.get(a * 1e6 + b)].p, m = [0, 1, 2].map((q) => c[q] - (V[a].p[q] + V[b].p[q]) / 2), l = Math.hypot(...m) || 1; return m.map((x) => (k === 2 ? -x : x) / l); });
    if (spec.tiers && out.tube) for (let i = 1; i < spec.tiers; i++) { const tb = out.tube, j = Math.round((i / spec.tiers) * tb.rows), W = tb.cols + 2, H = tb.cols / 2, e = []; if (!j || j >= tb.rows) continue; for (let s = 0; s < 2; s++) for (let c = 0; c < H; c++) { const q = tb.first + j * W + s * (H + 1) + c; e.push(s ? [q + 1, q] : [q, q + 1]); } chain(e, spec.tierLen || 0.055, 0, () => [0, 1, 0]); }
    return list;
  }

  function ruffle({ c, len, k, loop, dir, nor }) {
    const V = sew.V, L = [0]; for (const [a, b] of c) L.push(L[L.length - 1] + Math.hypot(...[0, 1, 2].map((q) => V[b].p[q] - V[a].p[q])));
    const tot = L[L.length - 1], waves = Math.max(3, Math.round(tot / (0.024 + len * 0.22))), per = fine ? 7 : 4, n = waves * per, rows = fine ? (len > 0.03 ? 4 : 3) : 2, ids = [], amp = Math.min(0.017, len * 0.3), lie = k === 2;
    for (let i = 0, e = 0; i <= n; i++) {
      const d = (i / n) * tot; while (e < c.length - 1 && L[e + 1] < d) e++; const [a, b, ka, kb] = c[e], t = clamp((d - L[e]) / (L[e + 1] - L[e] || 1)), A = V[a], B = V[b], lp = (x, y) => x.map((v, q) => lerp(v, y[q], t));
      const p = lp(A.p, B.p), into = lp(dir.get(ka), dir.get(kb)), nr = lp(nor.get(ka), nor.get(kb)), w = t < 0.5 ? A.w : B.w, sv = A.sv && B.sv ? lp(A.sv, B.sv) : null, tan = [into[1] * nr[2] - into[2] * nr[1], into[2] * nr[0] - into[0] * nr[2], into[0] * nr[1] - into[1] * nr[0]];
      const f0 = (i / per) * Math.PI * 2 + 0.5 * Math.sin(i * 0.37 + ph[1]), g = 1 + 0.22 * Math.sin(i * 0.21 + ph[2]), fade = loop ? 1 : smooth(0, 0.02, Math.min(d, tot - d));
      for (let j = 0; j <= rows; j++) {
        const v = j / rows, am = amp * v ** 0.75 * g * fade, out0 = 0.0022 + thick * 0.4 + am * (1 + Math.sin(f0)) + (lie ? 0.002 + len * 0.16 * v : 0.006 * v), dn = -(len * v * fade - 0.007) - (lie ? 0.004 : 0), sd = am * 0.7 * Math.cos(f0);
        const id = sew.add([0, 1, 2].map((q) => p[q] + into[q] * dn + nr[q] * out0 + tan[q] * sd), [d * 1.5, len * v, len * (1 - v), 0], [len * (1 - v) + 0.0005, FAR, FAR, FAR], sv ? -4 : 4, w); V[id].sv = sv; ids.push(id);
      }
    }
    const R0 = rows + 1; for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const q = ids[i * R0 + j], b = ids[(i + 1) * R0 + j]; if (lie) sew.T.push(q, b + 1, b, q, q + 1, b + 1); else sew.T.push(q, b, b + 1, q, b + 1, q + 1); }
  }

  /** a ribbon bow. spec.bow: [place, size, tail length] */
  function bow() {
    const [at, size = 0.05, tail = 0.08] = spec.bow, V = sew.V, back = at === 'back', S = new Surface(sew, back), sg = S.sg, hy = out.tube ? out.yCut : out.hemY;
    const y = at === 'neck' ? (() => { let q = f.neck; for (let i = 0; i < 60; i++) { const s = S.at(0, q); if (s && s.id >= 0 && s.z > f.zc(q) + 0.03) break; q -= 0.006; } return q - 0.012; })() : at === 'chest' ? f.bust + 0.03 : kind === 'skirt' || isLeg ? out.yCut - 0.018 : at === 'hem' ? hy + 0.05 : f.waist, x0 = at === 'hip' ? 0.09 : 0, s = S.at(x0, y); if (!s || s.id < 0) return;
    const w = V[s.id].w, z0 = s.z + sg * (0.005 + thick), K = (px, py, pz, u, v) => sew.add([x0 + px, y + py, z0 + sg * pz], [u, v, u, 0], [FAR, FAR, FAR, FAR], 5, w), quad = (g, nx, ny, flip) => { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = g[i * (ny + 1) + j], b = g[(i + 1) * (ny + 1) + j]; if (flip === sg > 0) sew.T.push(a, b, b + 1, a, b + 1, a + 1); else sew.T.push(a, b + 1, b, a, a + 1, b + 1); } };
    for (const sd of [-1, 1]) {
      const g = [], nx = 12, ny = 4; for (let i = 0; i <= nx; i++) { const a = (i / nx) * Math.PI * 2, r = 0.5 - 0.5 * Math.cos(a), h = size * (0.13 + 0.5 * r ** 0.8), pz = Math.sin(a) * size * 0.2; for (let j = 0; j <= ny; j++) { const v = j / ny - 0.5; g.push(K(sd * (0.004 + size * r), v * 2 * h * 0.5 + size * 0.1 * r, 0.004 + size * 0.1 + pz + Math.cos(v * 9) * size * 0.025 * (1 - r), i * 0.008, v * h)); } } quad(g, nx, ny, sd > 0);
      const q = []; for (let i = 0; i <= 8; i++) { const t = i / 8, cx = sd * (0.004 + tail * (0.3 * t + 0.1 * Math.sin(t * 3))), cy = -t * tail, wd = size * (0.11 + 0.1 * t), pz = 0.004 + 0.005 * Math.sin(t * 6 + sd); for (let j = 0; j <= 2; j++) q.push(K(cx + (j / 2 - 0.5) * 2 * wd, cy + (i === 8 && j === 1 ? wd * 0.8 : 0), pz + (j === 1 ? 0.0025 : 0), t * tail, j * 0.01)); } quad(q, 8, 2, false);
    }
    const kn = [], m = 8; for (let i = 0; i <= m; i++) for (let j = 0; j <= m; j++) { const a = (i / m) * Math.PI * 2, b = (j / m) * Math.PI, r = Math.sin(b); kn.push(K(Math.cos(a) * r * size * 0.13, Math.cos(b) * size * 0.17, size * 0.13 + Math.sin(a) * r * size * 0.13, i * 0.003, j * 0.003)); } quad(kn, m, m, false);
  }

  function shellVerts() {
    const { P, si, sw, n, tris } = f;
    for (let i = 0; i < n; i++) {
      const w = []; for (let k = 0; k < 4; k++) if (sw[i * 4 + k]) w.push(si[i * 4 + k], sw[i * 4 + k] / 255);
      sew.V.push({ p: [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], u: [0, 0, 0, 0], f: [FAR, FAR, FAR, FAR], part: 0, w, trim: null, s: 0, i, o: [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]] });
    }
    sew.T = Array.from(tris);
  }

  function folds(th, y, k) { return Math.sin(th * 5 + ph[0] + k * 1.5) * 0.45 + Math.sin(th * 8 + ph[1] - k * 2.2) * 0.35 + Math.sin(th * 13 + ph[2] + k * 3) * 0.2 + Math.sin(y * 38 + th * 3 + ph[3]) * 0.12; }

  function torsoTarget(o) {
    const tor = f.torso, hull = tor.hull(), hang = tor.hang(f.armpit - 0.01), yb = f.crotch + 0.055;
    return (y, th) => {
      const yq = Math.max(y, yb);
      const h = tor.at(yq, th, hull), g = tor.at(yq, th, hang);
      let r = lerp(h, g, o.hang) + o.ease + (o.flare || 0) * Math.max(0, o.top - y) + (spec.over || 0) * smooth(f.waist + 0.03, f.hip + 0.02, y);
      if (o.cinch) { const c = tor.at(Math.max(o.hem + 0.02, yb), th, hull) + 0.008 + lay; r = lerp(r, Math.min(r, c), smooth(o.hem + 0.075, o.hem + 0.035, y)) + Math.sin(clamp((o.hem + 0.13 - y) / 0.1) * Math.PI) * 0.012 * fit; }
      if (o.tuck) r = lerp(r, Math.min(r, h + 0.003 + lay), smooth(f.waist + 0.085, f.waist + 0.01, y));
      if (o.belt) r = lerp(r, h + 0.004 + lay, Math.exp(-(((y - f.waist) / 0.045) ** 2)));
      return r;
    };
  }

  /** a leather belt through loops, with a buckle */
  function sewBelt() {
    const w = spec.wide || 0.031, y0 = f.waist - 0.014, n = 72, tk = 0.0032, hull = f.torso.hull(), J = [BI.hips, 0.62, BI.spine, 0.38], M = [...(spec.trim || [0.78, 0.6, 0.32]), 0.66], Lc = [...(spec.loops || [0.2, 0.32, 0.46]), 0.33];
    const at = (a, y, o) => { const r = f.torso.at(y, a, hull) + 0.007 + lay + o; return [Math.sin(a) * r, y, f.zc(y) + Math.cos(a) * r]; }, put = (p, u, e, t) => sew.add(p, u, [e, FAR, FAR, FAR], 0, J, t || null);
    const prof = [[-0.5, 0], [-0.47, 1], [-0.25, 1.12], [0, 1.16], [0.25, 1.12], [0.47, 1], [0.5, 0]], ids = [], a0 = 0.09, per = f.arc(y0, 0.012)(Math.PI) / Math.PI;
    for (let i = 0; i <= n; i++) { const a = lerp(-0.2, Math.PI * 2 + 0.02, i / n), lift = a > Math.PI * 2 - 0.2 ? 0.0026 : 0; for (const [v, o] of prof) ids.push(put(at(a, y0 + v * w, o * tk + lift), [a * per, v * w, a * per, a], (0.5 - Math.abs(v)) * w)); }
    const R = prof.length; for (let i = 0; i < n; i++) for (let j = 0; j < R - 1; j++) { const q = ids[i * R + j], b = q + R; sew.T.push(q, b + 1, q + 1, q, b, b + 1); }
    // boxes: [angle, half width in angle, y0, y1, out0, out1]
    const box = (a, da, ya, yb, o0, o1, t) => { const q = []; for (const o of [o0, o1]) for (const [s, y] of [[-1, ya], [1, ya], [1, yb], [-1, yb]]) q.push(put(at(a + s * da, y, o), [0, 0, 0, 0], FAR, t)); const F = (a, b, c, d) => sew.T.push(q[a], q[b], q[c], q[a], q[c], q[d]); F(4, 5, 6, 7); F(0, 4, 7, 3); F(1, 2, 6, 5); F(3, 7, 6, 2); F(0, 1, 5, 4); };
    const h = w / 2 + 0.0045, b = 0.0042, o0 = tk + 0.0012, o1 = tk + 0.0062, x = 0.02 / 0.12, c = a0 - 0.06; for (const s of [-1, 1]) { box(c, x, y0 + s * h - b / 2, y0 + s * h + b / 2, o0, o1, M); box(c + s * x, b / 2 / 0.12, y0 - h, y0 + h, o0, o1, M); } box(c - x * 0.05, x * 0.98, y0 - 0.0014, y0 + 0.0014, o1 - 0.002, o1 + 0.0012, M);
    if (spec.loops !== 0) for (const a of [0.62, -0.62, 1.75, -1.75, Math.PI]) box(a, 0.0052 / 0.13, y0 - w / 2 - 0.007, y0 + w / 2 + 0.007, tk * 0.9, tk + 0.0032, Lc);
    out.hemY = out.yCut = y0;
  }

  // -------- tops, dresses, coats
  function sewTop() {
    const V = sew.V, { P, N } = f, nk = { ...NECKS[spec.neck || 'crew'] };
    if (spec.neckDepth) nk.f = lerp(nk.f * 0.7, nk.f * 1.5, spec.neckDepth);
    if (spec.nk) [nk.w, nk.f, nk.b] = spec.nk;
    for (const k of ['w', 'f', 'b']) nk[k] *= f.k;
    nk.w += fit * 0.004;
    if ((spec.slv ?? 0) <= 0) nk.w = Math.min(nk.w, f.S.x - (spec.inset ?? 0.03) - (spec.strap || 0.026));
    const slv = spec.slv ?? 0, half = spec.half && kind === 'top', dress = kind === 'dress', hemY = half ? f.hip + 0.036 : levelY(f, spec.len ?? 1), yCut = Math.max(hemY, dress && !spec.sheath ? f.waist - 0.005 : f.hip + 0.035);
    const ease = spec.nude ? 0.0006 : 0.004 + lay + thick + 0.02 * fit, hangA = smooth(0.12, 0.62, fit);
    const target = torsoTarget({ hang: hangA, ease, flare: spec.flareTop ?? (fit > 0.55 ? 0.03 * (fit - 0.55) : 0), top: f.bust, hem: hemY, cinch: spec.cinch, belt: spec.belt, tuck: tuck && !dress });
    const amp = (0.0015 + 0.0105 * fit) * (spec.stiff ? 0.45 : 1), slvLen = slv <= 0 ? 0 : 0.03 + slv * (f.armLen - 0.02);
    const Wd = spec.slvW ?? 0.3, shape = spec.slvShape || 'straight', cuff = spec.cuff, roll = spec.roll || 0;
    const end = slvLen * (1 - roll * 0.42);
    const openG = spec.open ? spec.openAmt || 0 : 0, yN = f.neck;
    const gap = (y) => openG * (0.03 + 0.055 * smooth(yN, f.waist, y) + 0.03 * smooth(f.waist, hemY, y));
    shellVerts();
    // half tucked: the middle of the front goes behind the belt, the rest hangs over it
    const tk = (x, z, y) => (half && z > f.zc(y) ? smooth(0.16, 0.03, Math.abs(x + 0.015)) ** 1.4 : 0), hem = (x, z, y) => lerp(hemY, f.waist + 0.012, tk(x, z, y)); if (half) out.tk = tk;
    const inset = spec.inset ?? 0.03;
    for (const v of V) {
      const i = v.i, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], A = f.A[i], sd = f.side[i];
      v.s = A; v.side = sd;
      const zc = f.zc(y), th = Math.atan2(x, z - zc), r = Math.hypot(x, z - zc);
      let d;
      if (f.arm[i]) {
        const cx = f.C[i * 3], cy = f.C[i * 3 + 1], cz = f.C[i * 3 + 2], rr = f.rad[i] || 1e-4, t = clamp(A / Math.max(slvLen, 0.05));
        const ux = (x - cx) / rr, uy = (y - cy) / rr, uz = (z - cz) / rr, k = smooth(0, 0.075, A);
        const cap = 0.046 * f.k + 0.011 * fit + 0.007 * Wd, loose = clamp(fit * 0.7 + Wd * 0.8 - 0.06);
        let q = lerp(rr, Math.max(rr, cap * (1 - 0.32 * t)), loose) + ease * 0.6 + Wd * 0.016 * k;
        if (shape === 'puff') q += 0.05 * Math.max(0, Math.sin(Math.PI * clamp(t * 1.02))) ** 0.7 * (0.5 + Wd);
        if (shape === 'bell') q += 0.085 * t * t * (0.5 + Wd);
        if (shape === 'balloon') q += 0.055 * Math.max(0, Math.sin(Math.PI * clamp(t ** 2.3))) * (0.6 + Wd);
        if (shape !== 'puff') { const lie = smooth(-0.25, 0.85, -ux * sd * f.d1.y + uy * f.d1.x) * (0.3 + 0.55 * smooth(0.26, 0.04, A)); q = lerp(q, Math.min(q, rr + ease * 0.45 + 0.002), lie); }
        const e = end - A;
        if (cuff || shape === 'puff' || shape === 'balloon') q = lerp(q, Math.min(q, rr + 0.006 + lay + thick), smooth(0.075, 0.03, e)) + (cuff ? Math.sin(clamp((0.14 - e) / 0.1) * Math.PI) * 0.01 * loose : 0);
        if (roll) q += 0.006 * smooth(0.05, 0.03, e) * (e > 0 ? 1 : 0);
        const ang = Math.atan2(uz, uy * sd);
        q += k * loose * (spec.stiff ? 0.5 : 1) * (0.0028 * Math.sin(A * 80 + ang * 2 + ph[0]) * (0.35 + Math.exp(-(((A - f.L1) / 0.09) ** 2)) + smooth(0.2, 0.05, e)) + 0.002 * Math.sin(ang * 4 + A * 21 + ph[1]));
        d = [ux * (q - rr) * k + N[i * 3] * ease * (1 - k), uy * (q - rr) * k + N[i * 3 + 1] * ease * 0.75 * (1 - k), uz * (q - rr) * k + N[i * 3 + 2] * ease * (1 - k)];
        const pa = Math.atan2(uz, -uy * 0.75 - 0);
        void pa;
        // angle round the arm: 0 on top of the arm, cut underneath
        const top = Math.atan2(uz, uy * 0.72 + Math.abs(ux) * Math.sign(ux * sd) * 0.69);
        const ra = (out.ra = 0.055 * f.k * (1 + loose * 0.25) + Wd * 0.015);
        v.arm = [top, ra]; v.u = [top * ra, -A, 0, 0];
        v.f = [FAR, end - A, FAR, FAR];
      } else {
        const chest = smooth(f.S.y + 0.055, f.bust, y), n0 = ease * (0.4 + 0.6 * chest);
        const b = smooth(f.armpit + 0.035, f.armpit - 0.07, y);
        let q = Math.max(target(y, th), 0) + amp * folds(th, y, y * 6) * smooth(f.bust + 0.02, Math.min(hemY, f.waist) - 0.02, y);
        if (half) { const w = tk(x, z, y); if (w) { q += 0.012 * w * smooth(f.waist + 0.02, f.waist + 0.06, y) * smooth(f.waist + 0.15, f.waist + 0.08, y); q = lerp(q, Math.min(q, r + 0.004 + lay), w * smooth(f.waist + 0.07, f.waist + 0.02, y)); } }
        q = Math.max(q, r + (spec.nude ? 0.0004 : 0.0025 + lay + thick * 0.6)); if (spec.nude) q = r + 0.0006;
        const dx = x / (r || 1), dz = (z - zc) / (r || 1);
        d = [lerp(N[i * 3] * n0, dx * (q - r), b), lerp(N[i * 3 + 1] * n0, 0, b), lerp(N[i * 3 + 2] * n0, dz * (q - r), b)];
        // cloth bridges the chest instead of sinking between
        const front = z > zc ? 1 : 0;
        const nf = f.neckField(x, y, z, nk);
        const upper = nk.up ? Math.min(yN + nk.up * f.k + 0.03 - y, FAR) : Math.min(nf, y > yN + 0.03 && Math.abs(x) < nk.w ? -1 : FAR);
        const lapel = spec.neck === 'lapel' && openG < 0.05;
        void lapel;
        v.f = [y - hem(x, z, y), FAR, upper, front && spec.open ? Math.abs(x) - gap(y) : FAR];
        v.th = Math.abs(th);
      }
      v.p = [x + d[0], y + d[1], z + d[2]]; if (!f.arm[i] && v.f[3] < 8) v.f[3] = Math.abs(v.p[0]) - gap(y);
      if (slv <= 0) {
        const cutx = f.S.x - inset + ((inset + 0.014) / 0.05) * Math.max(0, f.S.y - 0.045 - y);
        v.cut = Math.min(cutx - Math.abs(x), f.arm[i] ? 0.02 - A : FAR);
      }
    }
    { // the shoulder: body and sleeve share their slack, so there is no bump at the armhole
      const T = f.tris, zone = new Uint8Array(V.length), D = V.map((v) => [v.p[0] - v.o[0], v.p[1] - v.o[1], v.p[2] - v.o[2]]); for (const v of V) { const i = v.i, y = v.o[1]; if (f.arm[i] ? f.A[i] < 0.15 : Math.abs(v.o[0]) > f.S.x - 0.075 && y > f.armpit - 0.1) zone[i] = 1; }
      const pr = []; for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) { const q = T[t + e], w = T[t + ((e + 1) % 3)]; if (q < w && (zone[q] || zone[w])) pr.push(q, w); }
      const S = V.map(() => [0, 0, 0, 0]); for (let it = 0; it < 9; it++) { for (const q of S) q[0] = q[1] = q[2] = q[3] = 0; for (let e = 0; e < pr.length; e += 2) { const q = pr[e], w = pr[e + 1]; for (let k = 0; k < 3; k++) { S[q][k] += D[w][k]; S[w][k] += D[q][k]; } S[q][3]++; S[w][3]++; } for (let i = 0; i < V.length; i++) if (zone[i] && S[i][3]) for (let k = 0; k < 3; k++) D[i][k] = D[i][k] * 0.4 + (S[i][k] / S[i][3]) * 0.6; }
      for (let i = 0; i < V.length; i++) if (zone[i]) { const N3 = i * 3, min = spec.nude ? 0.0003 : 0.003 + lay * 0.8 + thick * 0.5, h = D[i][0] * N[N3] + D[i][1] * N[N3 + 1] + D[i][2] * N[N3 + 2], q = Math.max(0, min - h); for (let k = 0; k < 3; k++) V[i].p[k] = V[i].o[k] + D[i][k] + N[N3 + k] * q; }
    }
    // armhole seam
    if (slv > 0) {
      sew.V.forEach((v) => { v.s0 = v.s; });
      sew.clip((v) => v.s, (slvSet, bodySet) => {
        for (const i of slvSet) { const v = V[i]; v.part = v.p[0] > 0 ? 1 : 2; if (v.f[1] > 8 || v.f[0] < 8) { v.f = [FAR, end, FAR, FAR]; } }
        for (const i of bodySet) { const v = V[i]; if (v.f[1] < 8) v.f[1] = FAR; if (v.f[0] > 2) v.f[0] = v.p[1] - hem(v.p[0], v.p[2], v.p[1]); if (v.f[2] > 2) v.f[2] = FAR; }
      });
    } else {
      // sleeveless: the armhole edge takes the cuff slot
      for (const v of V) { v.f[1] = v.cut; if (f.arm[v.i]) v.f[0] = v.f[2] = v.f[3] = FAR; }
    }
    const arc = f.arc(f.bust, ease + 0.01); out.arc = arc;
    // grain: body unrolled from the centre front, sleeves from the top of the arm
    sew.unshare((v, tri) => {
      if (v.part) {
        const a = tri.map((q) => q.u[0]), ra = tri.find((q) => q.arm)?.arm?.[1] || 0.055, big = Math.max(...a) - Math.min(...a) > ra * Math.PI;
        return big && v.u[0] < 0 ? [1, (q) => [q.u[0] + 2 * Math.PI * ra, q.u[1], 0, 0]] : [0, (q) => q.u.slice()];
      }
      const sd = tri[0].p[0] + tri[1].p[0] + tri[2].p[0] >= 0 ? 1 : -1;
      return [sd > 0 ? 2 : 3, (q) => { const a = Math.atan2(Math.max(sd * q.p[0], 0), q.p[2] - f.zc(q.p[1])); return [sd * arc(a), q.p[1], sd * (arc(a) - arc(Math.PI)), a]; }];
    });
    sew.clip((v) => v.f[1]);
    if (spec.off) { const y0 = f.S.y - spec.off; for (const v of V) { const d = y0 - v.p[1], b = spec.ph ? smooth(0.115, 0.1, d) * smooth(-0.03, 0.01, d) : 0; v.f[2] = d; if (b > 0) { const cx = v.part ? v.p[0] : 0, r = Math.hypot(v.p[0] - cx, v.p[2] - f.zc(y0)) || 1; if (!v.part) v.p[0] *= 1 + (0.009 * b) / r; v.p[2] += ((v.p[2] - f.zc(y0)) / r) * 0.011 * b; } } sew.clip((v) => y0 - v.p[1]); }
    sew.clip((v) => (v.part ? 1 : v.f[0] - (yCut - hemY)));
    if (tuck && !dress) sew.clip((v) => (v.part ? 1 : v.p[1] - (f.waist - 0.055)));
    if (!spec.off) sew.clip((v) => v.f[2], null, nk.up ? null : (o) => f.neckField(o[0], o[1], o[2], nk));
    if (spec.under) { const used = new Set(sew.T); out.topY = Math.max(...[...used].map((i) => (V[i].part ? 0 : V[i].p[1]))); const u = { w: 0.128 * f.k, f: 0.135 * f.k, b: 0.075 * f.k }; sew.clip((v) => (v.part ? 1 : f.neckField(v.o ? v.o[0] : v.p[0], v.o ? v.o[1] : v.p[1], v.o ? v.o[2] : v.p[2], u))); }
    if (openG > 0) sew.clip((v) => v.f[3]);
    // below the hip (or a dress's waist) cloth hangs free
    if (hemY < yCut - 0.012 && !tuck) {
      const fl = dress ? spec.flare ?? 0.4 : 0.1 + fit * 0.12, full = dress ? spec.full ?? 0.4 : fit * 0.35;
      out.seam = yCut;
      const body = V.length; hangTube(yCut, hemY, target, { flare: fl, full, pleats: spec.pleats, gap: openG ? gap : null, arc, close: !dress ? 0.3 : fl < 0.3 ? 0.5 : 0, crease: dress ? null : (y, th) => amp * folds(th, y, y * 6) * smooth(f.bust + 0.02, Math.min(hemY, f.waist) - 0.02, y) });
      stitch(body);
    }
    out.yCut = yCut; out.hemY = hemY;
    const yHid = out.tube ? yCut - (yCut - hemY) * (dress ? 0.3 : hemY > f.crotch - 0.12 ? 0.55 : 0.12) : 0; // cloth that swings may uncover what is under it
    out.covers = (x, y, z, A, arm, still) => {
      if (half && !arm && y < hem(x, z, y) + 0.045) return false;
      if (spec.off && y > f.S.y - spec.off - 0.035) return false;
      if (spec.ph && y > openLevel(spec, f, hemY, z < f.zc(y)) - (z < f.zc(y) ? 0.17 : 0.12)) return false;
      if (arm) return slv > 0 && A < end - 0.035;
      if (y > f.armpit && Math.abs(x) > f.S.x - (slv > 0 ? 0 : inset + 0.03)) return slv > 0;
      if (y < (out.tube && (!dress || (spec.flare ?? 0.4) < 0.3) ? hemY + 0.014 : Math.max(yCut, tuck ? f.waist - 0.05 : 0) + 0.03)) return false;
      const nf = nk.up && !spec.under ? yN + nk.up - 0.02 - y : f.neckField(x, y, z, nk);
      if (nf < (spec.under ? 0.09 : 0.028)) return false;
      if (!still && !arm && (y < yHid || (openG && y < yCut + 0.03))) return false; // an open coat swings away from what is under it
      return !(openG && z > f.zc(y) && Math.abs(x) < gap(y) + 0.085);
    };
  }

  /** sews the hanging part to the piece above it: same edge, same bones, no step */
  function stitch(n) {
    const V = sew.V, tb = out.tube, H = tb.cols / 2, y0 = tb.y0, used = new Set(sew.T), ed = [], z0 = f.zc(y0), ang = (v) => Math.atan2(v.p[0], v.p[2] - z0);
    for (let i = 0; i < n; i++) { const v = V[i]; if (used.has(i) && !v.part && Math.abs(v.p[1] - y0) < 1e-3) ed.push([ang(v), v]); } if (ed.length < 6) return; ed.sort((a, b) => a[0] - b[0]);
    const near = (a) => { let lo = 0, hi = ed.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ed[m][0] <= a) lo = m; else hi = m; } return Math.abs(ed[lo][0] - a) < Math.abs(ed[hi][0] - a) ? ed[lo][1] : ed[hi][1]; };
    const blend = (a, b, t) => { const w = []; for (let k = 0; k < a.length; k += 2) w.push(a[k], a[k + 1] * (1 - t)); for (let k = 0; k < b.length; k += 2) { let q = 0; while (q < w.length && w[q] !== b[k]) q += 2; if (q < w.length) w[q + 1] += b[k + 1] * t; else w.push(b[k], b[k + 1] * t); } return w; };
    const W = tb.cols + 2, up = Array.from({ length: W }, (_, k) => near(ang(V[tb.first + k])).w); up[H + 1] = up[0]; up[W - 1] = up[H];
    for (let j = 0; j <= tb.rows; j++) for (let k = 0; k < W; k++) { const v = V[tb.first + j * W + k], t = smooth(0.14, 0, y0 - v.p[1]); if (t > 0) v.w = blend(v.w, up[k], t); }
    // where the tube's edge runs in each direction
    const rim = []; for (let s = 0; s < 2; s++) for (let c = 0; c <= H; c++) { const v = V[tb.first + s * (H + 1) + c]; let a = ang(v); if (s && c === H) a = -Math.PI; if (!s && c === H) a = Math.PI; rim.push([a, v]); } rim.sort((a, b) => a[0] - b[0]);
    const at = (a) => { let k = 0; while (k < rim.length - 2 && rim[k + 1][0] < a) k++; const A = rim[k], B = rim[k + 1], t = clamp((a - A[0]) / (B[0] - A[0] || 1)); return [lerp(A[1].p[0], B[1].p[0], t), lerp(A[1].p[2], B[1].p[2], t), A[1].w, B[1].w, t]; };
    const off = new Float32Array(96), cnt = new Float32Array(96); for (const [a, v] of ed) { const q = at(a), b = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 95.99); off[b] += Math.hypot(q[0], q[1] - z0) - Math.hypot(v.p[0], v.p[2] - z0); cnt[b]++; }
    for (let b = 0; b < 96; b++) if (cnt[b]) off[b] /= cnt[b]; for (let it = 0; it < 48; it++) for (let b = 0; b < 96; b++) if (!cnt[b]) { const l = (b + 95) % 96, r = (b + 1) % 96, k = (cnt[l] ? 1 : 0) + (cnt[r] ? 1 : 0); if (k) { off[b] = ((cnt[l] ? off[l] : 0) + (cnt[r] ? off[r] : 0)) / k; cnt[b] = 0.5; } }
    const edge = new Set(ed.map((q) => q[1]));
    for (let i = 0; i < n; i++) { const v = V[i], d = v.p[1] - y0; if (v.part || d > 0.09 || d < -1e-3 || !used.has(i)) continue; const a = ang(v); if (edge.has(v)) { const q = at(a); v.p = [q[0], y0, q[1]]; v.w = blend(q[2], q[3], q[4]); continue; } const x = ((a + Math.PI) / (Math.PI * 2)) * 96 - 0.5, b = Math.floor(x), k = lerp(off[(b + 96) % 96], off[(b + 97) % 96], x - b) * smooth(0.09, 0, d), r = Math.hypot(v.p[0], v.p[2] - z0) || 1; v.p[0] *= 1 + k / r; v.p[2] = z0 + (v.p[2] - z0) * (1 + k / r); }
  }

  // -------- hanging tube: skirts, dress skirts, coat tails. Kept apart so it can be simulated.
  function hangTube(y0, y1, target, o) {
    const cols = fine ? (o.pleats ? 132 : clamp(Math.round(((0.2 + o.flare * (y0 - y1)) * 6.28 * 0.8) / 0.02 / 4) * 4, 80, 132)) : 40, rows = clamp(Math.ceil((y0 - y1) / (fine ? 0.024 : 0.075)), 2, 42);
    const hips = f.crotch + 0.05, half = cols / 2, tube = { cols, rows, y0, y1, pos: [], nor: [], base: new Float32Array((cols + 2) * (rows + 1) * 3), fold: new Float32Array((cols + 2) * (rows + 1)), out: new Float32Array((cols + 2) * (rows + 1) * 3), };
    const tor = f.torso, hull = tor.hull(), idx = [];
    const zAt = (y) => lerp(f.zc(Math.max(y, hips)), f.zc(y0), 0.5), rings = new Map();
    const legR = (y, th) => { // both thighs and the gap between them, as one hull seen from the middle
      if (y > f.crotch + 0.02) return 0; const key = Math.round(y / 0.025); let h = rings.get(key);
      if (!h) {
        const yy = Math.min(key * 0.025, f.crotch - 0.01), cx = f.lx(yy), cz = f.lz(yy) - zAt(y), lh = f.leg.hull(), pt = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, r = f.leg.at(yy, a, lh); for (const s of [1, -1]) pt.push([s * (cx + Math.sin(a) * r), cz + Math.cos(a) * r]); }
        h = new Float32Array(64); for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; h[i] = Math.max(...pt.map((q) => q[0] * Math.sin(a) + q[1] * Math.cos(a))); } // support widths
        const r = new Float32Array(64); for (let i = 0; i < 64; i++) { let m = 9; for (let j = -14; j <= 14; j++) m = Math.min(m, h[(i + j + 64) % 64] / Math.cos((j / 64) * Math.PI * 2)); r[i] = m; } rings.set(key, (h = r));
      }
      const u = (((th / (Math.PI * 2)) % 1) + 1) % 1 * 64, i = u | 0; return lerp(h[i % 64], h[(i + 1) % 64], u - i) + 0.006;
    };
    let prev = null; const open0 = []; const z0 = f.zc(y0), W2 = cols + 2, rad = new Float32Array(W2 * (rows + 1));
    for (let j = 0; j <= rows; j++) {
      const t = j / rows, y = lerp(y0, y1, t), cur = new Float32Array(cols + 2), y0g = (open0[j] = o.gap ? Math.asin(clamp(o.gap(y) / (target(Math.max(y, hips), 0.3) + o.flare * (y0 - y) * 0.7), 0, 0.96)) : 0);
      for (let s = 0; s < 2; s++) for (let c = 0; c <= half; c++) {
        const k = s * (half + 1) + c, sd = s ? -1 : 1;
        const a = lerp(y0g, Math.PI, c / half), th = sd * a;
        let r = target(Math.max(y, hips), th);
        const drop = y0 - y;
        r = Math.max(r, tor.at(Math.max(y, hips), th, hull) + 0.006 + lay + thick);
        if (y < hips) r = Math.max(r, legR(y, th) * smooth(hips, hips - 0.12, y) + lay);
        r += o.flare * drop * (0.55 + 0.45 * t) * (o.crease ? smooth(-0.01, 0.07, drop) : 1); if (o.crease) r += o.crease(y, th) * (1 - 0.5 * t);
        if (prev) r = Math.max(r, prev[k] * (o.flare < 0.02 ? 0.985 : 0.998));
        if (o.balloon) r = lerp(r, r * 0.8, smooth(0.86, 1, t)) + 0.05 * Math.sin(Math.PI * t);
        cur[k] = rad[j * W2 + k] = r;
      }
      prev = cur;
    }
    for (let it = 0; it < 6; it++) for (let k = 0; k < W2; k++) { let a = rad[k]; for (let j = 1; j < rows; j++) { const q = rad[j * W2 + k], v = (a + 2 * q + rad[(j + 1) * W2 + k]) / 4; a = q; rad[j * W2 + k] = Math.max(q - 0.002, v); } }
    for (let j = 0; j <= rows; j++) {
      const t = j / rows, y = lerp(y0, y1, t);
      for (let s = 0; s < 2; s++) for (let c = 0; c <= half; c++) {
        const k = s * (half + 1) + c, sd = s ? -1 : 1, y0g = open0[j], a = lerp(y0g, Math.PI, c / half), th = sd * a, drop = y0 - y, r = rad[j * W2 + k] ;
        let fo = 0; const grow = smooth(0, 0.22, drop) * (0.35 + 0.65 * t);
        if (o.pleats) { const p = ((a / Math.PI) * o.pleats) % 1; fo = ((p < 0.72 ? p / 0.72 : (1 - p) / 0.28) - 0.45) * (0.006 + 0.02 * o.full + 0.008 * t) * smooth(0.012, 0.07, drop); } else fo = o.full * grow * 0.034 * (Math.sin(th * 9 + ph[0]) * 0.5 + Math.sin(th * 14 + ph[1]) * 0.35 + Math.sin(th * 5 + ph[2]) * 0.3);
        const zc = lerp(f.zc(Math.max(y, hips)), z0, 0.5), x = Math.sin(th) * r, z = zc + Math.cos(th) * r, i = j * (cols + 2) + k;
        tube.base.set([x, y, z], i * 3); tube.out.set([Math.sin(th), 0, Math.cos(th)], i * 3); tube.fold[i] = fo;
        const sn = Math.sin(th), w0 = o.close ? o.close * smooth(f.hip + 0.05, f.crotch - 0.02, y) * smooth(0, 0.5, Math.abs(sn)) : smooth(f.hip + 0.03, f.knee - 0.05, y) * 0.4 * smooth(0, 0.7, Math.abs(sn)), w = [BI.hips, 1 - w0, BI[sd > 0 ? 'thighL' : 'thighR'], w0];
        const ks = lerp(1, r / Math.max(o.arc.r, 0.05), 0.75 * t), u = o.arc(a) * ks;
        const id = sew.add([x + Math.sin(th) * fo, y, z + Math.cos(th) * fo], [sd * u, y, sd * (u - o.arc(Math.PI) * ks), a], [y - y1, FAR, o.waistband ? y0 - y : FAR, o.gap ? Math.max(0, (a - y0g) * 0.17) : FAR], -1, w);
        sew.V[id].sv = [s ? 1 - c / half / 2 : c / half / 2, t];
        if (j === 0 && c === 0 && s === 0) tube.first = id;
        if (j && c) { const q = [i - 1, i, i - (cols + 2), i - (cols + 2) - 1]; if (sd > 0) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); else idx.push(q[1], q[0], q[3], q[1], q[3], q[2]); }
      }
    }
    for (const i of idx) sew.T.push(i + tube.first);
    out.tube = tube;
    return tube;
  }

  function sewSkirt(yTop) {
    const y1 = levelY(f, spec.len ?? 1.6), ease = 0.004 + lay + thick, tor = f.torso, hull = tor.hull();
    const target = (y, th) => tor.at(y, th, hull) + ease + 0.004 * fit;
    const arc = f.arc(f.hip, ease); out.arc = arc;
    hangTube(yTop, y1, target, { flare: spec.flare ?? 0.2, full: spec.full ?? 0.3, pleats: spec.pleats, arc, waistband: true, balloon: spec.balloon, gap: null, close: (spec.flare ?? 0.2) < 0.3 ? 0.5 : 0 });
    out.yCut = yTop; out.hemY = y1;
    out.covers = (spec.flare ?? 0.2) < 0.3 ? (x, y, z, A, arm, still) => !arm && y < yTop - 0.03 && y > (still ? y1 + 0.014 : lerp(yTop, y1, 0.45)) : () => false;
    out.coversTop = yTop;
  }

  // -------- trousers, shorts, leggings
  function sewLegs() {
    const { P, N } = f, V = sew.V, hemY = levelY(f, spec.len ?? 3), yWst = spec.topY ?? f.waist + 0.012 - (spec.rise ?? 0) * 0.055, yW = spec.bib ? 9 : yWst;
    const shape = spec.legShape || 'straight', L = { skinny: 0, legging: 0, straight: 0.5, wide: 0.95, flare: 0.12, baggy: 1, jogger: 0.75, shorts: 0.7, shaft: 0 }[shape] ?? 0.5;
    const ls = clamp(L + (fit - 0.4) * 0.5 * (L > 0 ? 1 : 0)), ease = 0.0028 + lay + thick * 0.8 + 0.008 * ls;
    const tor = f.torso, th0 = tor.hull(), leg = f.leg, lh = leg.hull(), lg = leg.hang(f.crotch - 0.03);
    const amp = 0.0055 * ls + 0.0012, cr = f.crotch;
    shellVerts();
    for (const v of V) {
      const i = v.i, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], sd = f.side[i];
      if (f.arm[i]) { v.f = [FAR, FAR, -1, FAR]; continue; }
      const c = f.lx(y) * smooth(cr + 0.13, cr - 0.03, y), zt = f.zc(y), zl = f.lz(y);
      let dx, dy = 0, dz;
      // hips
      const r = Math.hypot(x, z - zt), th = Math.atan2(x, z - zt), qh = Math.max(tor.at(Math.max(y, cr + 0.04), th, th0) + ease + 0.004 * ls, r + ease * 0.8);
      const hx = (x / (r || 1)) * (qh - r), hz = ((z - zt) / (r || 1)) * (qh - r);
      // leg
      const ax = Math.abs(x) - f.lx(y), az = z - zl, a = Math.atan2(ax, az), rr = Math.hypot(ax, az) || 1e-4, t = clamp((cr - y) / (cr - Math.min(hemY, f.knee)));
      let q = lerp(leg.at(y, a, lh), leg.at(y, a, lg) * (shape === 'baggy' || shape === 'wide' ? 1 : lerp(1, 0.86, t)), ls) + ease;
      if (shape === 'flare') q += 0.062 * smooth(f.knee + 0.06, f.ankle, y);
      if (shape === 'wide') q += 0.022 * t;
      if (shape === 'baggy') q += 0.02 * smooth(cr, f.knee, y);
      if (shape === 'jogger') { const e = y - hemY; q = lerp(q, Math.min(q, leg.at(y, a, lh) + 0.008), smooth(0.075, 0.035, e)) + Math.sin(clamp((0.15 - e) / 0.11) * Math.PI) * 0.012; }
      const stack = ls * smooth(hemY + 0.16, hemY + 0.02, y) * (hemY < f.ankle + 0.08 && shape !== 'flare' ? 1 : 0.2);
      q += amp * (Math.sin(a * 4 + ph[0] + y * 9) * 0.6 + Math.sin(a * 7 + ph[1] - y * 14) * 0.4) * smooth(cr, cr - 0.2, y) + stack * 0.006 * Math.sin(y * 120 + a * 1.5) + 0.0028 * (0.4 + ls) * Math.sin(y * 95 + a * 2 + ph[2]) * Math.exp(-(((y - f.knee) / 0.06) ** 2));
      q = Math.max(q, rr + ease * 0.7);
      let lx = (ax / rr) * (q - rr) * sd, lz = (az / rr) * (q - rr);
      const b = smooth(cr + 0.05, cr - 0.075, y), n = smooth(0.085, 0.0, Math.abs(y - cr + 0.01));
      dx = lerp(hx, lx, b); dz = lerp(hz, lz, b);
      dx = lerp(dx, N[i * 3] * ease, n * 0.65); dy = N[i * 3 + 1] * ease * n; dz = lerp(dz, N[i * 3 + 2] * ease + dz * 0.5, n * 0.65);
      if (spec.bib) { const q = smooth(f.armpit - 0.07, f.armpit + 0.03, y), e = ease + 0.004; dx = lerp(dx, N[i * 3] * e, q); dy = lerp(dy, N[i * 3 + 1] * e, q); dz = lerp(dz, N[i * 3 + 2] * e, q); }
      let px = x + dx;
      if (y < cr && px * sd < 0.004) px = 0.004 * sd;
      v.p = [px, y + dy, z + dz]; v.f = [y - hemY, FAR, yW - y, FAR]; v.c = c;
    }
    if (spec.bib) { const yb = f.bust + 0.035, bk = f.waist + 0.1; for (const v of V) { if (v.f[2] < 0) continue; const [x, y, z] = v.p, ax = Math.abs(x), front = z > f.zc(y); if (y < yWst) { v.f[2] = FAR; continue; } const strap = 0.017 - Math.abs(ax - (front ? 0.083 : lerp(0.035, 0.083, smooth(bk, f.S.y, y)))), side = lerp(0.15, front ? 0.1 : 0.03, smooth(yWst, front ? yWst + 0.1 : bk + 0.05, y)) - ax; v.f[2] = Math.max(Math.min(side, (front ? yb : bk + 0.06) - y), y > yWst + 0.05 ? strap : -1); } }
    sew.clip((v) => v.f[0]); sew.clip((v) => v.f[2]);
    const Rt = 0.15 * f.k, Rl = 0.075 * f.k * (1 + ls * 0.3);
    sew.unshare((v, tri) => {
      const sd = tri[0].p[0] + tri[1].p[0] + tri[2].p[0] >= 0 ? 1 : -1;
      const ang = (q) => { const y = q.p[1], k = smooth(cr + 0.13, cr - 0.03, y), c = f.lx(y) * k, zc = lerp(f.zc(y), f.lz(y), k); let a = Math.atan2(sd * q.p[0] - c, q.p[2] - zc); if (a < -Math.PI / 2 - 0.0001) a += Math.PI * 2; return [a, c, lerp(Rt, Rl, k)]; };
      const as = tri.map((q) => ang(q)[0]), me = ang(v), big = Math.max(...as) - Math.min(...as) > Math.PI, up = big && me[0] < Math.PI / 2;
      return [(sd > 0 ? 0 : 1) + (up ? 2 : 0), (q) => { const [a0, c, r] = ang(q), a = a0 + (up ? 2 * Math.PI : 0); return [sd * (c + r * a), q.p[1], -sd * (c + r * (Math.PI - a)), a]; }];
    });
    out.yCut = yWst; out.hemY = hemY;
    out.covers = (x, y, z, A, arm) => !arm && y < yWst - 0.03 && y > hemY + 0.03;
  }

  // -------- pockets, plackets, buttons, zips, collars, hoods
  function details() {
    const V = sew.V, Tn = spec.trim || [0.75, 0.7, 0.6], metal = 0.66, thk = 0.0022 + thick * 0.4;
    let fr, bk; const F = () => (fr ||= new Surface(sew, false)), B = () => (bk ||= new Surface(sew, true));
    const gather = (x, y, S) => { const s = S.at(x, y); if (!s || s.id < 0) return null; return s; };
    /** a sewn-on piece following the cloth: outline given by rows of [x0, x1, y] */
    const patch = (rows, o = {}) => {
      const S = o.back ? B() : F(), nx = o.nx || 6, sg = S.sg, ids = [], u0 = o.u0 || 0;
      const ymin = Math.min(...rows.map((r) => r[2])), ymax = Math.max(...rows.map((r) => r[2]));
      for (const [j, [x0, x1, y]] of rows.entries()) for (let i = 0; i <= nx; i++) {
        const x = lerp(x0, x1, i / nx), s = gather(x, y, S); if (!s) return;
        const edge = Math.min((i / nx) * Math.abs(x1 - x0), (1 - i / nx) * Math.abs(x1 - x0), y - ymin, ymax - y), bulge = o.puff ? o.puff * Math.sin((Math.PI * i) / nx) * Math.sin((Math.PI * j) / (rows.length - 1)) : 0;
        const v = V[s.id], a = Math.min(Math.abs(x) / 0.15, 1.4);
        ids.push(sew.add([x, y, s.z + sg * (thk + (o.lift || 0) + bulge)], [x + u0, y, x + u0, o.back ? 3 : a * 0.5], o.f ? o.f(x, y, edge) : [o.noStitch ? 0.4 : edge, FAR, FAR, FAR], o.f ? 0 : 3, v.w, o.trim));
      }
      for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < nx; i++) {
        const a = ids[j * (nx + 1) + i], b = a + 1, c = a + nx + 1, d = c + 1, up = rows[j + 1][2] > rows[j][2];
        if (up === sg > 0) sew.T.push(a, b, d, a, d, c); else sew.T.push(b, a, c, b, c, d);
      }
    };
    const rect = (x, y, w, h, o = {}) => { const n = o.ny || 6; patch(Array.from({ length: n + 1 }, (_, j) => { const t = j / n, k = o.round ? Math.max(0, 1 - t * 3.4) ** 2 * w * 0.12 : 0, pt = o.point ? Math.max(0, 1 - t * 4) * w * 0.5 : 0; return [x + k + pt, x + w - k - pt, y + t * h]; }), o); };
    const button = (x, y, o = {}) => {
      const S = o.back ? B() : F(), s = gather(x, y, S); if (!s) return;
      const w = V[s.id].w, r = o.r || 0.0065, n = 10, sg = S.sg, c = o.c || Tn, k = o.k ?? 0.33, z = s.z + sg * (thk + 0.002 + (o.lift || 0));
      const mk = (rr, dz) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return sew.add([x + Math.cos(a) * rr, y + Math.sin(a) * rr, z + sg * dz], [0, 0, 0, 0], [FAR, FAR, FAR, FAR], 0, w, [...c, k]); });
      const a = mk(r, -0.002), b = mk(r * 0.94, 0.0014), d = mk(r * 0.62, 0.0011), m = sew.add([x, y, z + sg * 0.0006], [0, 0, 0, 0], [FAR, FAR, FAR, FAR], 0, w, [...c.map((q) => q * 0.8), k]);
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, q = (p) => (sg > 0 ? sew.T.push(p[0], p[1], p[2]) : sew.T.push(p[1], p[0], p[2])); q([a[i], a[j], b[j]]); q([a[i], b[j], b[i]]); q([b[i], b[j], d[j]]); q([b[i], d[j], d[i]]); q([d[i], d[j], m]); }
    };
    if (isTop) {
      const openG = spec.open ? spec.openAmt || 0 : 0, hy = out.tube ? out.yCut : out.hemY;
      // neck ring from the actual cut edge
      const ring = neckRing();
      const neckY0 = ring ? ring[0][1] : f.neck - 0.08;
      if (spec.ph) { /* the photo has them */ } else if (spec.open === 'button' && openG < 0.05) {
        const top = neckY0 - 0.012, n = spec.buttons || Math.max(3, Math.round((top - hy) / 0.085));
        rect(-0.016, hy + 0.004, 0.032, top - hy, { ny: 18, nx: 3, u0: 0 });
        for (let i = 0; i < n; i++) button(0, lerp(top - 0.014, hy + 0.05, i / (n - 1 || 1)), { lift: 0.002 });
      } else if (spec.open === 'button' && openG) {
        const n = spec.buttons || 4;
        for (let i = 0; i < n; i++) { const y = lerp(neckY0 - 0.03, hy + 0.05, i / (n - 1 || 1)), g = openG * (0.03 + 0.055 * smooth(f.neck, f.waist, y)); button(g + 0.016, y); }
      }
      if (spec.open === 'zip' && !spec.ph) {
        const top = neckY0 - 0.004;
        if (openG < 0.05) { rect(-0.013, hy + 0.003, 0.026, top - hy - 0.003, { ny: 20, nx: 4, f: (x) => [FAR, FAR, FAR, Math.abs(x) < 0.0066 ? 0.5 : 0.0135 - Math.abs(x)], trim: null }); rect(-0.0055, hy + 0.003, 0.011, top - hy - 0.003, { ny: 20, nx: 2, lift: 0.0012, noStitch: true, trim: [...Tn, 1] }); rect(-0.004, top - 0.04, 0.008, 0.026, { ny: 2, nx: 2, lift: 0.004, noStitch: true, trim: [...Tn, metal] }); }
      }
      if (spec.pockets === 'chest' || spec.pockets === 'chest2') { const y = f.bust + 0.0; rect(0.045, y - 0.075, 0.082, 0.092, { round: 1 }); if (spec.pockets === 'chest2') { rect(-0.127, y - 0.075, 0.082, 0.092, { round: 1 }); rect(0.043, y - 0.002, 0.086, 0.032, { point: 0.1, lift: 0.002 }); rect(-0.129, y - 0.002, 0.086, 0.032, { lift: 0.002 }); button(0.086, y + 0.01, { lift: 0.004 }); button(-0.086, y + 0.01, { lift: 0.004 }); } }
      if (spec.pockets === 'kanga') { const y0 = Math.max(hy, out.hemY) + 0.062, yy = Array.from({ length: 9 }, (_, j) => y0 + (j / 8) * 0.165), half = (y) => { const t = (y - y0) / 0.165; return lerp(0.135, 0.078, smooth(0.25, 1, t)); }; if (spec.open === 'zip') { patch(yy.map((y) => [0.02, half(y), y]), { puff: 0.006 }); patch(yy.map((y) => [-half(y), -0.02, y]), { puff: 0.006 }); } else patch(yy.map((y) => [-half(y), half(y), y]), { nx: 14, puff: 0.007 }); }
      if (spec.pockets === 'flap' || spec.pockets === 'patch2') { const y = lerp(f.waist, f.crotch, 0.5); for (const s of [0, 1]) { const x = s ? -0.135 : 0.05; if (spec.pockets === 'patch2') rect(x, y - 0.1, 0.085, 0.115, { round: 1, puff: 0.003 }); rect(x - 0.003, y - 0.012, 0.091, 0.038, { round: 1, lift: 0.002 }); } }
      if (ring && !spec.under) collar(ring, openG, button);
      if (spec.belt) sash(openG > 0.05 ? Math.asin(clamp(gapAt(f.waist) / 0.15, 0, 0.9)) : 0);
      if (spec.lapel) lapels(openG, patch, button);
      if (spec.chain) for (const s of [-1, 1]) chain([s * 0.05, f.bust + 0.02], [s * 0.125, f.bust - 0.03], 0.035);
    }
    if (isLeg) {
      const y = out.yCut, hy = out.hemY, denim = !spec.ph && spec.pockets !== 'none' && spec.legShape !== 'legging' && spec.legShape !== 'shaft';
      if (denim) {
        // fly, front scoop pockets, back patch pockets, loops
        if (spec.legShape !== 'jogger') {
          patch(Array.from({ length: 6 }, (_, j) => { const t = j / 5; return [0.0, lerp(0.012, 0.034, smooth(0, 0.35, t)), y - 0.042 - (1 - t) * 0.1]; }), { nx: 3 });
          button(0.004, y - 0.02, { r: 0.0085, k: metal, lift: 0.001 });
          for (const x of [-0.085, 0.085]) { rect(x - 0.005, y - 0.045, 0.01, 0.047, { nx: 1, ny: 3, lift: 0.003 }); rect(x - 0.005, y - 0.045, 0.01, 0.047, { nx: 1, ny: 3, lift: 0.003, back: true }); }
        } else for (const s of [-1, 1]) cord([s * 0.012, y - 0.02], 0.13, s);
        for (const s of [-1, 1]) patch(Array.from({ length: 7 }, (_, j) => { const t = j / 6, yy = y - 0.04 - 0.085 * (1 - t), i = 0.075 + 0.045 * (1 - Math.sqrt(clamp(1 - (1 - t) ** 2))); return s > 0 ? [i, 0.137, yy] : [-0.137, -i, yy]; }), { nx: 4, lift: -0.0008 });
        if (spec.legShape !== 'jogger') for (const s of [0, 1]) rect(s ? -0.128 : 0.036, y - 0.195, 0.092, 0.105, { back: true, point: 0.35, ny: 8, lift: 0.0005 });
        if (spec.pockets === 'cargo' && hy < f.knee + 0.1) for (const s of [-1, 1]) { const yy = lerp(f.crotch, f.knee, 0.42), x = s > 0 ? f.lx(yy) - 0.005 : -f.lx(yy) - 0.075; rect(x, yy - 0.075, 0.08, 0.13, { puff: 0.012, lift: 0.001 }); rect(x - 0.002, yy + 0.022, 0.084, 0.04, { lift: 0.013 }); button(x + 0.04, yy + 0.034, { lift: 0.014 }); }
        if (spec.chain) chain([0.06, y - 0.035], [0.13, y - 0.12], 0.14);
      }
    }

    function neckRing() {
      const pts = [];
      for (const [a, b] of sew.border()) for (const i of [a, b]) { const v = V[i]; if (!v.part && v.f[2] < 0.004 && v.p[1] > f.armpit - 0.1) pts.push([Math.atan2(v.p[0], v.p[2] - f.neckZ), v.p[1], v]); }
      if (pts.length < 8) return null;
      pts.sort((p, q) => p[0] - q[0]);
      const n = 48, r = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 - (i > n / 2 ? Math.PI * 2 : 0); let lo = pts[pts.length - 1], hi = pts[0], la = lo[0] - 2 * Math.PI, ha = hi[0];
        for (let k = 0; k < pts.length; k++) { if (pts[k][0] <= a) { lo = pts[k]; la = lo[0]; const nx = pts[(k + 1) % pts.length]; hi = nx; ha = k + 1 < pts.length ? nx[0] : nx[0] + 2 * Math.PI; } else break; }
        const t = clamp((a - la) / (ha - la || 1)), p = lo[2].p.map((x, q) => lerp(x, hi[2].p[q], t));
        r.push([a, p[1], p, lo[2].w]);
      }
      return r; // 0 is the front, positive angles towards the wearer's left
    }

    /** sweeps a profile of [out, up] round the neck; `from` leaves a gap at the front */
    function sweep(ring, prof, from, uvy) {
      const n = 44, rows = prof(0, 0).length, ids = [];
      for (let i = 0; i <= n; i++) {
        const a = lerp(from, Math.PI * 2 - from, i / n), fi = (a / (Math.PI * 2)) * ring.length, i0 = Math.floor(fi) % ring.length, i1 = (i0 + 1) % ring.length, t = fi - Math.floor(fi);
        const p = ring[i0][2].map((x, k) => lerp(x, ring[i1][2][k], t)), ang = a > Math.PI ? a - 2 * Math.PI : a, dx = Math.sin(a), dz = Math.cos(a);
        const pr = prof(ang, Math.abs(ang) / Math.PI);
        for (let j = 0; j < rows; j++) {
          const [o, up, tw = 0] = pr[j];
          ids.push(sew.add([p[0] + dx * o + tw, p[1] + up, p[2] + dz * o], [a * 0.075, uvy + j * 0.018, a * 0.075, 0.4], [FAR, FAR, FAR, FAR], 0.25, [BI.chest, 0.72, BI.neck, 0.28]));
        }
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < rows - 1; j++) { const q = ids[i * rows + j], b = q + rows; sew.T.push(q, b + 1, b, q, q + 1, b + 1); }
      return { ids, rows, n };
    }
    /** stitch line along the outer edge of a swept piece */
    function edgeOf(s, w) { for (let i = 0; i <= s.n; i++) for (let j = 0; j < s.rows; j++) { const v = V[s.ids[i * s.rows + j]], e = V[s.ids[i * s.rows + s.rows - 1]]; v.f = [Math.min(Math.hypot(v.p[0] - e.p[0], v.p[1] - e.p[1], v.p[2] - e.p[2]), Math.min(i, s.n - i) * w), FAR, FAR, FAR]; } }

    function collar(ring, openG, button) {
      const nk = spec.neck, T0 = 0.0035 + thick * 0.8;
      if (nk === 'shirt' || nk === 'polo' || spec.collar === 'shirt') {
        const g = 0.03 + openG * 0.45, big = spec.collarSize ?? 1;
        const s = sweep(ring, (a, k) => { const fr = smooth(0.34, 0.02, k), drop = (0.04 + 0.032 * fr) * big, spread = 0.008 + 0.014 * fr, h = 1 - 0.35 * fr, sx = Math.sign(a) * fr * 0.012; return [[-0.002, -0.006], [-0.004, 0.012 * h], [-0.003, 0.024 * h], [0.002, 0.029 * h], [0.007 + T0, 0.025 * h, sx * 0.3], [0.011 + spread * 0.5, 0.024 * h - drop * 0.5, sx * 0.7], [0.013 + spread, 0.024 * h - drop, sx]]; }, g, f.neck);
        edgeOf(s, 0.02);
      } else if (nk === 'turtle' || nk === 'mock') {
        if (nk === 'turtle') sweep(ring, () => [[-0.002, -0.004], [0.004, 0.004], [0.009 + T0, 0.0], [0.013 + T0, -0.014], [0.012 + T0, -0.034], [0.007 + T0, -0.046], [0.002, -0.048]], 0.0, f.neck);
      } else if (spec.hood) hood(ring, openG);
      else if (nk === 'stand') sweep(ring, () => [[0, -0.004], [-0.003, 0.02], [-0.003, 0.042], [0.001 + T0, 0.044], [0.004 + T0, 0.02], [0.004 + T0, -0.004]], 0.06, f.neck);
    }

    function hood(ring, openG) {
      // resting on the shoulders: a deep fold behind, thinning towards the front
      const g = 0.012 + openG * 0.4, T0 = 0.004 + thick;
      const s = sweep(ring, (a, k) => {
        const b = smooth(0.1, 0.8, k), fr = smooth(0.0, 0.14, k), R1 = 0.006 + 0.012 * fr + 0.05 * b, dr = 0.05 * b * b, h = 0.35 + 0.65 * fr, lip = 0.004 + 0.022 * b;
        return [[-0.003, -0.006], [-0.006 - 0.006 * b, (0.018 + 0.012 * b) * h], [-0.002, (0.03 + 0.02 * b) * h], [0.008 + 0.014 * b, (0.036 + 0.026 * b) * h], [0.012 + R1 * 0.7, (0.028 + 0.016 * b) * h], [0.014 + R1, 0.008 - dr * 0.3], [0.013 + R1 * 1.05, -0.012 * h - dr], [0.010 + R1 * 0.75, -0.02 * h - lip - dr * 1.4], [0.005 + R1 * 0.3, -0.024 * h - lip - dr * 1.3], [T0 * 0.6, -0.016 * h - dr * 0.6]];
      }, g, f.neck);
      edgeOf(s, 0.03); for (const i of s.ids) V[i].f[0] = FAR;
      if (openG < 0.05 && !spec.ph) for (const sd of [-1, 1]) cord([sd * 0.024, ring[0][1] + 0.012], 0.15, sd);
    }

    function cord(at, len, sd) {
      const S = F(), n = 9, seg = 5, r = 0.0026; let prev = null;
      const col = spec.cordColor || [0.93, 0.91, 0.86];
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = at[0] + sd * (0.006 + 0.014 * Math.sin(t * 2.2)), y = at[1] - t * len, s = S.at(x, y); if (!s || s.id < 0) { continue; }
        const rr = i === n ? r * 1.7 : i === n - 1 ? r * 1.7 : r, tr = i >= n - 1 ? [...Tn, metal] : [...col, 0.33], z = s.z + thk + r + 0.002 + (1 - t) * 0.004;
        const cur = Array.from({ length: seg }, (_, k) => { const a = (k / seg) * Math.PI * 2; return sew.add([x + Math.cos(a) * rr, y, z + Math.sin(a) * rr], [0, y, 0, 0], [FAR, FAR, FAR, FAR], 0, V[s.id].w, tr); });
        if (prev) for (let k = 0; k < seg; k++) { const a = prev[k], b = prev[(k + 1) % seg], c = cur[k], d = cur[(k + 1) % seg]; sew.T.push(a, c, d, a, d, b); }
        prev = cur;
      }
    }

    function chain(a, b, sag) {
      const S = F(), n = Math.round((Math.hypot(a[0] - b[0], a[1] - b[1]) + sag) / 0.0085);
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), s = S.at(clamp(x, -0.17, 0.17), Math.max(y, out.hemY + 0.02)); if (!s || s.id < 0) continue;
        const z = s.z + thk + 0.006, w = V[s.id].w, m = 8, R0 = 0.0068, r0 = 0.0016, flat = i % 2, ids = [];
        for (let k = 0; k < m; k++) for (let j = 0; j < 4; j++) { const p = (k / m) * 2 * Math.PI, q = (j / 4) * 2 * Math.PI, rr = R0 + r0 * Math.cos(q), u = Math.cos(p) * rr, v2 = Math.sin(p) * rr * 0.72, e = r0 * Math.sin(q); ids.push(sew.add([x + (flat ? e : v2), y + u, z + (flat ? v2 : e)], [0, 0, 0, 0], [FAR, FAR, FAR, FAR], 0, w, [...Tn, metal])); }
        for (let k = 0; k < m; k++) for (let j = 0; j < 4; j++) { const p = ids[k * 4 + j], q = ids[((k + 1) % m) * 4 + j], r = ids[((k + 1) % m) * 4 + ((j + 1) % 4)], u = ids[k * 4 + ((j + 1) % 4)]; if (flat) sew.T.push(p, q, r, p, r, u); else sew.T.push(q, p, u, q, u, r); }
      }
    }

    function gapAt(y) { return (spec.openAmt || 0) * (0.03 + 0.055 * smooth(f.neck, f.waist, y)); }
    function sash(a0) {
      const y = f.waist, S = F(), Bk = B();
      const n = 40, ids = [];
      for (let i = 0; i <= n; i++) for (let j = 0; j < 4; j++) {
        const a = lerp(a0, Math.PI * 2 - a0, i / n), yy = y + [0.02, 0.017, -0.017, -0.02][j], o = [0.001, 0.006, 0.006, 0.001][j], r = f.torso.at(yy, a, f.torso.hull()) + 0.01 + lay + thick + o + (spec.stiff ? 0.004 : 0);
        ids.push(sew.add([Math.sin(a) * r, yy, f.zc(yy) + Math.cos(a) * r], [a * 0.13, yy, a * 0.13, 0.3], [Math.min(j === 1 || j === 2 ? 0.004 : 0, 1) + 0.001, FAR, FAR, FAR], 0, [BI.spine, 0.6, BI.hips, 0.2, BI.chest, 0.2], spec.beltColor ? [...spec.beltColor, 0.33] : null));
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const q = ids[i * 4 + j], b = q + 4; sew.T.push(q, q + 1, b + 1, q, b + 1, b); }
      void S; void Bk;
    }

    function lapels(openG, patch, button) {
      // folded-back fronts, from the back of the neck to the top button
      const yb = lerp(f.waist, f.bust, spec.lapelDrop ?? 0.35), yt = f.neck - 0.006, g = (y) => openG * (0.03 + 0.055 * smooth(f.neck, f.waist, y)), nkw = (spec.nk?.[0] ?? NECKS.lapel.w) * f.k, nkf = (spec.nk?.[1] ?? NECKS.lapel.f) * f.k;
      const inner = (y) => { let x = 0.05; for (let i = 0; i < 8; i++) x = nkw * (1 - Math.max(0, f.ridge(x) - y) / nkf); return Math.max(g(y), x) - 0.0015; };
      for (const s of [-1, 1]) {
        const rows = [];
        for (let j = 0; j <= 12; j++) { const t = j / 12, y = lerp(yb, yt - 0.035, t), i = inner(y), w = 0.075 * Math.sin(Math.min(t / 0.78, 1) * Math.PI * 0.5) ** 0.9 * (t > 0.78 ? 1 - (t - 0.78) * 1.35 : 1); rows.push(s > 0 ? [i, i + w + 0.002, y] : [-i - w - 0.002, -i, y]); }
        patch(rows, { nx: 5, lift: 0.004, puff: 0.004 });
        const r2 = []; for (let j = 0; j <= 5; j++) { const t = j / 5, y = lerp(yt - 0.062, yt + 0.0, t), i = inner(y), w = lerp(0.058, 0.03, t); r2.push(s > 0 ? [i, i + w, y] : [-i - w, -i, y]); }
        patch(r2, { nx: 4, lift: 0.0075, puff: 0.003 });
      }
      const n = spec.ph ? 0 : spec.buttons || 2; for (let i = 0; i < n; i++) { const y = yb - 0.02 - i * 0.095; button(openG ? g(y) + 0.018 : 0.012, y, { r: 0.0095, lift: 0.001 }); if (spec.double) button(openG ? g(y) + 0.10 : -0.075, y, { r: 0.0095, lift: 0.001 }); }
      const ring = neckRing(); if (ring) sweep(ring, (a, k) => { const b = smooth(0.3, 0.6, k); return [[-0.003, -0.004], [-0.004, 0.022 * b + 0.004], [0.004, 0.03 * b + 0.006], [0.013, 0.02 * b + 0.002], [0.02, -0.02 * b - 0.004]]; }, 0.95, f.neck);
    }
  }
}
