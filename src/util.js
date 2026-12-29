export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const TAU = Math.PI * 2;
export const wrapA = (a) => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
export const dampA = (a, b, k, dt) => a + wrapA(b - a) * (1 - Math.exp(-k * dt));
export const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
export function rng(seed = 1) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f(); f.i = (n) => Math.floor(f() * n); f.pick = (a) => a[Math.floor(f() * a.length)]; f.s = (a = 1) => (f() * 2 - 1) * a;
  return f;
}
export const R = rng((Date.now() ^ 0x5bd1e995) >>> 0);
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(h2(xi, yi), h2(xi + 1, yi), fx), lerp(h2(xi, yi + 1), h2(xi + 1, yi + 1), fx), fy);
}
export const fbm = (x, y, o = 3) => { let a = 0.5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); n += a; a *= 0.5; x = x * 2.03 + 17; y = y * 2.03 + 9; } return s / n; };
const h3 = (x, y, z) => h2(x + Math.imul(z, 1013), y - Math.imul(z, 577));
export function noise3(x, y, z) {
  const zi = Math.floor(z); let f = z - zi; f = f * f * (3 - 2 * f);
  const at = (k) => { const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); return lerp(lerp(h3(xi, yi, k), h3(xi + 1, yi, k), fx), lerp(h3(xi, yi + 1, k), h3(xi + 1, yi + 1, k), fx), fy); };
  return lerp(at(zi), at(zi + 1), f);
}
const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp'];
export function fmt(n) {
  if (!isFinite(n)) return '0';
  if (n < 0) return '-' + fmt(-n);
  if (n < 1000) return n < 10 && n % 1 ? (Math.round(n * 10) / 10).toString() : Math.floor(n + 1e-6).toString();
  let e = Math.min(SUF.length - 1, Math.floor(Math.log10(n) / 3 + 1e-9)); let v = n / 10 ** (e * 3);
  if (v >= 999.5 && e < SUF.length - 1) { e++; v /= 1000; }
  return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : v.toFixed(0)).replace(/\.0+$|(\.\d*[1-9])0+$/, '$1') + SUF[e];
}
export const time = (s) => { s = Math.max(0, Math.ceil(s)); return s < 60 ? s + 's' : Math.floor(s / 60) + 'm ' + (s % 60) + 's'; };
