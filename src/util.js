// Small maths + deterministic noise helpers shared by every system.
export const TAU = Math.PI * 2;
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
export const hyp = (x, z) => Math.sqrt(x * x + z * z);

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash2(x, z, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return (h ^ (h >>> 16)) >>> 0;
}

// --- gradient noise -------------------------------------------------------
const P = new Uint8Array(512), GX = new Float32Array(256), GZ = new Float32Array(256);
{
  const r = rng(90210), p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  for (let i = 0; i < 256; i++) { const a = r() * TAU; GX[i] = Math.cos(a) * 1.5; GZ[i] = Math.sin(a) * 1.5; }
}
export function n2(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const X = xi & 255, Z = zi & 255, a = P[X] + Z, b = P[X + 1] + Z;
  const h00 = P[a], h10 = P[b], h01 = P[a + 1], h11 = P[b + 1];
  const n00 = GX[h00] * fx + GZ[h00] * fz, n10 = GX[h10] * (fx - 1) + GZ[h10] * fz;
  const n01 = GX[h01] * fx + GZ[h01] * (fz - 1), n11 = GX[h11] * (fx - 1) + GZ[h11] * (fz - 1);
  const x0 = n00 + u * (n10 - n00), x1 = n01 + u * (n11 - n01);
  return x0 + v * (x1 - x0);
}
// 3D value noise, -1..1
export function n3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let fx = x - xi, fy = y - yi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const X = xi & 255, Y = yi & 255, Z = zi & 255;
  const A = P[X] + Y, B = P[X + 1] + Y;
  const AA = P[A & 511] + Z, AB = P[(A + 1) & 511] + Z, BA = P[B & 511] + Z, BB = P[(B + 1) & 511] + Z;
  const l = (a, b, t) => a + (b - a) * t;
  const v = l(l(l(P[AA], P[BA], fx), l(P[AB], P[BB], fx), fy), l(l(P[AA + 1], P[BA + 1], fx), l(P[AB + 1], P[BB + 1], fx), fy), fz);
  return v / 127.5 - 1;
}
export function fbm(x, z, o) { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += n2(x, z) * a; t += a; x = x * 2.03 + 17.1; z = z * 2.03 - 9.7; a *= 0.5; } return s / t; }

// smooth min / max used by all signed-distance modelling
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);

export function catmull(pts, step) {
  // pts: arrays of equal length; returns evenly-ish sampled points
  const out = [], n = pts.length, D = pts[0].length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1], D > 3 ? 0 : 0), k = Math.max(1, Math.round(len / step));
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t, o = [];
      for (let d = 0; d < D; d++) o.push(0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t3));
      out.push(o);
    }
  }
  out.push([...pts[n - 1]]);
  return out;
}
// Polyline lookup grid: nearest point on any of a set of 2D polylines.
export class LineGrid {
  constructor(reach, cell = 64) { this.reach = reach; this.cell = cell; this.m = new Map(); this.segs = []; }
  add(pts, id, w = 0) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], s = { a, b, id, i, dx: b[0] - a[0], dz: b[1] - a[1], w, r2: (w + this.reach) * (w + this.reach) };
      s.l2 = s.dx * s.dx + s.dz * s.dz || 1e-6; this.segs.push(s);
      const R = this.reach + w, C = this.cell;
      const x0 = Math.floor((Math.min(a[0], b[0]) - R) / C), x1 = Math.floor((Math.max(a[0], b[0]) + R) / C);
      const z0 = Math.floor((Math.min(a[1], b[1]) - R) / C), z1 = Math.floor((Math.max(a[1], b[1]) + R) / C);
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = x * 65536 + z; let l = this.m.get(k); if (!l) this.m.set(k, l = []); l.push(s); }
    }
  }
  // returns hit object {d,e,seg,t} (re-used) or null; d is measured from the middle of the line, e from its edge
  near(x, z) {
    const l = this.m.get(Math.floor(x / this.cell) * 65536 + Math.floor(z / this.cell)); if (!l) return null;
    let be = this.reach, bs = null, bt = 0;
    for (let i = 0; i < l.length; i++) {
      const s = l[i]; let t = ((x - s.a[0]) * s.dx + (z - s.a[1]) * s.dz) / s.l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = x - s.a[0] - s.dx * t, ez = z - s.a[1] - s.dz * t, d = ex * ex + ez * ez; if (d >= s.r2) continue;
      const e = Math.sqrt(d) - s.w; if (e < be) { be = e; bs = s; bt = t; }
    }
    if (!bs) return null;
    HIT.e = be; HIT.d = be + bs.w; HIT.seg = bs; HIT.t = bt; return HIT;
  }
}
const HIT = { d: 0, e: 0, seg: null, t: 0 };
