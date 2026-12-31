// Fast mesh writer: everything solid in the world is built from these primitives
// into one vertex format, so a whole city block draws in a single call.
import * as THREE from 'three';
import { L } from './textures.js';

const FRONT = 1, BACK = 2, LEFT = 4, RIGHT = 8, TOP = 16, BOTTOM = 32;
export const F = { FRONT, BACK, LEFT, RIGHT, TOP, BOTTOM, ALL: 63, NOBACK: 61, NOBOT: 31, SHELL: 29 };
export const ANIM = { NONE: 0, CLOTH: 1, LEAF: 2, CHEER: 3, GLOW: 4, NEON: 5, GLOSS: 6, FLASH: 7, FALL: 8 };

export class Geo {
  constructor(cap = 60000, fine = false) {
    this.cap = cap; this.fine = fine; this.nk = fine ? 32767 : 127;
    this.pos = new Float32Array(cap * 3); this.nor = new (fine ? Int16Array : Int8Array)(cap * 4); this.uv = new Float32Array(cap * 2);
    this.col = new Uint8Array(cap * 4); this.mis = new Uint8Array(cap * 4);
    this.idx = new Uint32Array(cap * 2);
    this.stack = [];
    this.reset();
  }
  reset() {
    this.n = 0; this.i = 0; this.stack.length = 0;
    this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
    this.r = this.g = this.b = 255; this.a = 255;
    this.layer = L.FLAT; this.anim = 0; this.wt = 0; this.ph = 0; this.lod = 1;
    return this;
  }
  grow() {
    this.cap = Math.floor(this.cap * 1.6);
    for (const k of ['pos', 'nor', 'uv', 'col', 'mis', 'idx']) {
      const o = this[k], n = new o.constructor(Math.floor(o.length * 1.6)); n.set(o); this[k] = n;
    }
  }
  // Curves on far-away things get by with fewer sides (lod < 1).
  few(n, floor = 6) { return this.lod < 1 && n > floor ? Math.max(floor, Math.round(n * this.lod)) : n; }
  // ---- state ----
  push() { this.stack.push(this.m.slice()); return this; }
  pop() { this.m = this.stack.pop(); return this; }
  basis(ox, oy, oz, xx, xy, xz, yx, yy, yz, zx, zy, zz) { this.m = [xx, xy, xz, yx, yy, yz, zx, zy, zz, ox, oy, oz]; return this; }
  move(x, y, z) {
    const m = this.m;
    m[9] += m[0] * x + m[3] * y + m[6] * z; m[10] += m[1] * x + m[4] * y + m[7] * z; m[11] += m[2] * x + m[5] * y + m[8] * z;
    return this;
  }
  rot(axis, a) {
    const c = Math.cos(a), s = Math.sin(a), m = this.m, i = axis === 0 ? 3 : axis === 1 ? 6 : 0, j = axis === 0 ? 6 : axis === 1 ? 0 : 3;
    for (let k = 0; k < 3; k++) { const p = m[i + k], q = m[j + k]; m[i + k] = p * c + q * s; m[j + k] = q * c - p * s; }
    return this;
  }
  scale(x, y = x, z = x) { const m = this.m; for (let k = 0; k < 3; k++) { m[k] *= x; m[3 + k] *= y; m[6 + k] *= z; } return this; }
  tint(c, ao = 1) { this.r = c[0] * 255; this.g = c[1] * 255; this.b = c[2] * 255; this.a = ao * 255; return this; }
  ao(v) { this.a = v * 255; return this; }
  mat(layer, anim = 0, wt = 0, ph = 0) { this.layer = layer; this.anim = anim; this.wt = wt * 255; this.ph = ph * 255; return this; }
  // ---- primitives ----
  vert(x, y, z, nx, ny, nz, u, v) {
    if (this.n + 1 >= this.cap || this.i + 12 >= this.idx.length) this.grow();
    const m = this.m, n = this.n, p = n * 3, q = n * 4;
    this.pos[p] = m[0] * x + m[3] * y + m[6] * z + m[9]; this.pos[p + 1] = m[1] * x + m[4] * y + m[7] * z + m[10]; this.pos[p + 2] = m[2] * x + m[5] * y + m[8] * z + m[11];
    let a = m[0] * nx + m[3] * ny + m[6] * nz, b = m[1] * nx + m[4] * ny + m[7] * nz, c = m[2] * nx + m[5] * ny + m[8] * nz;
    const l = this.nk / (Math.sqrt(a * a + b * b + c * c) || 1);
    this.nor[q] = a * l; this.nor[q + 1] = b * l; this.nor[q + 2] = c * l;
    this.uv[n * 2] = u; this.uv[n * 2 + 1] = v;
    this.col[q] = this.r; this.col[q + 1] = this.g; this.col[q + 2] = this.b; this.col[q + 3] = this.a;
    this.mis[q] = this.layer; this.mis[q + 1] = this.anim; this.mis[q + 2] = this.wt; this.mis[q + 3] = this.ph;
    return this.n++;
  }
  face4(a, b, c, d) { const x = this.idx; let i = this.i; x[i++] = a; x[i++] = b; x[i++] = c; x[i++] = a; x[i++] = c; x[i++] = d; this.i = i; }
  face3(a, b, c) { const x = this.idx; x[this.i++] = a; x[this.i++] = b; x[this.i++] = c; }
  // Counter-clockwise corners; uv rectangle maps a->(u0,v0), c->(u1,v1).
  quad(a, b, c, d, u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
    // cross of the diagonals stays valid when two corners coincide
    const ex = c[0] - a[0], ey = c[1] - a[1], ez = c[2] - a[2], fx = d[0] - b[0], fy = d[1] - b[1], fz = d[2] - b[2];
    const nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx;
    const i = this.vert(a[0], a[1], a[2], nx, ny, nz, u0, v0);
    this.vert(b[0], b[1], b[2], nx, ny, nz, u1, v0); this.vert(c[0], c[1], c[2], nx, ny, nz, u1, v1); this.vert(d[0], d[1], d[2], nx, ny, nz, u0, v1);
    this.face4(i, i + 1, i + 2, i + 3);
    return this;
  }
  // Upright rectangle in the local xy plane facing +z, with separate shading at foot and head.
  wall(x0, y0, x1, y1, z, s, aoB = 1, aoT = 1, us = 0) {
    const i = this.n, u0 = x0 * s + us, u1 = x1 * s + us, v0 = y0 * s, v1 = y1 * s;
    this.a = aoB * 255; this.vert(x0, y0, z, 0, 0, 1, u0, v0); this.vert(x1, y0, z, 0, 0, 1, u1, v0);
    this.a = aoT * 255; this.vert(x1, y1, z, 0, 0, 1, u1, v1); this.vert(x0, y1, z, 0, 0, 1, u0, v1);
    this.face4(i, i + 1, i + 2, i + 3);
    return this;
  }
  box(x0, y0, z0, x1, y1, z1, s = 0.5, f = F.ALL) {
    const A = [x0, y0, z1], B = [x1, y0, z1], C = [x1, y1, z1], D = [x0, y1, z1], E = [x0, y0, z0], G = [x1, y0, z0], H = [x1, y1, z0], I = [x0, y1, z0];
    if (f & 1) this.quad(A, B, C, D, x0 * s, y0 * s, x1 * s, y1 * s);
    if (f & 2) this.quad(G, E, I, H, x0 * s, y0 * s, x1 * s, y1 * s);
    if (f & 4) this.quad(E, A, D, I, z0 * s, y0 * s, z1 * s, y1 * s);
    if (f & 8) this.quad(B, G, H, C, z0 * s, y0 * s, z1 * s, y1 * s);
    if (f & 16) this.quad(D, C, H, I, x0 * s, z0 * s, x1 * s, z1 * s);
    if (f & 32) this.quad(E, G, B, A, x0 * s, z0 * s, x1 * s, z1 * s);
    return this;
  }
  // Lathe around local y. prof: [[r,y],...] bottom to top, smooth normals.
  lathe(prof, seg = 8, us = 1, vs = 1, arc = Math.PI * 2, a0 = 0) {
    seg = this.few(seg);
    const w = seg + 1, base = this.n;
    for (let j = 0; j < prof.length; j++) {
      const p = prof[Math.max(0, j - 1)], q = prof[Math.min(prof.length - 1, j + 1)];
      const dr = q[0] - p[0], dy = q[1] - p[1];
      for (let i = 0; i <= seg; i++) {
        const t = a0 + arc * i / seg, c = Math.cos(t), s = Math.sin(t);
        this.vert(prof[j][0] * c, prof[j][1], prof[j][0] * s, dy * c, -dr, dy * s, i / seg * us, prof[j][1] * vs);
      }
    }
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < seg; i++) {
      const a = base + j * w + i; this.face4(a, a + w, a + w + 1, a + 1);
    }
    return this;
  }
  cyl(x, z, y0, y1, r0, r1 = r0, seg = 8, cap = true, vs = 0.5) {
    this.push().move(x, 0, z);
    this.lathe([[r0, y0], [r1, y1]], seg, 1, vs);
    if (cap) { const c = this.vert(0, y1, 0, 0, 1, 0, .5, .5); for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2; this.vert(r1 * Math.cos(t), y1, r1 * Math.sin(t), 0, 1, 0, .5 + .5 * Math.cos(t), .5 + .5 * Math.sin(t)); } for (let i = 1; i <= seg; i++) this.face3(c, c + i + 1, c + i); }
    return this.pop();
  }
  ball(x, y, z, rx, ry = rx, rz = rx, seg = 8, rings = 5) {
    seg = this.few(seg); rings = this.few(rings, 4);
    this.push().move(x, y, z).scale(1, 1, 1);
    const base = this.n, w = seg + 1;
    for (let j = 0; j <= rings; j++) { const p = -Math.PI / 2 + Math.PI * j / rings, cp = Math.cos(p), sp = Math.sin(p);
      for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2, nx = cp * Math.cos(t), nz = cp * Math.sin(t); this.vert(nx * rx, sp * ry, nz * rz, nx / rx, sp / ry, nz / rz, i / seg * 2, j / rings); } }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = base + j * w + i; this.face4(a, a + w, a + w + 1, a + 1); }
    return this.pop();
  }
  // Round bar between two local points.
  rod(a, b, r = 0.03, seg = 5) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, x = dx / l, y = dy / l, z = dz / l;
    let px = -z, py = 0, pz = x; const k = Math.hypot(px, pz); if (k < 0.01) { px = 1; pz = 0; } else { px /= k; pz /= k; }
    const qx = y * pz - z * py, qy = z * px - x * pz, qz = x * py - y * px, base = this.n;
    for (let e = 0; e < 2; e++) { const o = e ? b : a; for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), nx = px * c + qx * s, ny = py * c + qy * s, nz = pz * c + qz * s; this.vert(o[0] + nx * r, o[1] + ny * r, o[2] + nz * r, nx, ny, nz, i / seg, e * l); } }
    const w = seg + 1; for (let i = 0; i < seg; i++) this.face4(base + i, base + i + 1, base + w + i + 1, base + w + i);
    return this;
  }
  // Slack line with a small catenary; returns the sampled points.
  cable(a, b, sag, seg = 8, r = 0.018) {
    const pts = []; for (let i = 0; i <= seg; i++) { const t = i / seg; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]); }
    for (let i = 0; i < seg; i++) this.rod(pts[i], pts[i + 1], r, 3);
    return pts;
  }
  // Lifts everything drawn since vertex n0 / index i0 out into its own geometry.
  cut(n0, i0) {
    const g = new THREE.BufferGeometry(), n = this.n, idx = new Uint32Array(this.i - i0); for (let k = 0; k < idx.length; k++) idx[k] = this.idx[i0 + k] - n0;
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(n0 * 3, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor.slice(n0 * 4, n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(this.uv.slice(n0 * 2, n * 2), 2)); g.setAttribute('color', new THREE.BufferAttribute(this.col.slice(n0 * 4, n * 4), 4, true)); g.setAttribute('misc', new THREE.BufferAttribute(this.mis.slice(n0 * 4, n * 4), 4, false));
    g.setIndex(new THREE.BufferAttribute(idx, 1)); this.n = n0; this.i = i0; return g;
  }
  build() {
    const g = new THREE.BufferGeometry(), n = this.n;
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor.slice(0, n * 4), 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv.slice(0, n * 2), 2));
    g.setAttribute('color', new THREE.BufferAttribute(this.col.slice(0, n * 4), 4, true));
    g.setAttribute('misc', new THREE.BufferAttribute(this.mis.slice(0, n * 4), 4, false));
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(this.idx.subarray(0, this.i)) : this.idx.slice(0, this.i), 1));
    return g;
  }
}
