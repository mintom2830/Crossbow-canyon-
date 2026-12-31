// Mesh modelling toolkit. Everything solid in the game is built with this, in one
// vertex format, so the whole world shares a single material and very few draw calls.
//   position, normal, uv, tint (rgb + grime), mat (layer, roughness, metal, glow/sway), skin
import { THREE, TILE, L } from './core.js';

const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3();

export class Geo {
  constructor(cap = 4096, skinned = false) {
    this.nv = 0; this.ni = 0; this.cap = cap; this.icap = cap * 2; this.skinned = skinned;
    this.P = new Float32Array(cap * 3); this.N = new Int8Array(cap * 4); this.U = new Float32Array(cap * 2);
    this.C = new Uint8Array(cap * 4); this.M = new Uint8Array(cap * 4); this.I = new Uint32Array(this.icap);
    this.S = skinned ? new Float32Array(cap * 3) : null; this.F = new Uint8Array(this.icap / 3 + 1); this.lod = 0; // F: how soon a triangle may be left out with distance
    this.layer = L.PLAIN; this.tint = [1, 1, 1]; this.grime = 0; this.rough = 0.5; this.metal = 0; this.glow = 0;
    this.uvo = [0, 0]; this.uvs = 1; this.bone = [0, 0, 1];
    this.m = new THREE.Matrix4(); this.stack = [];
    this.weightFn = null;
  }
  // ---- state helpers
  set(layer, tint, o = {}) { this.layer = layer; if (tint) this.tint = tint; this.grime = o.grime ?? 0; this.rough = o.rough ?? 0.5; this.metal = o.metal ?? 0; this.glow = o.glow ?? 0; this.uvs = o.uvs ?? 1; return this; }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    this.stack.push(this.m.clone());
    const t = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
    this.m.multiply(t); return this;
  }
  pop() { this.m = this.stack.pop(); return this; }
  _grow(nv, ni) {
    if (this.nv + nv > this.cap) {
      this.cap = Math.max(this.cap * 2, this.nv + nv);
      const g = (a, k) => { const b = new a.constructor(this.cap * k); b.set(a); return b; };
      this.P = g(this.P, 3); this.N = g(this.N, 4); this.U = g(this.U, 2); this.C = g(this.C, 4); this.M = g(this.M, 4); if (this.S) this.S = g(this.S, 3);
    }
    if (this.ni + ni > this.icap) { this.icap = Math.max(this.icap * 2, this.ni + ni); const b = new Uint32Array(this.icap); b.set(this.I); this.I = b; const f = new Uint8Array(this.icap / 3 + 1); f.set(this.F); this.F = f; }
  }
  vert(x, y, z, nx, ny, nz, u, v) {
    const i = this.nv++, e = this.m.elements;
    _v.set(x, y, z);
    this.P[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12];
    this.P[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
    this.P[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    _n.set(e[0] * nx + e[4] * ny + e[8] * nz, e[1] * nx + e[5] * ny + e[9] * nz, e[2] * nx + e[6] * ny + e[10] * nz).normalize();
    this.N[i * 4] = _n.x * 127; this.N[i * 4 + 1] = _n.y * 127; this.N[i * 4 + 2] = _n.z * 127;
    this.U[i * 2] = u; this.U[i * 2 + 1] = v;
    const t = this.tint, c = i * 4;
    this.C[c] = Math.min(255, Math.sqrt(t[0]) * 255); this.C[c + 1] = Math.min(255, Math.sqrt(t[1]) * 255); this.C[c + 2] = Math.min(255, Math.sqrt(t[2]) * 255); this.C[c + 3] = this.grime * 255;
    this.M[c] = this.layer; this.M[c + 1] = this.rough * 255; this.M[c + 2] = this.metal * 255; this.M[c + 3] = this.glow;
    if (this.S) { const b = this.weightFn ? this.weightFn(_v.set(x, y, z)) : this.bone; this.S[i * 3] = b[0]; this.S[i * 3 + 1] = b[1]; this.S[i * 3 + 2] = b[2]; }
    return i;
  }
  tri(a, b, c) { this.F[(this.ni / 3) | 0] = this.lod; this.I[this.ni++] = a; this.I[this.ni++] = b; this.I[this.ni++] = c; }
  // detail class of a part from its second-largest side: 0 always drawn, 1 trim, 2 hairline
  static fine(a, b, c) { const m = a + b + c - Math.max(a, b, c) - Math.min(a, b, c); return m < 0.045 ? 2 : m < 0.11 ? 1 : 0; }
  // reorder triangles so that finer classes come last; map() turns an old index range into the new ones
  sort() {
    const n = this.ni / 3, F = this.F, pre = [new Uint32Array(n + 1), new Uint32Array(n + 1), new Uint32Array(n + 1)]; for (let t = 0; t < n; t++) for (let c = 0; c < 3; c++) pre[c][t + 1] = pre[c][t] + (F[t] === c ? 1 : 0);
    const N = pre.map(p => p[n]), base = [0, N[0], N[0] + N[1]], I = new Uint32Array(n * 3); for (let t = 0; t < n; t++) { const c = F[t], q = (base[c] + pre[c][t]) * 3; I[q] = this.I[t * 3]; I[q + 1] = this.I[t * 3 + 1]; I[q + 2] = this.I[t * 3 + 2]; }
    this.I = I; this.icap = I.length; this.lods = [N[0] * 3, (N[0] + N[1]) * 3, n * 3]; return (a, b) => [0, 1, 2].map(c => [(base[c] + pre[c][a / 3]) * 3, (base[c] + pre[c][b / 3]) * 3]).filter(r => r[1] > r[0]);
  }
  // Planar-mapped polygon (convex, counter-clockwise). pts: [[x,y,z],...]
  poly(pts, uvs) {
    this._grow(pts.length, (pts.length - 2) * 3);
    const [a, b, c] = pts;
    let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const base = this.nv;
    pts.forEach((p, i) => { const q = uvs ? uvs[i] : this.puv(p, nx, ny, nz); this.vert(p[0], p[1], p[2], nx, ny, nz, q[0], q[1]); });
    for (let i = 2; i < pts.length; i++) this.tri(base, base + i - 1, base + i);
    return this;
  }
  // box-projected uv in tiles
  puv(p, nx, ny, nz) {
    const k = this.uvs / TILE[this.layer], ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz); let u, v;
    if (ay > 0.75 && ay >= ax && ay >= az) { u = p[0]; v = -p[2]; } else if (ax > az) { u = -p[2] * Math.sign(nx); v = ay > 0.05 ? p[1] / Math.sqrt(1 - ny * ny) : p[1]; } else { u = p[0] * Math.sign(nz || 1); v = ay > 0.05 ? p[1] / Math.sqrt(1 - ny * ny) : p[1]; }
    return [u * k + this.uvo[0], v * k + this.uvo[1]];
  }
  quad(a, b, c, d, uvs) { return this.poly([a, b, c, d], uvs); }
  // axis-aligned box; skip = string of faces to omit from 'xXyYzZ' (lower = negative side)
  box(cx, cy, cz, sx, sy, sz, skip = '') {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2, keep = this.lod; this.lod = Math.max(keep, Geo.fine(sx, sy, sz));
    if (!skip.includes('Z')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    if (!skip.includes('z')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    if (!skip.includes('X')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
    if (!skip.includes('x')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    if (!skip.includes('Y')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
    if (!skip.includes('y')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
    this.lod = keep; return this;
  }
  // chamfered box: reads as machined / worn hard-surface parts
  bbox(cx, cy, cz, sx, sy, sz, r = 0.01) {
    r = Math.min(r, sx * 0.49, sy * 0.49, sz * 0.49);
    const X = sx / 2, Y = sy / 2, Z = sz / 2, x = X - r, y = Y - r, z = Z - r;
    const keep = this.lod, cls = Math.max(keep, Geo.fine(sx, sy, sz));
    const q = (...p) => this.poly(p.map(a => [a[0] + cx, a[1] + cy, a[2] + cz]));
    for (const s of [1, -1]) {
      this.lod = cls;
      const f = (a, b, c, d) => (s > 0 ? q(a, b, c, d) : q(d, c, b, a));
      f([-x, -y, s * Z], [x, -y, s * Z], [x, y, s * Z], [-x, y, s * Z]);
      f([s * X, -y, z], [s * X, -y, -z], [s * X, y, -z], [s * X, y, z]);
      f([-x, s * Y, z], [x, s * Y, z], [x, s * Y, -z], [-x, s * Y, -z]);
      this.lod = Math.max(cls, r <= 0.02 ? 1 : 0);
      for (const t of [1, -1]) {
        const g = (a, b, c, d) => (s * t > 0 ? q(a, b, c, d) : q(d, c, b, a));
        g([x * 1, s * Y, t * z], [-x, s * Y, t * z], [-x, s * y, t * Z], [x, s * y, t * Z]);
        g([s * X, t * y, z], [s * X, t * y, -z], [s * x, t * Y, -z], [s * x, t * Y, z]);
        g([t * x, -y, s * Z], [t * X, -y, s * z], [t * X, y, s * z], [t * x, y, s * Z]);
        for (const u of [1, -1]) { const a = [s * X, t * y, u * z], b = [s * x, t * Y, u * z], c = [s * x, t * y, u * Z]; s * t * u > 0 ? q(a, b, c) : q(c, b, a); }
      }
    }
    this.lod = keep; return this;
  }
  // extrude a convex-ish 2D outline (xy, CCW) along z, with a chamfer
  prism(out, z0, z1, r = 0) {
    const keep = this.lod; { const X = out.map(p => p[0]), Y = out.map(p => p[1]); this.lod = Math.max(keep, Geo.fine(Math.max(...X) - Math.min(...X), Math.max(...Y) - Math.min(...Y), z1 - z0)); }
    const n = out.length; let cx = 0, cy = 0; for (const p of out) { cx += p[0] / n; cy += p[1] / n; }
    const ins = out.map(p => { const l = Math.hypot(p[0] - cx, p[1] - cy) || 1; const k = 1 - r / l; return [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]; });
    this.poly(ins.map(p => [p[0], p[1], z1])); this.poly([...ins].reverse().map(p => [p[0], p[1], z0]));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = out[i], b = out[j], c = ins[i], d = ins[j];
      this.quad([a[0], a[1], z0 + r], [b[0], b[1], z0 + r], [b[0], b[1], z1 - r], [a[0], a[1], z1 - r]);
      if (r) { this.quad([a[0], a[1], z1 - r], [b[0], b[1], z1 - r], [d[0], d[1], z1], [c[0], c[1], z1]); this.quad([c[0], c[1], z0], [d[0], d[1], z0], [b[0], b[1], z0 + r], [a[0], a[1], z0 + r]); }
    }
    this.lod = keep; return this;
  }
  // surface of revolution around y; prof = [[r,y],...] bottom to top. sx,sz squash the section.
  lathe(prof, seg = 16, sx = 1, sz = 1, arc = Math.PI * 2, a0 = 0) {
    const n = prof.length, keep = this.lod; this._grow(n * (seg + 1), (n - 1) * seg * 6); { let R = 0; for (const p of prof) R = Math.max(R, p[0]); this.lod = Math.max(keep, Geo.fine(R * 2, R * 2, 9)); }
    const base = this.nv, k = this.uvs / TILE[this.layer]; let len = 0;
    for (let j = 0; j < n; j++) {
      const p = prof[j], a = prof[Math.max(0, j - 1)], b = prof[Math.min(n - 1, j + 1)]; const dr = b[0] - a[0], dy = b[1] - a[1];
      if (j) len += Math.hypot(p[0] - prof[j - 1][0], p[1] - prof[j - 1][1]);
      for (let i = 0; i <= seg; i++) { const t = a0 + arc * i / seg, c = Math.cos(t), s = Math.sin(t); this.vert(c * p[0] * sx, p[1], -s * p[0] * sz, c * dy / sx, -dr, -s * dy / sz, i / seg * Math.max(1, Math.round(arc * 0.5 * (p[0] + 0.05) * k * 2)) + this.uvo[0], len * k + this.uvo[1]); }
    }
    const w = seg + 1;
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const a = base + j * w + i, b = a + 1, c = a + w, d = c + 1; this.tri(a, b, d); this.tri(a, d, c); }
    this.lod = keep; return this;
  }
  cyl(cx, cy, cz, r, h, seg = 12, r2 = r, caps = true) {
    this.push(cx, cy, cz); const c = Math.min(r, r2) * 0.0001;
    if (caps) this.lathe([[c, 0], [r, 0]], seg);
    this.lathe([[r, 0], [r2, h]], seg);
    if (caps) this.lathe([[r2, h], [c, h]], seg);
    return this.pop();
  }
  sphere(cx, cy, cz, r, seg = 14, sy = 1, sz = 1, from = -1, to = 1) {
    const prof = [], n = Math.max(4, seg >> 1); for (let i = 0; i <= n; i++) { const t = (from + (to - from) * i / n) * Math.PI / 2; prof.push([Math.max(1e-4, Math.cos(t) * r), Math.sin(t) * r * sy]); }
    this.push(cx, cy, cz).lathe(prof, seg, 1, sz); return this.pop();
  }
  // swept tube with elliptical, per-point radii. pts: [x,y,z,rx,rz?]; wf(t) optional skin weights
  tube(pts, seg = 8, cap = true, wf = null) {
    const keep = this.lod; { let R = 0; for (const p of pts) R = Math.max(R, p[3]); this.lod = Math.max(keep, Math.min(1, Geo.fine(R * 2, R * 2, 9))); }
    const n = pts.length; this._grow(n * (seg + 1) + 2 * (seg + 2), (n - 1) * seg * 6 + seg * 6);
    const base = this.nv, k = this.uvs / TILE[this.layer]; let len = 0, up = null; const old = this.bone;
    const T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), rings = [];
    for (let j = 0; j < n; j++) {
      const p = pts[j], a = pts[Math.max(0, j - 1)], b = pts[Math.min(n - 1, j + 1)];
      T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (!up) up = Math.abs(T.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
      A.crossVectors(up, T).normalize(); B.crossVectors(T, A).normalize(); up.copy(B);
      if (j) len += Math.hypot(p[0] - pts[j - 1][0], p[1] - pts[j - 1][1], p[2] - pts[j - 1][2]);
      if (wf) this.bone = wf(j / (n - 1), j);
      const rx = p[3], rz = p[4] ?? p[3], slope = j < n - 1 ? (pts[j + 1][3] - p[3]) : (p[3] - pts[j - 1][3]), sl = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 0.5 || 1;
      const ring = []; const around = Math.max(1, Math.round(6.283 * rx * k));
      for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); const ox = A.x * c * rx + B.x * s * rz, oy = A.y * c * rx + B.y * s * rz, oz = A.z * c * rx + B.z * s * rz; const q = -slope / sl; const nx = A.x * c / rx + B.x * s / rz, ny = A.y * c / rx + B.y * s / rz, nz = A.z * c / rx + B.z * s / rz, nl = Math.hypot(nx, ny, nz); this.vert(p[0] + ox, p[1] + oy, p[2] + oz, nx / nl + T.x * q, ny / nl + T.y * q, nz / nl + T.z * q, i / seg * around + this.uvo[0], len * k + this.uvo[1]); ring.push([p[0] + ox, p[1] + oy, p[2] + oz]); }
      rings.push(ring);
    }
    const w = seg + 1;
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const a = base + j * w + i, b = a + 1, c = a + w, d = c + 1; this.tri(a, b, d); this.tri(a, d, c); }
    if (cap) { if (wf) this.bone = wf(0, 0); this.poly(rings[0].slice(0, seg).reverse()); if (wf) this.bone = wf(1, n - 1); this.poly(rings[n - 1].slice(0, seg)); }
    this.bone = old; this.lod = keep; return this;
  }
  // arch-shaped hole outline helper: points of a semicircle from right to left
  static arc(cx, cy, r, n = 8, a0 = 0, a1 = Math.PI) { const o = []; for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; o.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } return o; }
  // wall face (z = z) of width x0..x1, y0..y1 with an arched opening
  archFace(x0, x1, y0, y1, cx, hw, spring, z, n = 8, flip = false) {
    const f = p => (flip ? [...p].reverse() : p);
    const add = p => this.poly(f(p.map(q => [q[0], q[1], z])));
    add([[x0, y0], [cx - hw, y0], [cx - hw, spring], [x0, spring]]); add([[cx + hw, y0], [x1, y0], [x1, spring], [cx + hw, spring]]);
    const a = Geo.arc(cx, spring, hw, n);
    for (let i = 0; i < n; i++) { const p = a[i], q = a[i + 1]; add([[p[0], p[1]], [p[0], y1], [q[0], y1], [q[0], q[1]]]); }
    add([[cx + hw, spring], [x1, spring], [x1, y1], [cx + hw, y1]]); add([[x0, spring], [cx - hw, spring], [cx - hw, y1], [x0, y1]]);
    return this;
  }
  // inside surface (reveal) of an arched opening between z0 (back) and z1 (front)
  archReveal(cx, hw, y0, spring, z0, z1, n = 8) {
    this.quad([cx - hw, y0, z1], [cx - hw, y0, z0], [cx - hw, spring, z0], [cx - hw, spring, z1]);
    this.quad([cx + hw, y0, z0], [cx + hw, y0, z1], [cx + hw, spring, z1], [cx + hw, spring, z0]);
    const a = Geo.arc(cx, spring, hw, n);
    for (let i = 0; i < n; i++) { const p = a[i], q = a[i + 1]; this.quad([p[0], p[1], z0], [p[0], p[1], z1], [q[0], q[1], z1], [q[0], q[1], z0]); }
    return this;
  }
  // append a packed model (models.js) scaled by k; mat(layer) may swap in world materials
  add(d, k = 1, mat = null) {
    this._grow(d.n, d.I.length); const b = this.nv, P = d.P, N = d.N, U = d.U, keep = [this.layer, this.tint, this.rough, this.metal];
    for (let i = 0; i < d.n; i++) { if (mat) [this.layer, this.tint, this.rough, this.metal] = mat(d.L[i]); else this.layer = d.L[i]; if (d.S) this.bone = [d.S[i * 3], d.S[i * 3 + 1], d.S[i * 3 + 2] / 255]; this.vert(P[i * 3] * k, P[i * 3 + 1] * k, P[i * 3 + 2] * k, N[i * 3], N[i * 3 + 1], N[i * 3 + 2], U[i * 2], U[i * 2 + 1]); }
    for (let i = 0; i < d.I.length; i++) this.I[this.ni++] = b + d.I[i]; [this.layer, this.tint, this.rough, this.metal] = keep; return this;
  }
  build(sphere = true) {
    const g = new THREE.BufferGeometry(), nv = this.nv;
    g.setAttribute('position', new THREE.BufferAttribute(this.P.slice(0, nv * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.N.slice(0, nv * 4), 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(this.U.slice(0, nv * 2), 2));
    g.setAttribute('tint', new THREE.BufferAttribute(this.C.slice(0, nv * 4), 4, true));
    g.setAttribute('mat', new THREE.BufferAttribute(this.M.slice(0, nv * 4), 4, false));
    if (this.S) g.setAttribute('skin', new THREE.BufferAttribute(this.S.slice(0, nv * 3), 3));
    g.setIndex(new THREE.BufferAttribute(this.I.slice(0, this.ni), 1));
    if (sphere) g.computeBoundingSphere();
    return g;
  }
}
