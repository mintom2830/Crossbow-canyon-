// The floor plan of the store, after the FORMA model sheet: what stands where. Shared by the store itself and by
// tools/bake_light.mjs, which works out its light ahead of time. Front doors are at +z. Metres.
export const S = { x0: -15, x1: 15, z0: -11, z1: 11, c0: 4.1, f1: 4.4, c1: 8.4, hole: [-4.9, -3.5, 4.9, 5.4], vault: 2.4, fit: -8.5 };
export const ESC = { a: [1.8, 2.7], b: [3.95, -3.5], w: 0.62 }; // plan of the escalators: foot, head, half width; mirrored for the left one
const W = 'w', M = 'm', both = [-1, 1];

/** racks: level, x, z, quarter turn, name, what hangs there, wall niche */
export const RACKS = []; const rack = (l, x, z, t, name, w, niche) => RACKS.push({ l, x, z, t, name, w, niche });
// ground floor: the new edit by the avenue, a taste of everything at the back
rack(0, -4.4, -6.7, 0, 'Women’s tops', { d: W, t: ['tee', 'tank', 'blouse'] }); rack(0, -7.1, -6.7, 0, 'Women’s denim', { d: W, t: ['jeans', 'shorts'] }); rack(0, -9.8, -6.7, 0, 'Dresses', { d: W, t: ['dress'] }); rack(0, -12.5, -6.7, 0, 'Women’s jackets', { d: W, t: ['jacket', 'coat', 'blazer'] });
rack(0, 4.4, -6.7, 0, 'Men’s tees & shirts', { d: M, t: ['tee', 'shirt', 'tank'] }); rack(0, 7.1, -6.7, 0, 'Men’s denim', { d: M, t: ['jeans', 'overalls'] }); rack(0, 9.8, -6.7, 0, 'Men’s hoodies & knits', { d: M, t: ['hoodie', 'jumper'] }); rack(0, 12.5, -6.7, 0, 'Men’s jackets', { d: M, t: ['jacket', 'coat', 'vest'] });
for (const s of both) { rack(0, s * 3.0, -5.0, 1, 'New this week', { new: s < 0 ? W : M }); rack(0, s * 2.95, 5.75, 1, 'New this week', { new: s < 0 ? W : M }); }
// upper floor: women on the left, men on the right
const WR = [['Tops', ['tee', 'tank']], ['Blouses', ['blouse', 'shirt']], ['Knitwear', ['jumper', 'cardigan', 'hoodie']], ['Skirts', ['skirt']], ['Jeans', ['jeans']], ['Trousers', ['trousers', 'shorts']], ['Dresses', ['dress']]], MR = [['Tees', ['tee', 'tank']], ['Shirts', ['shirt']], ['Hoodies', ['hoodie']], ['Knitwear & vests', ['jumper', 'vest']], ['Jeans', ['jeans', 'overalls']], ['Trousers', ['trousers']], ['Shorts', ['shorts']]];
for (const s of both) { const R = s < 0 ? WR : MR, d = s < 0 ? W : M, who = s < 0 ? 'Women’s ' : 'Men’s ';
  R.forEach(([n, t], i) => { const z = -5.6 + i * 2.1; rack(1, s * 6.75, z, 0, who + n.toLowerCase(), { d, t }); const j = (i + 3) % 7; rack(1, s * 9.65, z, 0, who + R[j][0].toLowerCase(), { d, t: R[j][1] }); });
  rack(1, s * 3.25, -5.5, 0, who + 'coats', { d, t: ['coat', 'blazer', 'jacket'] }); rack(1, s * 3.25, 7.3, 0, who + 'jackets', { d, t: ['jacket'] });
  [['Streetwear', 0], ['Old money', 1], ['Red carpet', 2], ['Soft & sweet', 3], ['Denim', 4]].forEach(([n, c], i) => rack(1, s * 14.52, -6.2 + i * 3.1, -s, n, { edit: c, d }, 1)); }
export const LEN = 1.9;

/** rounded outlines of the four departments (left side; the right is the mirror) and their colours */
export const DEPTS = {
  jewelry: { s: -1, name: 'JEWELRY', c: '#212b4e', trim: '#ead9b8', p: [[-14.4, 4.75], [-3.95, 4.75], [-3.95, 10.4], [-14.4, 10.4]], r: [0.9, 1.5, 0.9, 0.5], t: [-9.2, 8.55] },
  accessories: { s: -1, name: 'ACCESSORIES', c: '#6d4b8d', trim: '#e2c48c', p: [[-14.4, -4.7], [-6.1, -4.7], [-6.1, -0.7], [-4.7, -0.7], [-4.7, 4.55], [-14.4, 4.55]], r: [0.9, 1.3, 0.5, 0.6, 0.9, 0.5], t: [-9.6, -1.75] },
  beauty: { s: 1, name: 'BEAUTY', c: '#d58f98', trim: '#f0c9c2', p: [[14.4, 4.75], [3.95, 4.75], [3.95, 10.4], [14.4, 10.4]], r: [0.9, 1.5, 0.9, 0.5], t: [9.2, 8.55] },
  shoes: { s: 1, name: 'SHOES', c: '#36452a', trim: '#cbb27c', p: [[14.4, -4.7], [6.1, -4.7], [6.1, -0.7], [4.7, -0.7], [4.7, 4.55], [14.4, 4.55]], r: [0.9, 1.3, 0.5, 0.6, 0.9, 0.5], t: [9.6, -1.75] },
};
/** an outline with its corners rounded, as a list of points */
export function rounded(p, r, closed = true, n = 7) {
  const out = [], N = p.length; for (let i = 0; i < N; i++) { const b = p[i], rr = Array.isArray(r) ? r[i] : r; if (!closed && (i === 0 || i === N - 1) || !rr) { out.push(b); continue; } const a = p[(i + N - 1) % N], c = p[(i + 1) % N], u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), k = Math.min(rr, lu / 2, lv / 2); const A = [b[0] + (u[0] / lu) * k, b[1] + (u[1] / lu) * k], C = [b[0] + (v[0] / lv) * k, b[1] + (v[1] / lv) * k]; for (let j = 0; j <= n; j++) { const t = j / n, q = 1 - t; out.push([q * q * A[0] + 2 * q * t * b[0] + t * t * C[0], q * q * A[1] + 2 * q * t * b[1] + t * t * C[1]]); } } return out;
}
export const FITS = both.flatMap((s) => Array.from({ length: 5 }, (_, i) => ({ x: s * (6.4 + i * 1.7), w: 1.7 })));
/** things that throw shade: [x0,y0,z0,x1,y1,z1, r,g,b] */
export function occluders() {
  const B = [], box = (x, y, z, w, h, d, c = [0.7, 0.62, 0.52]) => B.push([x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, ...c]), H = S.hole, f = S.f1, slab = (x0, z0, x1, z1) => B.push([x0, S.c0, z0, x1, f, z1, 0.86, 0.78, 0.68]);
  slab(S.x0, S.z0, S.x1, H[1]); slab(S.x0, H[3], S.x1, S.z1); slab(S.x0, H[1], H[0], H[3]); slab(H[2], H[1], S.x1, H[3]);
  for (const s of both) { B.push([s < 0 ? S.x0 : S.vault, S.c1, S.z0, s < 0 ? -S.vault : S.x1, S.c1 + 0.4, S.z1, 0.86, 0.8, 0.7]); B.push([s < 0 ? S.x0 - 0.3 : S.x1, 0, S.z0, s < 0 ? S.x0 : S.x1 + 0.3, 9, S.z1, 0.75, 0.62, 0.48]); }
  for (const r of RACKS) { const y = r.l * f; if (r.niche) { box(Math.sign(r.x) * 14.85, y, r.z, 0.3, 2.6, 2.4, [0.55, 0.34, 0.2]); box(r.x, y, r.z, 0.7, 0.3, 2.4, [0.5, 0.3, 0.18]); } r.t ? box(r.x, y + 0.6, r.z, 0.34, 0.95, LEN * 0.94, [0.3, 0.27, 0.27]) : box(r.x, y + 0.6, r.z, LEN * 0.94, 0.95, 0.34, [0.3, 0.27, 0.27]); }
  for (const l of [0, f]) for (const q of FITS) { box(q.x, l, -9.7, 0.08, 2.5, 2.4, [0.6, 0.45, 0.32]); box(q.x + q.w / 2, l, S.fit - 0.05, q.w * 0.86, 2.3, 0.06, [0.8, 0.7, 0.56]); }
  for (const s of both) {
    box(s * 9.15, 0, 4.66, 9.4, 1.3, 0.34); box(s * 14.75, 0, 3, 0.4, 2.3, 14.6, [0.8, 0.66, 0.45]); box(s * 10.4, 0, -4.75, 7.6, 1.95, 0.4, [0.8, 0.66, 0.45]); box(s * 3.95, 0, 6.1, 0.34, 1.25, 1.6);
    for (const z of [6.4, 9.3]) box(s * 9.2, 0, z, 3.0, 0.95, 0.75, s < 0 ? [0.7, 0.6, 0.45] : [0.85, 0.6, 0.6]);
    for (let i = 0; i < 9; i++) { const t = i / 8, x = s * (ESC.a[0] + (ESC.b[0] - ESC.a[0]) * t), z = ESC.a[1] + (ESC.b[1] - ESC.a[1]) * t; box(x, Math.max(0, f * t - 0.6), z, 1.2, i ? 0.7 : 0.5, 0.85, [0.35, 0.33, 0.3]); }
  }
  box(-7, 0, 1.2, 1.7, 0.9, 0.8); box(-7.4, 0, 3.0, 2.2, 0.75, 0.8); box(7, 0, 0.6, 2, 0.75, 0.8); box(10.4, 0, 0.6, 2, 0.75, 0.8); box(7, 0, 2.9, 2, 0.75, 0.8); box(10.5, 0, 2.9, 1.8, 0.45, 0.8, [0.45, 0.25, 0.14]); box(3.9, 0, -8.6, 2.3, 1, 0.7);
  return B;
}
export const inHole = (x, z, m = 0) => x > S.hole[0] - m && x < S.hole[2] + m && z > S.hole[1] - m && z < S.hole[3] + m;
/** ceiling lights: x, z, level */
export const LAMPS = []; for (const l of [0, 1]) for (let x = -13.5; x <= 13.6; x += 2.7) for (let z = -9.9; z <= 9.95; z += 2.2) { if (l === 0 && inHole(x, z, 0.5)) continue; if (l === 1 && Math.abs(x) < S.vault + 0.3) continue; LAMPS.push([+x.toFixed(2), +z.toFixed(2), l]); }
/** flat surfaces that carry baked light */
export const SURFS = [0, 1].flatMap((l) => { const y = l ? S.f1 : 0, t = l ? S.c1 : S.c0, h = t - y, w = S.x1 - S.x0, d = S.z1 - S.z0, H = S.hole, hole = [H[0] - S.x0, H[1] - S.z0, H[2] - S.x0, H[3] - S.z0];
  return [
    { id: 'floor' + l, o: [S.x0, y, S.z0], u: [1, 0, 0], v: [0, 0, 1], n: [0, 1, 0], w, h: d, holes: l ? [hole] : [], px: [300, 220] },
    { id: 'ceil' + l, o: [S.x0, t, S.z0], u: [1, 0, 0], v: [0, 0, 1], n: [0, -1, 0], w, h: d, holes: l ? [[-S.vault - S.x0, 0, S.vault - S.x0, d]] : [hole], px: [150, 110] },
    { id: 'back' + l, o: [S.x0, y, S.z0], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1], w, h, holes: [[-2.4 - S.x0, 0, 2.4 - S.x0, l ? 3.7 : 3.9]], px: [240, 32] },
    { id: 'left' + l, o: [S.x0, y, S.z0], u: [0, 0, 1], v: [0, 1, 0], n: [1, 0, 0], w: d, h, px: [176, 32] }, { id: 'right' + l, o: [S.x1, y, S.z0], u: [0, 0, 1], v: [0, 1, 0], n: [-1, 0, 0], w: d, h, px: [176, 32] },
  ]; });
/** where each surface sits in the light picture */
export const SHEET = (() => { const o = {}; let x = 0, y = 0, rh = 0; for (const s of SURFS) { if (x + s.px[0] > 1024) { x = 0; y += rh + 2; rh = 0; } o[s.id] = [x, y, ...s.px]; x += s.px[0] + 2; rh = Math.max(rh, s.px[1]); } return { at: o, w: 1024, h: y + rh }; })();
