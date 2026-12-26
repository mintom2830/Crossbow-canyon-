// How things crack. Space is split into rough chunks about B across: each is everything nearest to one scattered seed point,
// so stone, wood and walls come away in uneven lumps with slanted sides, never in neat boxes.
export const B = 2, bkey = (x, y, z) => (x + 4096) * 33554432 + (y + 1024) * 8192 + (z + 4096);
const J = 0.56, keys = new Float64Array(4096).fill(-1), pts = new Float64Array(12288);
export function seed(x, y, z) { // index of this chunk's seed in `S`
  const i = (x & 15) | (y & 15) << 4 | (z & 15) << 8, k = bkey(x, y, z), j = i * 3; if (keys[i] === k) return j; keys[i] = k; let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1103515245); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  pts[j] = (x + 0.5 + ((h & 1023) / 1023 - 0.5) * J) * B; pts[j + 1] = (y + 0.5 + ((h >> 10 & 1023) / 1023 - 0.5) * J) * B; pts[j + 2] = (z + 0.5 + ((h >> 20 & 1023) / 1023 - 0.5) * J) * B; return j;
}
export const S = pts;
export const at = { x: 0, y: 0, z: 0, d: 0 };
export function cellAt(x, y, z) { // the chunk a point belongs to
  const ix = Math.floor(x / B), iy = Math.floor(y / B), iz = Math.floor(z / B); let m = 1e9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const j = seed(ix + a, iy + b, iz + c), u = x - pts[j], v = y - pts[j + 1], w = z - pts[j + 2], d = u * u + v * v + w * w; if (d < m) { m = d; at.x = ix + a; at.y = iy + b; at.z = iz + c; } } at.d = m; return at;
}
// the part of a convex polygon on one side of the plane n.p = d. Points may carry extra numbers after x, y, z
export function split(P, n, d, inside) {
  const len = P.length, E = []; let pos = 0, neg = 0; for (let i = 0; i < len; i++) { const a = P[i], e = d - n[0] * a[0] - n[1] * a[1] - n[2] * a[2], q = inside ? e : -e; E.push(q); if (q > 1e-6) pos++; else if (q < -1e-6) neg++; } if (!neg) return P; if (!pos) return null;
  const out = []; for (let i = 0; i < len; i++) { const j = (i + 1) % len, a = P[i], b = P[j], da = E[i], db = E[j]; if (da >= 0) out.push(a); if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const t = da / (da - db), c = new Array(a.length); for (let k = 0; k < c.length; k++) c[k] = a[k] + (b[k] - a[k]) * t; out.push(c); } } return out.length > 2 ? out : null;
}
export function area(P) { let s = 0; for (let i = 2; i < P.length; i++) { const a = P[0], b = P[i - 1], c = P[i], x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], u = c[0] - a[0], v = c[1] - a[1], w = c[2] - a[2]; s += Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) / 2; } return s; }
const known = new Map();
export function shard(x, y, z) { // the chunk's own shape: its flat sides, corners and limits
  const key = bkey(x, y, z); let c = known.get(key); if (c) return c; let j = seed(x, y, z); const s = [pts[j], pts[j + 1], pts[j + 2]], N = [];
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) { if (!a && !b && !e) continue; j = seed(x + a, y + b, z + e); const n = [pts[j] - s[0], pts[j + 1] - s[1], pts[j + 2] - s[2]], L = Math.hypot(...n); n[0] /= L; n[1] /= L; n[2] /= L; N.push({ n, L, d: n[0] * s[0] + n[1] * s[1] + n[2] * s[2] + L / 2, q: [x + a, y + b, z + e] }); } N.sort((a, b) => a.L - b.L);
  const F = [], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const f of N) {
    const n = f.n, u = Math.abs(n[1]) < 0.8 ? [n[2], 0, -n[0]] : [0, -n[2], n[1]], l = Math.hypot(...u), U = u.map((v) => v / l * 3), W = [n[1] * U[2] - n[2] * U[1], n[2] * U[0] - n[0] * U[2], n[0] * U[1] - n[1] * U[0]], o = s.map((v, i) => v + n[i] * f.L / 2);
    let P = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => o.map((v, i) => v + U[i] * a + W[i] * b)); for (const g of N) { if (g === f) continue; P = split(P, g.n, g.d, true); if (!P) break; } if (!P || area(P) < 1e-3) continue; f.P = P; F.push(f); for (const p of P) for (let i = 0; i < 3; i++) { if (p[i] < lo[i]) lo[i] = p[i]; if (p[i] > hi[i]) hi[i] = p[i]; }
  }
  c = { x, y, z, s, F, lo, hi }; if (known.size > 5000) known.clear(); known.set(key, c); return c;
}
