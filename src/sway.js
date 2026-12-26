// Plants you can feel. Anything that pushes a blade, a flower or a leaf bends it on a spring; big leaves hold you up and dip under your feet.
// A plant's bend lives in the four spare numbers of its drawing matrix (materials.js, `bend`), and `warp` does the same sums here for collision.
import * as THREE from 'three';
import { G, sfx, emit } from './g.js';
import { SP } from './flora.js';
import { limb, bloom } from './scatter.js';
import { dyn, leaves } from './physics.js';
import { U } from './materials.js';
import { height } from './layout.js';
import { clamp, smooth, hyp, TAU } from './util.js';

const MAX = 44, REACH = 26, O = [0, 0, 0], M = new THREE.Matrix4(), V = new THREE.Vector3();
const BITS = { petal: ['#fff4e6', '#ffe9f2'], fluff: ['#ffffff', '#fdf6e8'], leaf: ['#9ccb3c', '#6f9f2a'], fiber: ['#a6d85a', '#7fb63a'], seed: ['#ffd23a', '#a6d85a'], food: ['#a6d85a', '#7fb63a'], mushroom: ['#f0ddc0', '#e8c9a0'] };
const kindOf = (it) => { const S = SP[it.sp]; return S.bk ?? (S.bk = S.col === 'pump' || S.col === 'cab' ? 0 : S.mat.userData.o.bend || 0); }, firm = (it) => SP[it.sp].col === 'shroom';

// where a point of the plant goes when it bends; u is how high up the plant it grows (1 = the top)
export function warp(it, m, k, p, u, o) {
  const s = it.s, rx = (p[0] - it.x) / s, rz = (p[2] - it.z) / s, y = u > 0 ? u : 0, b = Math.sqrt(rx * rx + rz * rz + y * y), a = m[0] * rx + m[1] * rz; let ox = m[0] * y * b, oz = m[1] * y * b, q = a * b * Math.min(y * 3.3, 1) + 0.667 * (m[0] * m[0] + m[1] * m[1]) * y * y * y / s;
  if (k === 1) { const g = y * s * 0.4545, e = g * Math.exp(1 - g); ox += m[2] * e; oz += m[3] * e; } else if (m[3]) { const l = Math.sqrt(rx * rx + rz * rz); q += m[3] * smooth(0.5, 0.95, (rx * Math.cos(m[2]) + rz * Math.sin(m[2])) / Math.max(l, 0.01)) * Math.min(l * 1.6, 1.3); }
  o[0] = p[0] + ox; o[1] = p[1] - q; o[2] = p[2] + oz; return o;
}

// one plant on the move
class Bend {
  constructor(it, k) {
    this.it = it; this.k = k; this.m = [0, 0, 0, 0]; this.v = [0, 0, 0, 0]; this.t = [0, 0, 0, 0]; this.q = 0; this.solid = null; it.sw = this;
    const s = it.s; this.w = TAU * clamp(5.2 / Math.sqrt(s), 0.55, 2.4); this.lim = s * (firm(it) ? (s > 12 ? 0.035 : 0.12) : k === 1 ? 0.34 : 0.2); this.dead = false; this.load = 0; this.ang = 0;
  }
  step(dt) {
    const m = this.m, v = this.v, t = this.t, w = this.w, z = this.load ? 0.32 : this.k === 1 ? 0.12 : 0.15, n = Math.ceil(dt * w / 0.35), h = dt / n; let e = 0;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < 2; i++) { v[i] += ((t[i] - m[i]) * w * w - 2 * z * w * v[i]) * h; m[i] += v[i] * h; }
      if (this.k === 1) { const W = 15; for (let i = 2; i < 4; i++) { v[i] += ((t[i] - m[i]) * W * W - 0.7 * W * v[i]) * h; m[i] += v[i] * h; } }
      else { const W = w * 1.7; v[3] += ((t[3] - m[3]) * W * W - (this.load ? 0.5 : 0.24) * W * v[3]) * h; m[3] += v[3] * h; }
    }
    const l = Math.hypot(m[0], m[1]); if (l > this.lim) { const k = this.lim / l; m[0] *= k; m[1] *= k; v[0] *= 0.6; v[1] *= 0.6; }
    if (this.k === 2) { if (this.load || Math.abs(t[3]) > 0) this.ang += Math.atan2(Math.sin(t[2] - this.ang), Math.cos(t[2] - this.ang)) * Math.min(1, dt * 9); m[2] = this.ang; e = Math.abs(m[3]) + Math.abs(v[3]) * 0.1; if (this.cap !== undefined && m[3] > this.cap) { m[3] = this.cap; if (v[3] > 0) v[3] *= -0.25; } } else e = Math.abs(m[2]) + Math.abs(m[3]);
    this.q = e + l + (Math.abs(v[0]) + Math.abs(v[1])) / w < 0.035 && !this.load && !t[0] && !t[1] && !t[3] ? this.q + dt : 0;
  }
  draw() { const it = this.it, s = it.set, m = this.m; if (!s) return; const o = it.i * 16, a = s.a; a[o + 3] = m[0]; a[o + 7] = m[1]; a[o + 11] = this.k === 2 && !m[3] ? 0 : m[2]; a[o + 15] = 1 + m[3]; const M4 = [a[o + 3], a[o + 7], a[o + 11], m[3]]; if (s.vb && it.i < s.vn) s.vb.poke(s.vo + it.i, M4); if (s.sb && it.i < s.far) s.sb.poke(s.so + it.i, M4); }
  // stiff stems hand their collision over to a copy that follows the bend
  harden(tile, layer) {
    if (this.solid || firm(this.it) || !this.it.sh || !this.it.sh.length) return; const it = this.it, l = limb(it), S = this.solid = { item: it, tile, layer, bend: this, l, c: l.p.map((p) => p.slice()), h: l.head && { c: l.head.c.slice(), n: l.head.n.slice() }, vel: [0, 0, 0], f: (x, y, z) => stemF(S, x, y, z) }; for (const a of it.sh) a.off = true; this.follow(); dyn.push(S);
  }
  follow() {
    const S = this.solid, l = S.l, it = this.it, m = this.m; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = 0; i < l.p.length; i++) { const c = warp(it, m, 1, l.p[i], l.u[i], S.c[i]); if (c[0] < x0) x0 = c[0]; if (c[0] > x1) x1 = c[0]; if (c[1] < y0) y0 = c[1]; if (c[1] > y1) y1 = c[1]; if (c[2] < z0) z0 = c[2]; if (c[2] > z1) z1 = c[2]; }
    if (S.h) { warp(it, m, 1, l.head.c, l.head.u, S.h.c); const n = l.head.n, k = l.head.u / it.s, a = n[0] + m[0] * k * n[1], b = n[2] + m[1] * k * n[1], e = Math.hypot(a, n[1], b); S.h.n[0] = a / e; S.h.n[1] = n[1] / e; S.h.n[2] = b / e; } const e = (l.head ? l.head.R : 0) + 5; S.min = [x0 - e, y0 - e, z0 - e]; S.max = [x1 + e, y1 + e, z1 + e];
  }
  free() { const S = this.solid; if (S) { const i = dyn.indexOf(S); if (i >= 0) dyn.splice(i, 1); this.solid = null; if (this.it.sh) for (const a of this.it.sh) a.off = false; } this.dead = true; if (this.it.sw === this) this.it.sw = null; }
}
function stemF(S, x, y, z) {
  if (x < S.min[0] || y < S.min[1] || z < S.min[2] || x > S.max[0] || y > S.max[1] || z > S.max[2]) return 9; let d = 9; const c = S.c, r = S.l.r;
  for (let i = 1; i < c.length; i++) { const a = c[i - 1], b = c[i], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; let t = ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz || 1e-6); t = t < 0 ? 0 : t > 1 ? 1 : t; const X = x - a[0] - dx * t, Y = y - a[1] - dy * t, Z = z - a[2] - dz * t, v = Math.sqrt(X * X + Y * Y + Z * Z) - r[i - 1][0] - (r[i - 1][1] - r[i - 1][0]) * t; if (v < d) d = v; }
  if (S.h) { const v = bloom(x - S.h.c[0], y - S.h.c[1], z - S.h.c[2], S.h.n, S.l.head); if (v < d) d = v; } return d;
}

// a leaf you can stand on: a ribbon along its midrib, as wide as the leaf, plus a stalk to climb on the tall ones
const TH = 0.09;
class Pad {
  constructor(it, tile, layer, L, rib) {
    this.item = it; this.tile = tile; this.layer = layer; this.pad = 1; this.rib = rib; this.on = false; this.vel = null; this.f = (x, y, z) => this.sdf(x, y, z); const s = it.s; M.copy(layer.mat(it)); this.u = L.p.map((p) => p[1]); this.p = L.p.map((p) => V.set(...p).applyMatrix4(M).toArray()); this.w = L.w.map((w) => w * s); this.e = L.c.map((c, i) => c / (L.w[i] * L.w[i] * 1.2 * s)); this.cup = Math.max(...L.c.map(Math.abs)) > 0.03; V.set(...L.s).transformDirection(M); this.s = V.toArray();
    this.c = this.p.map((p) => p.slice()); this.n = this.p.map(() => [0, 1, 0]); this.seg = this.p.slice(1).map(() => ({ t: [0, 0, 0], n: [0, 1, 0], l: 1, flat: true })); if (L.stalk) this.root = V.set(...L.stalk).applyMatrix4(M).toArray(); this.moved = true; this.set();
    let r = 0; const m = this.mid = this.p[this.p.length >> 1]; for (let i = 0; i < this.p.length; i++) r = Math.max(r, hyp(hyp(this.p[i][0] - m[0], this.p[i][2] - m[2]), this.p[i][1] - m[1]) + this.w[i]); if (this.root) r = Math.max(r, hyp(hyp(this.root[0] - m[0], this.root[2] - m[2]), this.root[1] - m[1])); this.r = r + 1.5;
  }
  set() { // follow the bend, then work out each stretch's direction and which way is up
    const b = this.item.sw, k = b && b.k; if (!b && !this.moved) return; const s = this.s; for (let i = 0; i < this.p.length; i++) { if (b) warp(this.item, b.m, k, this.p[i], this.u[i], this.c[i]); else { const c = this.c[i], p = this.p[i]; c[0] = p[0]; c[1] = p[1]; c[2] = p[2]; } } this.moved = !!b;
    for (let i = 0; i < this.seg.length; i++) { const a = this.c[i], c = this.c[i + 1], g = this.seg[i], t = g.t, n = g.n; t[0] = c[0] - a[0]; t[1] = c[1] - a[1]; t[2] = c[2] - a[2]; const l = g.l = Math.hypot(...t) || 1e-3; t[0] /= l; t[1] /= l; t[2] /= l; n[0] = t[1] * s[2] - t[2] * s[1]; n[1] = t[2] * s[0] - t[0] * s[2]; n[2] = t[0] * s[1] - t[1] * s[0]; const e = (n[1] < 0 ? -1 : 1) / (Math.hypot(...n) || 1); n[0] *= e; n[1] *= e; n[2] *= e; g.flat = n[1] > 0.46; }
  }
  // height of the leaf's face at the spot nearest to x, z (and how far off the edge that is)
  top(x, y, z, o) { let bd = 1e9; for (let i = 0; i < this.seg.length; i++) { const g = this.seg[i]; if (!g.flat) continue; const a = this.c[i], X = x - a[0], Z = z - a[2], h = g.t[0] * g.t[0] + g.t[2] * g.t[2]; let t = (X * g.t[0] + Z * g.t[2]) / (h || 1); t = clamp(t, 0, g.l); const w = this.w[i] + (this.w[i + 1] - this.w[i]) * t / g.l, sx = this.s[0], sz = this.s[2], u = clamp((X - g.t[0] * t) * sx + (Z - g.t[2] * t) * sz, -w, w), px = a[0] + g.t[0] * t + sx * u, pz = a[2] + g.t[2] * t + sz * u, d = hyp(x - px, z - pz), Y = a[1] + g.t[1] * t + this.s[1] * u + (this.cup ? this.e[i] * u * u : 0), e = d + Math.abs(y - Y) * 0.15; if (e < bd) { bd = e; o.d = d; o.y = Y; o.i = i; } } return bd < 1e8; }
  sdf(x, y, z) {
    let d = 9; for (let i = 0; i < this.seg.length; i++) { const g = this.seg[i], a = this.c[i], X = x - a[0], Y = y - a[1], Z = z - a[2], t = X * g.t[0] + Y * g.t[1] + Z * g.t[2], q = t < 0 ? 0 : t > g.l ? g.l : t;
      if (this.rib) { const u = X - g.t[0] * q, v = Y - g.t[1] * q, w = Z - g.t[2] * q, e = Math.sqrt(u * u + v * v + w * w) - this.rib; if (e < d) d = e; } if (!g.flat || !this.on) continue;
      const w = this.w[i] + (this.w[i + 1] - this.w[i]) * q / g.l, uu = X * this.s[0] + Y * this.s[1] + Z * this.s[2], u = Math.abs(uu) - w; let v = X * g.n[0] + Y * g.n[1] + Z * g.n[2]; if (this.cup) { const c = this.e[i], h = Math.min(Math.abs(uu), w); v = (v - c * h * h) / Math.sqrt(1 + 4 * c * c * h * h); } v = Math.abs(v) - TH; const r = Math.abs(t - q), U0 = u > 0 ? u : 0, V0 = v > 0 ? v : 0, e = U0 || V0 || r ? Math.sqrt(U0 * U0 + V0 * V0 + r * r) : Math.max(u, v); if (e < d) d = e; }
    if (this.root) { const a = this.root, b = this.c[0], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; let t = ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz); t = clamp(t, 0, 1); const e = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - this.rib; if (e < d) d = e; }
    return d;
  }
}
const T = { d: 0, y: 0, i: 0 };

export class Sway {
  constructor() { this.l = []; this.near = []; this.at = [1e9, 0, 0]; this.nt = 0; this.wake = Array.from({ length: 6 }, () => ({ t: 9, a: 0, r: 1, x: 0, z: 0 })); this.wi = 0; this.wp = [1e9, 0]; this.bodies = []; this.hush = 0; this.palm = { on: false, x: 0, y: 0, z: 0, s: 0, side: 0 }; }
  // what grows within reach
  gather(p) {
    const N = this.near, old = new Map(); for (const e of N) old.set(e.it, e); N.length = 0; this.at = [p.x, p.y, p.z]; this.nt = 0.5;
    for (const L of [G.sct.mid, G.sct.big]) { const h = L.size * 0.71; for (const t of L.tiles.values()) { if (hyp(t.x + L.size / 2 - p.x, t.z + L.size / 2 - p.z) > REACH + h + (L === G.sct.big ? 50 : 8)) continue; for (const it of t.items) { if (it.gone) continue; const k = kindOf(it); if (!k) continue; const d = hyp(it.x - p.x, it.z - p.z), s = it.s; if (d > 9 + s * (k === 2 ? 1.1 : p.y - it.y > s * 0.22 ? 1.1 : 0.3) || p.y > it.y + s * 1.6 + 8 || p.y < it.y - 14) continue; N.push(old.get(it) || { it, t, L, k, on: 0 }); } } }
  }
  bend(e) { const it = e.it; if (it.sw) return it.sw; if (this.l.length >= MAX || !it.set || it.gone) return null; const b = new Bend(it, e.k); this.l.push(b); return b; }
  stem(e) { return e.lm || (e.lm = SP[e.it.sp].col && /^(blade|flower|stem)$/.test(SP[e.it.sp].col) ? limb(e.it) : 0); }
  pads(e) {
    if (e.pd !== undefined) return e.pd; const it = e.it, L = SP[it.sp].geo.userData.leaves; e.pd = 0; if (!L) return 0; const tall = it.s >= 14 && it.sp !== 'dry', l = []; for (const q of L) { const w = Math.max(...q.w) * it.s; if (w < 0.8) continue; l.push(new Pad(it, e.t, e.L, tall ? q : { ...q, stalk: null }, tall ? clamp(it.s * 0.011, 0.24, 0.42) : 0)); } return (e.pd = l.length ? l : 0);
  }
  // --- things that push ---------------------------------------------------------------------------
  crowd(pl) {
    const B = this.bodies; B.length = 0; const add = (x, y, z, h, r, vx, vz, m, me) => B.push({ x, y, z, h, r, vx, vz, m, me }), p = pl.p;
    if (pl.van) { const V0 = G.van; add(V0.p.x, V0.p.y - 1, V0.p.z, 5, 3, V0.v.x, V0.v.z, 2.2, 0); } else if (pl.mount?.c) { const q = G.eco.size(pl.mount.c); add(p.x, p.y - q.h * 0.5, p.z, q.h * 2 + 1, Math.min(q.r * 0.8, 4), pl.v.x, pl.v.z, 1.6, 0); } else add(p.x, p.y, p.z, pl.state === 'roll' || pl.state === 'slide' ? 1 : 1.75, 0.44, pl.v.x, pl.v.z, 1, 1);
    let n = 0; for (const c of G.eco.close || []) { if (c.lv !== 0 || c.gone || c.dead || c.rider || c.air || c.cave || !c.moving) continue; const d = hyp(c.x - p.x, c.z - p.z); if (d > REACH || ++n > 6) continue; const q = G.eco.size(c), s = c.spd || 0; add(c.x, c.y, c.z, q.h * 1.6, q.r * 0.6, Math.sin(c.yaw) * s, Math.cos(c.yaw) * s, 0.6, 0); }
    for (const o of G.props.dyn) { if (o.held || o.rest > 0.4) continue; const s = o.v.lengthSq(); if (s < 9 || hyp(o.p.x - p.x, o.p.z - p.z) > REACH) continue; add(o.p.x, o.p.y - o.r, o.p.z, o.r * 2, o.r, o.v.x, o.v.z, 0.7, 0); }
    return B;
  }
  touch(e, b, vol) {
    const it = e.it, s = it.s, l = this.stem(e); let nx, nz, pen, hh;
    if (l) { // a stem: find the part level with the body
      const P = it.sw?.solid ? it.sw.solid.c : l.p, cy = b.y + b.h * 0.5; let bd = 1e9, X = 0, Y = 0, Z = 0, r = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], c = P[i], dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2]; let t = ((b.x - a[0]) * dx + (cy - a[1]) * dy + (b.z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz || 1); t = clamp(t, 0, 1); const x = a[0] + dx * t, y = a[1] + dy * t, z = a[2] + dz * t, d = hyp(x - b.x, z - b.z) + Math.max(0, Math.abs(y - cy) - b.h * 0.5) * 3; if (d < bd) { bd = d; X = x; Y = y; Z = z; r = l.r[i - 1][0]; } }
      pen = b.r + r + 0.32 - bd; if (pen <= 0) return false; const d = hyp(X - b.x, Z - b.z); if (d > 0.05) { nx = (X - b.x) / d; nz = (Z - b.z) / d; } else { const v = hyp(b.vx, b.vz) || 1; nx = b.vx / v; nz = b.vz / v; } hh = clamp((Y - it.y) / s, 0.04, 1);
    } else { if (b.y > it.y + s * 0.95 || b.y + b.h < it.y) return false; const d = hyp(it.x - b.x, it.z - b.z), R = b.r + (e.k === 2 ? s * 0.42 : s * 0.24 + 0.2); pen = R - d; if (pen <= 0) return false; nx = (it.x - b.x) / Math.max(d, 0.05); nz = (it.z - b.z) / Math.max(d, 0.05); hh = 0.5; if (e.k === 2) pen /= R; }
    const w = this.bend(e); if (!w) return false; const sp = hyp(b.vx, b.vz), t = w.t, vn = b.vx * nx + b.vz * nz, first = !(e.on > 0); e.on = 0.25;
    if (l) {
      const f = Math.min(pen, 1.3 * b.m) * (b.me && b.r < 1 ? 1 : 1.2); t[2] += nx * f; t[3] += nz * f; t[0] += nx * pen * 1.6; t[1] += nz * pen * 1.6; if (first && vn > 0.8) { const q = Math.min(vn, 20) * (1.1 + hh) * b.m * clamp(34 / s, 0.7, 1.2); w.v[0] += nx * q; w.v[1] += nz * q; if (vol) this.rustle(clamp(vn / 14, 0.2, 1) * vol, it); } if (b.me) w.harden(e.t, e.L);
    } else if (e.k === 1) { const f = Math.min(pen * 0.8, s * 0.4); t[0] += nx * f + b.vx * 0.05; t[1] += nz * f + b.vz * 0.05; if (first && sp > 1) { w.v[0] += b.vx * 0.35; w.v[1] += b.vz * 0.35; if (vol) this.rustle(clamp(sp / 16, 0.12, 0.6) * vol, it); } }
    else { const k = Math.min(1, pen * 1.6) * b.m, g = this.dt * 3.4; w.v[0] += b.vx * k * g; w.v[1] += b.vz * k * g; t[0] += nx * k * Math.min(0.9, s * 0.06); t[1] += nz * k * Math.min(0.9, s * 0.06); w.v[3] += sp * k * g * 0.35 * Math.sin(G.t * 21 + it.x); if (!t[3]) t[2] = w.ang; if (first && sp > 1 && vol) this.rustle(clamp(sp / 14, 0.15, 0.8) * vol, it); }
    return true;
  }
  rustle(v, it) { if (this.hush > 0) return; this.hush = 0.09; sfx('rustle', { v, big: it ? it.s > 16 : 0 }); }
  bits(it, x, y, z, n, k = 1) { const r = SP[it.sp].res?.[0] || 'fiber', c = BITS[r] || BITS.fiber; if (it.sp === 'dry') G.fx.emit(x, y, z, { n, color: '#c9862f', size: 0.26, speed: 3 * k, up: 2.6 * k, g: 5, life: 0.9 }); else for (const q of c) G.fx.emit(x, y, z, { n: Math.ceil(n / 2), color: q, size: r === 'fluff' ? 0.4 : 0.24, speed: 3 * k, up: 2.6 * k, g: r === 'fluff' ? -0.4 : 5, life: r === 'fluff' ? 2.4 : 0.9, spread: 0.8 }); }
  // swing at whatever grows in front of you
  hit(x, y, z, dx, dz, pow = 1, R = 2) {
    let n = 0, best = null, bd = 1e9; for (const e of this.near) { const it = e.it, s = it.s; if (it.gone) continue; const l = this.stem(e); let d; if (l) { d = 1e9; const P = it.sw?.solid ? it.sw.solid.c : l.p; for (let i = 1; i < P.length; i++) { const a = P[i - 1], c = P[i], X = c[0] - a[0], Y = c[1] - a[1], Z = c[2] - a[2], t = clamp(((x - a[0]) * X + (y - a[1]) * Y + (z - a[2]) * Z) / (X * X + Y * Y + Z * Z || 1), 0, 1); d = Math.min(d, Math.hypot(x - a[0] - X * t, y - a[1] - Y * t, z - a[2] - Z * t) - l.r[i - 1][0]); } } else { if (y > it.y + s * 1.05 || y < it.y - 1.5) continue; d = hyp(it.x - x, it.z - z) - s * (e.k === 2 ? 0.45 : 0.25); }
      if (d > R) continue; const w = this.bend(e); if (!w) continue; const f = pow * (1 - Math.max(0, d) / R * 0.6), q = f * (l ? 23 * clamp(30 / s, 0.7, 1.3) : e.k === 1 ? 14 : 13 + s * 0.12); w.v[0] += dx * q; w.v[1] += dz * q; if (l) { w.v[2] += dx * 19 * f; w.v[3] += dz * 19 * f; w.harden(e.t, e.L); } else if (e.k === 2) { if (!w.load) w.ang = Math.atan2(z - it.z, x - it.x); w.v[3] += 7 * f; } n++; if (d < bd) { bd = d; best = it; } if (pow > 0.6) G.props.shed(it); }
    if (best) { this.bits(best, x, y, z, Math.min(8, 3 + n), 0.7 + pow * 0.5); this.rustle(clamp(0.45 + pow * 0.4, 0, 1), best); emit('rustle', n, best); } this.gust(x, z, 0.8 * pow, 3.6); return n;
  }
  poke(it, dx, dz, k) { const e = this.near.find((q) => q.it === it); if (!e) return; const w = this.bend(e); if (!w) return; w.v[0] += dx * k; w.v[1] += dz * k; this.rustle(0.4, it); }
  gust(x, z, a, r) { const w = this.wake[this.wi = (this.wi + 1) % 6]; w.x = x; w.z = z; w.a = a; w.r = r; w.t = 0; w.g = 1; }
  blast(x, y, z, R, k) { for (const e of this.near) { const it = e.it, d = hyp(it.x - x, it.z - z); if (d > R + it.s * 0.3 || Math.abs(it.y - y) > R + it.s) continue; const w = this.bend(e); if (!w) continue; const f = k * (1 - d / (R + it.s * 0.3)); w.v[0] += (it.x - x) / (d + 0.3) * f; w.v[1] += (it.z - z) / (d + 0.3) * f; if (e.k === 2) w.v[3] += f * 0.3; } this.gust(x, z, Math.min(2, k * 0.12), Math.min(R, 11)); }
  // you landed, or sprang off
  thump(pl, v) { const f = pl.floor, it = f?.item; if (!it || !kindOf(it)) return 0; const e = this.near.find((q) => q.it === it), w = e && this.bend(e); if (!w) return 0; const s = clamp(Math.abs(v), 2, 26), rx = pl.p.x - it.x, rz = pl.p.z - it.z, l = Math.max(hyp(rx, rz), 0.3); if (e.k === 2) { w.t[2] = Math.atan2(rz, rx); if (Math.abs(w.m[3]) < 0.3) w.ang = w.t[2]; w.v[3] += Math.sign(v) * -s * 0.62; } else { w.v[0] -= Math.sign(v) * rx / l * s * 0.7; w.v[1] -= Math.sign(v) * rz / l * s * 0.7; w.harden(e.t, e.L); } if (s > 5) { this.bits(it, pl.p.x, pl.p.y + 0.2, pl.p.z, s > 12 ? 8 : 4); G.props.shed(it); this.hush = 0; this.rustle(clamp(s / 18, 0.3, 1), it); } return s; }
  // a push up from a leaf on its way back
  lift(pl) { const f = pl.floor, w = f?.item?.sw; if (!w || !w.load) return 0; return clamp(0.8 + w.dip * 0.9 + Math.max(0, w.up || 0) * 0.45, 0, 5); }

  // the leaves and stems close enough to matter for your own feet and hands
  footing(pl) {
    leaves.length = 0; const p = pl.p, s = pl.state; if (pl.van || pl.mount || s === 'swim' || s === 'ko') return;
    for (const e of this.near) { if (e.k !== 2 || e.it.gone) continue; const it = e.it; if (hyp(it.x - p.x, it.z - p.z) > it.s * 1.35 + 2) continue; const l = this.pads(e); if (!l) continue;
      for (const q of l) { const m = q.mid; if (hyp(hyp(m[0] - p.x, m[2] - p.z), m[1] - p.y - 0.8) > q.r + 2) { q.on = false; continue; } q.set(); const mine = pl.floor === q; q.on = q.top(p.x, p.y, p.z, T) && T.d < 3 && p.y > T.y - (mine ? 1.1 : T.d > 0.3 ? 0.4 : 0.5); if (q.on || q.rib) leaves.push(q); else q.vel = null; } }
  }
  under(pl) { const s = pl.state, f = s === 'ground' || s === 'roll' || s === 'slide' ? pl.floor : s === 'climb' ? pl.hold : null; if (f) { this.uf = f; this.ut = 0.1; return f; } return s === 'ground' && (this.ut -= this.dt) > 0 ? this.uf : null; } // a missed step or two does not count as stepping off
  weigh(pl) { // your weight on whatever you stand on or cling to
    const s = pl.state, f = this.under(pl), it = f?.item; this.on = null; if (!it || it.gone || !kindOf(it) || pl.van || pl.mount) return; const e = this.near.find((q) => q.it === it), w = e && this.bend(e); if (!w) return; const p = pl.p, S = it.s, rx = (p.x - it.x) / S, rz = (p.z - it.z) / S, r = hyp(rx, rz), h = clamp((p.y - it.y) / S, 0, 1.1), t = w.t; w.load = 1; this.on = w; e.on = 0.25;
    if (e.k === 1) { const k = S * (firm(it) ? 0.03 : 0.15) * h * (0.4 + 1.2 * r) * clamp(16 / S, 1, 2.6) / (r + 0.06) * (s === 'climb' ? 0.8 : 1); t[0] += rx * k; t[1] += rz * k; w.dip = hyp(w.m[0], w.m[1]) * 0.35; w.harden(e.t, e.L); }
    else { const fl = f.pad && f.top(p.x, p.y, p.z, T) ? T.y : p.y, g = Math.max(0, fl - height(p.x, p.z) - 0.1), k = Math.min(Math.max(r * 1.6, 0.3), 1.3); const free = g + Math.max(0, w.m[3] * k), W = (0.6 + S * 0.05) * smooth(0, 0.35, r); w.dip = Math.min(W * k, free * 0.85); w.cap = free / k; t[2] = Math.atan2(rz, rx); if (Math.abs(w.m[3]) < 0.05) w.ang = t[2]; t[3] = w.dip / k; const q = S * 0.02 / (r + 0.1); t[0] += rx * q; t[1] += rz * q; }
  }
  carry(f, dt) { // how fast the spot under you is moving
    const w = f?.item?.sw; if (!w || !w.load) return; const p = G.pl.p, S = w.it, m = w.m, v = w.v, q = [p.x, p.y, p.z], u = clamp((p.y - S.y) / S.s, 0, 1.1), a = warp(S, m, w.k, q, u, [0, 0, 0]), M2 = [m[0] - v[0] * dt, m[1] - v[1] * dt, w.k === 1 ? m[2] - v[2] * dt : m[2], m[3] - v[3] * dt], b = warp(S, M2, w.k, q, u, O), k = 1 / dt; const V0 = f.vel || (f.vel = [0, 0, 0]); V0[0] = clamp((a[0] - b[0]) * k, -9, 9); V0[1] = clamp((a[1] - b[1]) * k, -12, 12); V0[2] = clamp((a[2] - b[2]) * k, -9, 9); w.up = V0[1];
  }
  // climbing an arching stem: which way is its upper side?
  upside(sh, p, o) {
    const c = sh.c, y = p.y + 0.8; if (!c || !(sh.pad || sh.bend)) return 0; let bd = 1e9, tx = 0, ty = 1, tz = 0; for (let i = 1; i < c.length; i++) { const a = c[i - 1], b = c[i], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l2 = dx * dx + dy * dy + dz * dz || 1, t = clamp(((p.x - a[0]) * dx + (y - a[1]) * dy + (p.z - a[2]) * dz) / l2, 0, 1), d = Math.hypot(p.x - a[0] - dx * t, y - a[1] - dy * t, p.z - a[2] - dz * t); if (d < bd) { const l = Math.sqrt(l2); bd = d; tx = dx / l; ty = dy / l; tz = dz / l; } }
    o.set(-tx * ty, 1 - ty * ty, -tz * ty); const l = o.length(); if (l < 0.2) return 0; o.multiplyScalar(1 / l); return l;
  }
  update(dt) {
    const pl = G.pl, p = pl.p; this.dt = dt; this.hush -= dt; this.nt -= dt; if (G.deep) { if (this.l.length) { for (const w of this.l) { w.m.fill(0); w.draw(); w.free(); } this.l.length = 0; } leaves.length = 0; this.near.length = 0; this.at[0] = 1e9; this.trail(dt, pl); return; }
    if (this.nt < 0 || hyp(p.x - this.at[0], p.z - this.at[2]) > 3 || Math.abs(p.y - this.at[1]) > 3) this.gather(p);
    for (const w of this.l) { w.t.fill(0); if (w.k === 2) w.t[2] = w.ang; w.load = 0; w.cap = undefined; }
    this.weigh(pl); const B = this.crowd(pl); for (const e of this.near) { if (e.on > 0) e.on -= dt; if (e.it.gone) continue; for (let i = 0; i < B.length; i++) { const b = B[i]; if (i && hyp(e.it.x - b.x, e.it.z - b.z) > b.r + e.it.s * (e.k === 2 ? 0.45 : 0.35) + 1) continue; if (i === 0 && this.on?.it === e.it) continue; this.touch(e, b, i ? 0.35 : 1); } }
    let dead = false; for (const w of this.l) { if (w.dead || w.it.gone || !w.it.set) { w.free(); dead = true; continue; } w.step(dt); if (w.q > 0.15) { w.m.fill(0); w.draw(); w.free(); dead = true; continue; } w.draw(); if (w.solid) { if (!w.it.sh || !w.it.sh.length) { const i = dyn.indexOf(w.solid); if (i >= 0) dyn.splice(i, 1); w.solid = null; } else w.follow(); } } if (dead) this.l = this.l.filter((w) => !w.dead);
    this.footing(pl); if (this.on) this.carry(pl.state === 'climb' ? pl.hold : pl.floor, dt); this.trail(dt, pl);
  }
  // something for a free hand to brush: the closest stem, leaf or tuft beside him, in his own space (x to the side, z ahead)
  feel(pl, right, left) {
    const F = this.palm; F.on = false; if (pl.state !== 'ground' || pl.van || pl.mount) return F; const p = pl.p, c = Math.cos(pl.yaw), n = Math.sin(pl.yaw); let bd = 0.34, bw = null; const tryAt = (x, y, z, e) => { const X = x - p.x, Z = z - p.z, lx = X * c - Z * n, lz = X * n + Z * c, ly = y - p.y, s = lx < 0 ? -1 : 1; if (!(s < 0 ? left : right) || lz < -0.28 || ly < 0.45 || ly > 1.6 || Math.abs(lx) < 0.12) return; const d = Math.hypot(lx - s * 0.15, ly - 1.01, lz) - 0.42 - (F.side === s ? 0.06 : 0); if (d < bd) { bd = d; bw = e; F.on = true; F.x = lx; F.y = ly; F.z = lz; F.s = s; } };
    for (const e of this.near) { const it = e.it, s = it.s, l = this.stem(e); if (it.gone) continue;
      if (l) { const P = it.sw?.solid ? it.sw.solid.c : l.p, Y = p.y + 1; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1]); if (Y < lo || Y > hi) continue; const t = (Y - a[1]) / (b[1] - a[1] || 1), x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, d = hyp(p.x - x, p.z - z); if (d > 2.4 || d < 0.1) continue; const r = Math.min(l.r[i - 1][0], d - 0.05); tryAt(x + (p.x - x) / d * r, Y, z + (p.z - z) / d * r, e); } continue; }
      const d = hyp(it.x - p.x, it.z - p.z); if (e.k === 2 && e.pd) { if (d > s * 1.1 + 1) continue; for (const q of e.pd) for (const sd of [-1, 1]) { const x = p.x + c * sd * 0.5 + n * 0.16, z = p.z - n * sd * 0.5 + c * 0.16; if (q.top(x, p.y + 1, z, T) && T.d < 0.12 && T.y > p.y + 0.6 && T.y < p.y + 1.55) tryAt(x, T.y - 0.03, z, e); } }
      else if (d < s * 0.25 + 0.75 && d > 0.3 && s * 0.7 > 0.6 && it.y + s * 0.7 > p.y + 0.6) { const k = Math.min(1, 0.5 / d); tryAt(p.x + (it.x - p.x) * k, p.y + Math.min(1, s * 0.5), p.z + (it.z - p.z) * k, e); } }
    F.side = F.on ? F.s : 0; if (bw && pl.speed > 0.6) { const w = this.bend(bw), g = this.dt * 3; if (w && !w.load) { w.v[0] += pl.v.x * g * 0.5; w.v[1] += pl.v.z * g * 0.5; } } return F;
  }
  // short grass is too many to track, so it follows the last few places you trod
  trail(dt, pl) {
    const p = pl.p, van = !!pl.van, v = van ? G.van.v.length() : pl.speed, gap = Math.max(van ? 3 : 1.1, v * 0.16); if (v > 1.2 && (pl.state === 'ground' || pl.state === 'roll' || pl.state === 'slide' || van || pl.mount) && hyp(p.x - this.wp[0], p.z - this.wp[1]) > gap) { this.wp = [p.x, p.z]; const w = this.wake[this.wi = (this.wi + 1) % 6]; w.x = p.x; w.z = p.z; w.a = van ? 1.3 : clamp(0.35 + v * 0.03, 0, 0.8); w.r = van ? 4.4 : pl.mount ? 2.8 : 1.7; w.t = 0; w.g = 0; }
    const L = U.uWake.value; for (let i = 0; i < 6; i++) { const w = this.wake[i]; w.t += dt; const q = w.g ? 1 : smooth(w.r * 0.3, w.r * 1.1, hyp(p.x - w.x, p.z - w.z)), k = w.t > 1.6 ? 0 : w.a * Math.exp(-3.2 * w.t) * (w.g ? Math.sin(w.t * 13) * 1.3 : Math.cos(w.t * 12.5)) * q; L[i].set(w.x, w.z, k, w.r); }
  }
}
