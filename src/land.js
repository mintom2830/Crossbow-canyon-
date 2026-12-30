// The lie of the land: heights, the winding path, zone colours, and where the village plots stand.
import * as T from 'three';
import { ZONES, ZL, NZ } from './data.js';
import { col } from './geo.js';
import { clamp, lerp, smooth, noise, fbm, rng } from './util.js';
export const X0 = -76, X1 = 76, Z0 = -(NZ * ZL + 70), Z1 = 116, W = X1 - X0 + 1, D = Z1 - Z0 + 1;
export const HALF = 30; // walkable half width
export const pathX = (z) => (z > 0 ? 0 : (7 * Math.sin(z * 0.045) + 3.5 * Math.sin(z * 0.021 + 1) - 2.95) * smooth(0, -24, z));
export const PATH_GLSL = `float pathX(float z){ return z>0.?0.:(7.*sin(z*.045)+3.5*sin(z*.021+1.)-2.95)*smoothstep(0.,24.,-z); }`;
export const HUBLOOK = { ...ZONES[0], name: 'Eggwood Village', edge: 10, h: 0.36, path: '#d3a970' };
export const LOOKS = [HUBLOOK, ...ZONES, { ...ZONES[NZ - 1] }];
/** zone mix at z: [a, b, t] into LOOKS */
export function zmix(z) { const f = clamp(-z / ZL + 1, 0, NZ + 0.999), k = Math.floor(f), t = smooth(0.88, 1, f - k); return [k, Math.min(k + 1, LOOKS.length - 1), t]; }
export const zoneAt = (z) => (z > 0 ? -1 : Math.min(NZ - 1, Math.floor(-z / ZL)));
export const zoneMid = (i) => -(i + 0.5) * ZL;

// village: six plots, two columns of three
export const PLOT = 10.4;
export const PLOTS = [-1, 1].flatMap((s) => [17, 43, 69].map((z) => ({ x: s * 21.5, z, ry: s < 0 ? Math.PI / 2 : -Math.PI / 2 }))).sort((a, b) => a.z - b.z || a.x - b.x);
export const STALL = { x: 9.6, z: 30 }, CART = { x: 5.55, z: 30, r: 0.92 }; // the Timber Store, and the gold pad in front of it
/** plot-local to world: local +z faces the road */
export function plotW(i, x, z) { const p = PLOTS[i], s = Math.sin(p.ry), c = Math.cos(p.ry); return [p.x + x * c + z * s, p.z - x * s + z * c]; }

const H = new Float32Array(W * D);
function rawH(x, z) {
  const [a, b, t] = zmix(z), A = LOOKS[a], B = LOOKS[b], e = lerp(A.edge, B.edge, t), cl = lerp(A.cliff || 0, B.cliff || 0, t), hub = smooth(-4, 6, z);
  const ax = Math.abs(x) + (noise(x * 0.09, z * 0.09) - 0.5) * 7 * (1 - hub * 0.6), dp = Math.abs(x - pathX(z)), off = smooth(3, 9, dp) * (1 - hub);
  let h = (fbm(x * 0.055 + 40, z * 0.055, 3) - 0.42) * 2.6 * off + (noise(x * 0.25, z * 0.25) - 0.5) * 0.3 * off;
  const d = ax - HALF - 1.5; if (d > 0) {
    let k = smooth(0, 26, d); if (cl > 0) { const s = d / 6.5, st = (Math.floor(s) + smooth(0.0, 0.32, s % 1)) / 4; k = lerp(k, clamp(st), cl); }
    h = lerp(h, h * 0.4, k) + e * k * (e > 0 ? 0.8 + fbm(x * 0.045, z * 0.045 + 7, 3) * 0.75 : 1);
  }
  const back = smooth(88, 108, z); h += back * 10 * (0.7 + 0.6 * fbm(x * 0.05, z * 0.05)); const end = smooth(-(NZ * ZL + 14), -(NZ * ZL + 50), z); h = lerp(h, -12, end);
  return h;
}
for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) H[j * W + i] = rawH(X0 + i, Z0 + j);
export function height(x, z) {
  const fx = clamp(x - X0, 0, W - 1.001), fz = clamp(z - Z0, 0, D - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * W + i;
  return lerp(lerp(H[k], H[k + 1], u), lerp(H[k + W], H[k + W + 1], u), v);
}
export function heightTex() {
  const a = new Uint16Array(W * D); for (let i = 0; i < a.length; i++) a[i] = T.DataUtils.toHalfFloat(H[i]);
  const t = new T.DataTexture(a, W, D, T.RedFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
/** palette rows: grassA grassB path rock params vein */
export function paletteTex() {
  const n = LOOKS.length, a = new Float32Array(n * 6 * 4), put = (r, i, c, w = 0) => { a.set([c[0], c[1], c[2], w], (r * n + i) * 4); };
  LOOKS.forEach((L, i) => { put(0, i, col(L.grass[0])); put(1, i, col(L.grass[1])); put(2, i, col(L.path)); put(3, i, col(L.rock)); put(4, i, [L.h, L.fl, L.flg || 0], L.edge < 0 && !L.space && !L.lava ? 1 : 0); put(5, i, L.vein ? col(L.vein) : [0, 0, 0], L.vein ? 1 : 0); });
  const flc = new Float32Array(n * 4); LOOKS.forEach((L, i) => flc.set([...col(L.flc), 1], i * 4));
  const mk = (d, w, h) => { const t = new T.DataTexture(d, w, h, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; };
  return { pal: mk(a, n, 6), flc: mk(flc, n, 1) };
}
export function noiseTex() {
  const N = 256, d = new Uint8Array(N * N * 4), r = rng(5), lat = (s, seed) => { const q = rng(seed), g = Float32Array.from({ length: s * s }, () => q()); return (x, y) => { x *= s / N; y *= s / N; const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const G = (a, b) => g[(b % s) * s + (a % s)]; return lerp(lerp(G(xi, yi), G(xi + 1, yi), u), lerp(G(xi, yi + 1), G(xi + 1, yi + 1), u), v); }; };
  const oct = (b, seed) => { const o = [0, 1, 2, 3].map((k) => lat(b << k, seed + k * 7)); return (x, y) => (o[0](x, y) * 8 + o[1](x, y) * 4 + o[2](x, y) * 2 + o[3](x, y)) / 15; };
  const A = oct(6, 1), B = oct(16, 50), C = lat(64, 90), rid = oct(8, 130);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4; d[k] = A(x, y) * 255; d[k + 1] = B(x, y) * 255; d[k + 2] = (C(x, y) * 0.6 + r() * 0.4) * 255; d[k + 3] = (1 - Math.abs(rid(x, y) * 2 - 1)) * 255; }
  const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
