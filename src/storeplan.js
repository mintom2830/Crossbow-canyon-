// The floor plan of the hall, after the picture of the big thrift hall: a long glass-roofed nave with a wide aisle, racks in rows,
// two mezzanines, crossing escalators and a raised entrance. Shared by the store itself and by tools/bake_light.mjs, which works
// out its light ahead of time. Front doors are at +z. Metres.
export const S = {
  x0: -19.8, x1: 19.8, z0: -38, z1: 11, // ground floor
  m: 8.4, u: 13.2, hz: -31, // inner edge of the mezzanines, outer wall upstairs, front of the bridge at the far end
  c0: 3.95, f1: 4.4, eave: 9.5, ridge: 13.4, // under the mezzanine, upstairs floor, roof
  fit: -35.5, // front of the fitting rooms upstairs
  sky: [2.2, 5.8], // glass strips in the roof, either side of the middle
  t: 0.45, tz: 7.6, tw: 1.85, p: 0.85, // raised entrance: height, front edge, half width, height of the plinths beside it
};
const both = [-1, 1], W = 'w', M = 'm';
/** the opening in the upper floor */
export const HOLES = [[-S.m, S.hz, S.m, S.z1]];
/** its edge, walked from the front left round to the front right */
export const EDGE = [[-S.m, S.z1], [-S.m, S.hz], [S.m, S.hz], [S.m, S.z1]];
export const inHole = (x, z, m = 0) => HOLES.some((h) => x > h[0] - m && x < h[2] + m && z > h[1] - m && z < h[3] + m);
/** escalators cross in the middle of the hall: foot and head in plan */
export const ESC = { w: 0.62, list: [{ a: [-1.5, -27.7], b: [8.4, -27.7], up: true }, { a: [1.5, -25.7], b: [-8.4, -25.7], up: false }] };
export const roofY = (x) => S.ridge - ((S.ridge - S.eave) * Math.abs(x)) / S.u;
/** how high the ground is downstairs: the entrance stands three steps up */
export const ground = (x, z) => { if (z > S.z1 - 0.1) return S.t; if (Math.abs(x) > 3.6) return 0; const k = (z - (S.tz - 0.9)) / 0.9; return S.t * Math.max(0, Math.min(1, k)); };

/** racks: level, x, z, quarter turn, name, what hangs there, wall niche */
export const RACKS = []; const rack = (l, x, z, t, name, w, niche) => RACKS.push({ l, x, z, t, name, w, niche });
const WR = [['Tops', ['tee', 'tank']], ['Knitwear', ['jumper', 'cardigan', 'hoodie']], ['Jeans', ['jeans']], ['Dresses', ['dress']], ['Jackets', ['jacket']], ['Skirts', ['skirt']], ['Blouses', ['blouse', 'shirt']], ['Trousers', ['trousers', 'shorts']], ['Coats', ['coat', 'blazer', 'jacket']]];
const MR = [['Tees', ['tee', 'tank']], ['Hoodies', ['hoodie']], ['Jeans', ['jeans', 'overalls']], ['Shirts', ['shirt']], ['Jackets', ['jacket']], ['Shorts', ['shorts']], ['Knitwear & vests', ['jumper', 'vest']], ['Trousers', ['trousers']], ['Coats', ['coat', 'jacket', 'vest']]];
const by = (s, i) => { const R = s < 0 ? WR : MR, [n, t] = R[((i % 9) + 9) % 9]; return [(s < 0 ? 'Women’s ' : 'Men’s ') + n.toLowerCase(), { d: s < 0 ? W : M, t }]; };
/** the rows either side of the aisle */
export const ROWS = Array.from({ length: 13 }, (_, i) => +(2.2 - i * 1.95).toFixed(2)), COLS = [4.55, 6.6];
for (const s of both) {
  ROWS.forEach((z, i) => COLS.forEach((x, j) => { if (!i && !j) rack(0, s * x, z, 0, 'New this week', { new: s < 0 ? W : M }); else rack(0, s * x, z, 0, ...by(s, i * 4 + j * 2 + (s > 0 ? 1 : 0))); }));
  // under the far mezzanine, behind the two walnut blocks
  for (const [i, z] of [-16.6, -18.7, -20.8, -22.9].entries()) for (const [j, x] of [10.6, 12.8, 15, 17.2].entries()) rack(0, s * x, z, 0, ...by(s, i * 5 + j * 2 + 2));
  for (const [i, z] of [-31.6, -34].entries()) for (const [j, x] of [5.4, 7.7, 10, 12.3].entries()) rack(0, s * x, z, 0, ...by(s, i * 5 + j * 2 + 1));
  // upstairs: lit niches along the wall, a row of rails in front of them
  const deep = s < 0 ? ['Denim', 4] : ['Streetwear', 0], rest = [['Old money', 1], ['Red carpet', 2], ['Soft & sweet', 3], ['Vintage', 5]];
  for (let i = 0; i < 16; i++) { const z = 9.1 - i * 2.75, e = i > 3 && i < 9 ? deep : rest[(i + (s > 0 ? 2 : 0)) % 4]; rack(1, s * 12.72, z, -s, e[0], { edit: e[1], d: s < 0 ? W : M, any: 1 }, 1); }
  for (let i = 0; i < 13; i++) rack(1, s * 10.25, 8.2 - i * 3.1, 0, ...by(s, i > 2 && i < 8 ? (i % 2 ? 4 : 2) : i * 2 + 1));
}
for (const x of [-10.9, -13.55, -16.2]) rack(0, x, -14.7, 0, 'Vintage', { edit: 5, any: 1 }, 1);
export const LEN = 1.9;

/** the four departments under the mezzanines are drawn at the origin of their own plan and moved here: sideways, and along the hall */
export const DX = 4.8, ZJ = -8.7, ZA = -9.5;
const D = (p, s, dz) => p.map(([x, z]) => [s * (x + DX), z + dz]), PJ = [[14.4, 4.75], [3.95, 4.75], [3.95, 10.4], [14.4, 10.4]], PA = [[14.4, -4.7], [5.2, -4.7], [5.2, -0.7], [4.7, -0.7], [4.7, 4.55], [14.4, 4.55]], RJ = [0.5, 0.9, 1.5, 0.9], RA = [0.5, 0.9, 0.3, 0.3, 0.9, 0.5];
export const DEPTS = {
  jewelry: { s: -1, name: 'JEWELRY', c: '#212b4e', p: D(PJ, -1, ZJ), r: RJ, t: [-14, 8.55 + ZJ] },
  accessories: { s: -1, name: 'ACCESSORIES', c: '#6d4b8d', p: D(PA, -1, ZA), r: RA, t: [-14.4, -1.75 + ZA] },
  beauty: { s: 1, name: 'BEAUTY', c: '#d58f98', p: D(PJ, 1, ZJ), r: RJ, t: [14, 8.55 + ZJ] },
  shoes: { s: 1, name: 'SHOES', c: '#36452a', p: D(PA, 1, ZA), r: RA, t: [14.4, -1.75 + ZA] },
};
/** an outline with its corners rounded, as a list of points */
export function rounded(p, r, closed = true, n = 7) {
  const out = [], N = p.length; for (let i = 0; i < N; i++) { const b = p[i], rr = Array.isArray(r) ? r[i] : r; if (!closed && (i === 0 || i === N - 1) || !rr) { out.push(b); continue; } const a = p[(i + N - 1) % N], c = p[(i + 1) % N], u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), k = Math.min(rr, lu / 2, lv / 2); const A = [b[0] + (u[0] / lu) * k, b[1] + (u[1] / lu) * k], C = [b[0] + (v[0] / lv) * k, b[1] + (v[1] / lv) * k]; for (let j = 0; j <= n; j++) { const t = j / n, q = 1 - t; out.push([q * q * A[0] + 2 * q * t * b[0] + t * t * C[0], q * q * A[1] + 2 * q * t * b[1] + t * t * C[1]]); } } return out;
}
/** fitting rooms: level, side, first post, front */
export const FITS = [[0, -1, 9.9, 5], [1, -1, 4.2, S.fit], [1, 1, 4.2, S.fit]], TILL = [12.6, 5.2];
/** trusses along the hall, columns that carry them */
export const TRUSS = Array.from({ length: 15 }, (_, i) => +(10.3 - i * 3.4).toFixed(2)), COLUMNS = [8.6, 1.8, -5, -11.8, -18.6, -23.4];
/** rugs under the rows: x, z, width, depth */
export const RUGS = both.flatMap((s) => [0, 1, 2, 3, 4, 5].map((i) => [s * 5.58, (ROWS[i * 2] + ROWS[i * 2 + 1]) / 2, 4.5, 3.62]));
/** rings of light: x, y, z, radius */
export const RINGS = [[0, 8.75, -8.8, 2.9], [-5.1, 6.9, -10.4, 1.5], [5.1, 6.9, -10.4, 1.5], [-5.2, 7.0, -16.8, 1.4], [5.2, 7.0, -16.8, 1.4], [-5.3, 7.2, -22.4, 1.3], [5.3, 7.2, -22.4, 1.3], [-3.4, 8.0, 4.6, 1.3], [3.4, 8.0, 4.6, 1.3]];

/** things that throw shade: [x0,y0,z0,x1,y1,z1, r,g,b] */
export function occluders() {
  const B = [], raw = (...a) => B.push(a), box = (x, y, z, w, h, d, c = [0.7, 0.62, 0.52]) => B.push([x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, ...c]), f = S.f1, pale = [0.86, 0.82, 0.75], wal = [0.5, 0.3, 0.17];
  for (const s of both) { raw(Math.min(s * S.m, s * S.x1), S.c0, S.hz, Math.max(s * S.m, s * S.x1), f, S.z1, ...pale); raw(Math.min(s * S.u, s * 21), f, S.z0, Math.max(s * S.u, s * 21), 15, S.z1, ...pale); }
  raw(S.x0, S.c0, S.z0, S.x1, f, S.hz, ...pale);
  for (const r of RACKS) { const y = r.l * f; if (r.niche) { if (r.t) { box(Math.sign(r.x) * (S.u - 0.1), y, r.z, 0.3, 2.6, 2.6, wal); box(r.x, y, r.z, 0.7, 0.3, 2.6, wal); } else { box(r.x, y, r.z - 0.42, 2.65, 2.6, 0.1, wal); box(r.x, y, r.z, 2.65, 0.3, 0.7, wal); } } r.t ? box(r.x, y + 0.6, r.z, 0.34, 0.95, LEN * 0.94, [0.3, 0.27, 0.27]) : box(r.x, y + 0.6, r.z, LEN * 0.94, 0.95, 0.34, [0.3, 0.27, 0.27]); }
  for (const [l, s, x, z] of FITS) for (let i = 0; i <= 5; i++) { box(s * (x + i * 1.7), l * f, z - 1.25, 0.08, 2.5, 2.4, [0.6, 0.45, 0.32]); if (i < 5) box(s * (x + (i + 0.5) * 1.7), l * f, z - 0.05, 1.46, 2.3, 0.06, [0.8, 0.7, 0.56]); }
  box(-14.15, 0, 2.45, 8.7, S.c0, 0.1, pale); box(TILL[0], 0, TILL[1], 2.3, 1, 0.7); box(TILL[0], 0, TILL[1] - 2.35, 6.4, S.c0, 0.1, wal);
  for (const s of both) {
    const X = (v) => s * (v + DX); box(X(9.15), 0, 4.66 + ZJ, 9.4, 1.3, 0.34); box(X(14.75), 0, 7.5 + ZJ, 0.4, 2.3, 5.6, [0.8, 0.66, 0.45]); box(X(14.75), 0, ZA, 0.4, 2.3, 9.2, [0.8, 0.66, 0.45]); box(X(3.95), 0, 6.1 + ZJ, 0.34, 1.25, 1.6); box(X(9.9), 0, -5.6 + ZA, 10.2, S.c0, 0.3, wal);
    for (const z of [6.4, 9.3]) box(X(9.2), 0, z + ZJ, 3.0, 0.95, 0.75, s < 0 ? [0.7, 0.6, 0.45] : [0.85, 0.6, 0.6]);
    for (const z of COLUMNS) box(s * (S.m + 0.16), 0, z, 0.26, 11, 0.26, pale);
    box(s * 4.2, 0, 6.8, 4.5, S.p, 5.4, wal);
  }
  for (const E of ESC.list) for (let i = 0; i < 12; i++) { const t = i / 11, x = E.a[0] + (E.b[0] - E.a[0]) * t; box(x, Math.max(0, f * t - 0.55), E.a[1], 0.95, i ? 0.75 : 0.5, 1.3, [0.6, 0.58, 0.55]); }
  raw(-3.3, 0, 9.6, 3.3, S.t, S.z1, ...pale); raw(-S.tw, 0, S.tz, S.tw, S.t, S.z1, ...pale); raw(-3, 5.3, -23.9, 3, 12, -23.8, 0.6, 0.6, 0.65); // the banner last
  { const X = (v, z) => [v + DX, z + ZA]; const b2 = (v, z, w, h, d, c, s = 1) => { const q = X(v, z); box(s * q[0], 0, q[1], w, h, d, c); }; b2(7.9, 0.4, 1.7, 0.9, 0.8, undefined, -1); b2(7.4, 3.0, 2.2, 0.75, 0.8, undefined, -1); b2(7, 0.6, 2, 0.75, 0.8); b2(10.4, 0.6, 2, 0.75, 0.8); b2(7, 2.9, 2, 0.75, 0.8); b2(10.5, 2.9, 1.8, 0.45, 0.8, [0.45, 0.25, 0.14]); }
  return B;
}
/** ceiling lights under the mezzanines: x, z, level */
export const LAMPS = []; for (const s of both) for (const x of [9.7, 11.9, 14.1, 16.3, 18.5]) for (let z = -37; z <= 10.2; z += 2.2) LAMPS.push([s * x, +z.toFixed(2), 0]); for (const x of [-6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6]) for (const z of [-37, -34.8, -32.6]) LAMPS.push([x, z, 0]);
/** where the sun stands */
export const SUN = (() => { const v = [0.33, 1, 0.3], l = Math.hypot(...v); return v.map((q) => q / l); })();
/** how much sun comes through the roof at a spot: glazing bars and trusses block it, some panes are frosted */
export const glassAt = (x, z) => { const a = Math.abs(x); if (a < S.sky[0] || a > S.sky[1] || z < S.z0 + 0.8 || z > S.z1 - 0.8) return 0; if (TRUSS.some((t) => Math.abs(z - t) < 0.2)) return 0; const p = (a - S.sky[0]) / 0.9, q = z / 1.13; if (Math.abs(p - Math.round(p)) < 0.075 || Math.abs(q - Math.round(q)) < 0.06) return 0; const h = Math.abs(Math.sin(Math.floor(p) * 12.9898 + Math.floor(q) * 78.233 + (x > 0 ? 3 : 0)) * 43758.5453) % 1; return h < 0.3 ? 0.12 : h < 0.55 ? 0.5 : 1; };
/** flat surfaces that carry baked light. px: pixels for gathered light, k: how much finer sun and lamps are */
export const SURFS = (() => {
  const w = S.x1 - S.x0, d = S.z1 - S.z0, uw = S.u * 2, H = HOLES.map((h) => [h[0], h[1], h[2], h[3]]), cut = (x0) => H.map((h) => [h[0] - x0, h[1] - S.z0, h[2] - x0, h[3] - S.z0]), h1 = S.eave - S.f1, sl = Math.hypot(S.u, S.ridge - S.eave), a = [S.u / sl, (S.ridge - S.eave) / sl], sk = [(S.u - S.sky[1]) / a[0], (S.u - S.sky[0]) / a[0]];
  return [
    { id: 'floor0', o: [S.x0, 0, S.z0], u: [1, 0, 0], v: [0, 0, 1], n: [0, 1, 0], w, h: d, px: [148, 184], k: 4 },
    { id: 'floor1', o: [-S.u, S.f1, S.z0], u: [1, 0, 0], v: [0, 0, 1], n: [0, 1, 0], w: uw, h: d, holes: cut(-S.u), px: [106, 196], k: 2 },
    { id: 'ceil0', o: [S.x0, S.c0, S.z0], u: [1, 0, 0], v: [0, 0, 1], n: [0, -1, 0], w, h: d, holes: cut(S.x0), px: [120, 147], k: 1 },
    { id: 'back0', o: [S.x0, 0, S.z0], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1], w, h: S.c0, holes: [[-2.4 - S.x0, 0, 2.4 - S.x0, 3.75]], px: [158, 20], k: 2 },
    { id: 'back1', o: [-S.u, S.f1, S.z0], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1], w: uw, h: h1, holes: [[-2.4 + S.u, 0, 2.4 + S.u, 4.2]], px: [106, 24], k: 2 },
    { id: 'left0', o: [S.x0, 0, S.z0], u: [0, 0, 1], v: [0, 1, 0], n: [1, 0, 0], w: d, h: S.c0, px: [196, 20], k: 2 }, { id: 'right0', o: [S.x1, 0, S.z0], u: [0, 0, 1], v: [0, 1, 0], n: [-1, 0, 0], w: d, h: S.c0, px: [196, 20], k: 2 },
    { id: 'left1', o: [-S.u, S.f1, S.z0], u: [0, 0, 1], v: [0, 1, 0], n: [1, 0, 0], w: d, h: h1, px: [196, 24], k: 2 }, { id: 'right1', o: [S.u, S.f1, S.z0], u: [0, 0, 1], v: [0, 1, 0], n: [-1, 0, 0], w: d, h: h1, px: [196, 24], k: 2 },
    { id: 'roofL', o: [-S.u, S.eave, S.z0], u: [0, 0, 1], v: [a[0], a[1], 0], n: [a[1], -a[0], 0], w: d, h: sl, holes: [[0.8, sk[0], d - 0.8, sk[1]]], px: [98, 28], k: 2 }, { id: 'roofR', o: [S.u, S.eave, S.z0], u: [0, 0, 1], v: [-a[0], a[1], 0], n: [-a[1], -a[0], 0], w: d, h: sl, holes: [[0.8, sk[0], d - 0.8, sk[1]]], px: [98, 28], k: 2 },
  ]; })();
/** where each surface sits in the light picture */
export const SHEET = (() => { const o = {}, W = 1024; let x = 0, y = 0, rh = 0; for (const s of SURFS) { const w = s.px[0] * s.k, h = s.px[1] * s.k; if (x + w > W) { x = 0; y += rh + 2; rh = 0; } o[s.id] = [x, y, w, h]; x += w + 2; rh = Math.max(rh, h); } return { at: o, w: W, h: y + rh }; })();
