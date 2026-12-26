// The ladybug: two lacquered wing cases with rolled edges, a dark collar with cream patches, a round smiling head, club-tipped feelers and stout jointed legs.
// Body units with +z forward (about 19 long); wing cases are grown from their top point, so their rims and spots stay perfectly round.
// Every part must stay under 5000 triangles (critters.js crushes anything bigger, which tears the eye rims).
// uv.x marks the finish for the shader: 3 = eye, 1 = lacquer, 0.5 = matt skin.
import { THREE, S, sdfGeo, merge, paint, xf, ball, torus, tube } from './geo.js';
import { smin, lerp, clamp, TAU } from './util.js';
import { LIN } from './materials.js';
import { grad, settle, mark, eyeOn, socket, rod, jointed, hairs } from './ant.js';

const RED = LIN('#e0140a'), INK = LIN('#352827'), SKIN = LIN('#4b3b33'), CREAM = LIN('#ffdfb4'), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// --- wing cases -----------------------------------------------------------------
const C = [0, -0.2, -1.4], R = [6.4, 7.4, 7.5], GAP = 0.3, LIP = 0.23, CUT = 5 / R[2];
const dome = (x, y, z) => S.ell(Math.max(0, (Math.abs(x) - GAP) / (1 - GAP / R[0])), y, z, ...C, ...R);
// how far down from the top the case reaches in each direction: a straight front edge round the collar, a rim that dips to the back, a soft corner between
const reach = (a) => { const c = Math.cos(a), f = c > CUT ? Math.asin(CUT / c) : Math.PI / 2 + (CUT - c) * 2.5, y = lerp(-2.75, -0.35, 0.5 + 0.5 * c); return smin(f, Math.acos((y - C[1]) / R[1]), 0.3); };
const at = (a, t) => { const p = t * reach(a), q = Math.sin(p), u = q * Math.sin(a), v = Math.cos(p), w = q * Math.cos(a), x = u / R[0], y = v / R[1], z = w / R[2], l = Math.hypot(x, y, z), k = 0.2 * sm(0.93, 1, t) / l; return [GAP + (R[0] - GAP) * u + x * k, C[1] + R[1] * v + y * k, C[2] + R[2] * w + z * k]; };
function wingCase(side, nx, ny, lips, inner) {
  // columns are spaced evenly along the rim
  const fine = Array.from({ length: 301 }, (_, i) => at(i / 300 * Math.PI, 1)), arc = [0]; for (let i = 1; i <= 300; i++) arc.push(arc[i - 1] + Math.hypot(...fine[i].map((v, k) => v - fine[i - 1][k])));
  const ang = Array.from({ length: nx + 1 }, (_, i) => { const want = arc[300] * i / nx; let k = 0; while (k < 299 && arc[k + 1] < want) k++; return Math.min(1, (k + (want - arc[k]) / (arc[k + 1] - arc[k] || 1)) / 300) * Math.PI; });
  const P = [at(0, 0)], I = [], id = (i, j) => (j ? 1 + (j - 1) * (nx + 1) + i : 0); for (let j = 1; j <= ny; j++) for (let i = 0; i <= nx; i++) P.push(at(ang[i], j / ny));
  for (let i = 0; i < nx; i++) { I.push(0, id(i, 1), id(i + 1, 1)); for (let j = 1; j < ny; j++) { const a = id(i, j), b = id(i + 1, j), c = id(i, j + 1), d = id(i + 1, j + 1); I.push(a, c, b, b, c, d); } }
  const skinN = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setIndex(I); g.computeVertexNormals(); return g.attributes.normal; }, N0 = skinN(), n0 = P.length, N = (k) => [N0.getX(k), N0.getY(k), N0.getZ(k)], K = P.map(() => RED), unit = (v, n) => { const d = v[0] * n[0] + v[1] * n[1] + v[2] * n[2], w = v.map((q, i) => q - n[i] * d), l = Math.hypot(...w) || 1; return w.map((q) => q / l); };
  // walk round the open edge and roll it under
  const loop = [[0, -1]]; for (let j = 1; j <= ny; j++) loop.push([id(0, j), j === ny ? 2 : -1]); for (let i = 1; i < nx; i++) loop.push([id(i, ny), 1]); for (let j = ny; j >= 1; j--) loop.push([id(nx, j), j === ny ? 2 : -1]);
  const outs = loop.map(([k, w]) => { const n = N(k), s = unit([-1, 0, 0], n); if (w === -1) return s; const q = P[k - nx - 1] || P[0], r = unit(P[k].map((v, i) => v - q[i]), n); return w === 1 ? r : unit(r.map((v, i) => v + s[i]), n); });
  let ring = loop.map(([k]) => k); const M = loop.length, roll = (k, a) => { const [v] = loop[k], n = N(v), s = Math.sin(a) * LIP, c = (1 - Math.cos(a)) * LIP; return P[v].map((q, i) => q + outs[k][i] * s - n[i] * c); };
  for (let q = 1; q <= lips; q++) { const a = q / lips * Math.PI, next = loop.map((_, k) => { P.push(roll(k, a)); K.push(mul(RED, lerp(1, 0.3, sm(0.35, 1, q / lips)))); return P.length - 1; }); for (let k = 0; k < M; k++) { const e = (k + 1) % M; I.push(ring[k], next[k], ring[e], ring[e], next[k], next[e]); } ring = next; }
  if (inner) { const o = P.length; for (let k = 0; k < n0; k++) { const n = N(k); P.push(P[k].map((v, i) => v - n[i] * LIP * 2)); K.push([0.1, 0.02, 0.014]); } const m = 3 * (nx + nx * (ny - 1) * 2); for (let k = 0; k < m; k += 3) I.push(o + I[k], o + I[k + 2], o + I[k + 1]); }
  if (side < 0) { for (const p of P) p[0] = -p[0]; for (let k = 0; k < I.length; k += 3) [I[k], I[k + 1]] = [I[k + 1], I[k]]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K.flat(), 3)); g.setIndex(I); g.computeVertexNormals(); return mark(g, 1);
}
// a painted patch that hugs the surface it lies on
function patch(f, p, rx, ry, off, rings, segs, c, u, turn = 0) {
  const m = eyeOn(f, p).elements, P = [], N = [], I = [], X = [m[0], m[1], m[2]], Y = [m[4], m[5], m[6]], O = [m[12], m[13], m[14]], add = (a, b) => { const x = a * Math.cos(turn) - b * Math.sin(turn), y = a * Math.sin(turn) + b * Math.cos(turn), q = settle(f, O.map((v, i) => v + X[i] * x + Y[i] * y), off); P.push(...q); N.push(...grad(f, ...q, 0.1)); }; add(0, 0);
  for (let r = 1; r <= rings; r++) for (let s = 0; s < segs; s++) { const a = s / segs * TAU; add(Math.cos(a) * rx * r / rings, Math.sin(a) * ry * r / rings); }
  for (let s = 0; s < segs; s++) { const e = (s + 1) % segs; I.push(0, 1 + s, 1 + e); for (let r = 0; r < rings - 1; r++) { const a = 1 + r * segs + s, b = 1 + r * segs + e; I.push(a, a + segs, b, b, a + segs, b + segs); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return mark(paint(g, '#ffffff', () => c), u);
}
const SPOTS = [[2.7, 6, 1.1, 1.6], [6.1, 2.1, 0.7, 1.7], [4.5, 4.2, -5, 1.55], [5, 0.4, -6, 1.25]];
const wing = (side, q) => { const [nx, ny, l, rg, sg, off] = [[16, 5, 1, 1, 9, 0.09], [26, 9, 2, 2, 16, 0.05], [40, 15, 4, 4, 32, 0.024]][q]; return merge([wingCase(side, nx, ny, l, q), ...SPOTS.map(([x, y, z, r]) => patch(dome, [side * x, y, z], r, r, off, rg, sg, INK, 1))]); };

// --- belly and collar --------------------------------------------------------------
const collar = (x, y, z) => S.ell(x, y, z, 0, 0.4, 4.1, 4.6, 4.45, 2.95);
function belly(rows, segs) { // overlapping plates, each one bulging a little before it tucks under the next
  const P = [], K = [], I = [], z0 = 6.6, z1 = -8.1, L = 8, n = L * rows; for (let i = 0; i <= n; i++) { const t = i / n, z = lerp(z0, z1, t), k = i % rows / rows, e = 1 - Math.pow((z + 0.75) / 7.4, 2), r = Math.sqrt(Math.max(0, e)), b = 1 + 0.045 * Math.sin(Math.PI * Math.pow(k, 0.6)) - (k ? 0 : 0.02); for (let j = 0; j < segs; j++) { const a = j / segs * TAU, x = Math.sin(a) * 5.35 * r * b, y = -0.2 + Math.cos(a) * 2.95 * r * b; P.push(x, y, z + 0.35 * Math.cos(a)); K.push(...mul(SKIN, (k ? 1 : 0.45) * lerp(0.95, 0.4, sm(-2.4, 0.2, y)))); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < segs; j++) { const a = i * segs + j, b = i * segs + (j + 1) % segs; I.push(a, b, a + segs, b, b + segs, a + segs); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals(); return mark(g, 0.5);
}
const body = (q) => { const [a, b, u, v, rg, sg, off] = [[1, 10, 10, 7, 1, 8, 0.09], [2, 16, 18, 12, 2, 14, 0.05], [4, 30, 32, 20, 4, 32, 0.022]][q]; return merge([belly(a, b), mark(paint(xf(ball(1, u, v), [0, 0.4, 4.1], [0, 0, 0], [4.6, 4.45, 2.95]), '#ffffff', (x, y, z) => mul(SKIN, lerp(0.35, 1, sm(3.2, 4.5, z)) * lerp(0.7, 1, sm(-3, 0, y)))), 0.5), patch(collar, [0, 4.3, 5.2], 1.35, 0.7, off, rg, sg, CREAM, 0.5), ...[-1, 1].map((s) => patch(collar, [s * 3.9, 0, 5.7], 1.3, 2.05, off, rg, sg, CREAM, 0.5, s * 0.12))]); };

// --- head, measured from the neck ------------------------------------------------------
const HEAD = (x, y, z) => smin(S.ell(x, y, z, 0, 0.12, 2, 3, 2.9, 2.75), S.ell(x, y, z, 0, -0.7, 2.85, 2.3, 1.95, 2.3), 0.5), EW = 1.24, EH = 1.5;
const tone = (x, y, z) => mul(SKIN, lerp(0.45, 1, sm(-0.4, 1.4, z)) * lerp(0.72, 1, sm(-2.6, -0.4, y)));
const smile = (u) => -0.86 + 0.42 * u * u; // height of the lip line, corner to corner
function mouth(nu, nv, w, top, c, off) { const P = [], N = [], K = [], I = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = lerp(-1, 1, i / nu) * w, d = 0.86 * Math.pow(Math.max(0, 1 - u * u / (0.92 * 0.92)), 0.55), v = lerp(top(u), 1, j / nv), q = settle(HEAD, [u * 1.12, smile(u) - d * v, 4.6], off); P.push(...q); N.push(...grad(HEAD, ...q, 0.1)); K.push(...c(u, v)); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return mark(g, 0.5); }
export const ladyHead = (q) => {
  const E = [-1, 1].map((s) => eyeOn(HEAD, [s * 2, 0.66, 3.85])), L = [mark(sdfGeo(HEAD, [-3.5, -3.4, -1.3], [3.5, 3.5, 5.8], [0.95, 0.6, 0.43][q], { col: tone }), 0.5)];
  for (const m of E) { L.push(mark(paint(ball(1, [8, 14, 24][q], [6, 9, 14][q]), '#050506').scale(EW, EH, 0.66).applyMatrix4(m), 3)); if (q === 2) L.push(mark(socket(m, HEAD, EW, EH, tone), 0.5)); }
  if (q) { const f = q > 1; L.push(mouth(f ? 26 : 10, f ? 4 : 2, 0.92, () => 0, (u, v) => [0.075 - 0.04 * v, 0.012, 0.01], f ? 0.02 : 0.05)); L.push(mouth(f ? 18 : 8, f ? 4 : 2, 0.66, (u) => 0.46 + 0.54 * Math.pow(Math.abs(u) / 0.66, 2.4), (u, v) => mul([0.78, 0.12, 0.075], 0.7 + 0.4 * v - 0.18 * Math.exp(-u * u * 90)), f ? 0.035 : 0.07));
    L.push(mark(paint(tube([-1.12, -1, -0.8, -0.5, 0, 0.5, 0.8, 1, 1.12].map((u, i) => settle(HEAD, [u * 1.1, smile(u) + (i % 8 ? 0 : 0.1), 4.5], 0.01)), 0.075, f ? 28 : 12, f ? 5 : 3, (t) => 0.4 + 0.6 * Math.min(1, Math.sin(Math.PI * t) * 5)), '#ffffff', () => mul(SKIN, 0.4)), 0.5)); }
  return merge(L);
};

// --- feelers and legs --------------------------------------------------------------
const TIP = [0, 2.75, 1.35];
export const LADYFEEL = { at: [0.85, 2.62, 3.1], tilt: 0.18, splay: 0.3, end: TIP };
const brown = (g, k = 1) => { const c = g.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * SKIN[0] * k, c.getY(i) * SKIN[1] * k, c.getZ(i) * SKIN[2] * k); return mark(g, 0.5); };
export const ladyFeelers = () => {
  const s = [[0, -0.1, 0], [0, 0.9, 0.05], [0, 1.95, 0.45], TIP], f = [[0, 0, 0], [0, 0.55, 0.6], [0, 0.95, 1.3], [0, 1.12, 1.9]], HI = [[0, 0.82], [0.12, 1], [0.5, 0.98], [0.88, 1.04], [1, 0.84]], club = (a, b) => brown(paint(xf(ball(1, a, b), [0, 1.14, 2.45], [0.12, 0, 0], [0.42, 0.44, 0.74]), '#ffffff', (x, y, z) => lerp(0.7, 1.05, sm(1.7, 2.2, z))));
  const n1 = merge([brown(jointed(s, [0, 1], (t) => 0.21 - 0.03 * Math.sin(Math.PI * t), 10, [[0, 1], [0.15, 1], [0.3, 1], [0.45, 1], [0.6, 1], [0.75, 1], [0.92, 1.05], [1, 0.8]])), brown(paint(xf(torus(0.24, 0.1, 6, 14), [0, 0.02, 0], [Math.PI / 2, 0, 0]), '#ffffff', () => 0.8))]), n2 = merge([brown(jointed(f, [0, 0.46, 0.94], (t) => 0.23 + 0.05 * t, 10, HI)), club(16, 11)]);
  n1.userData.lo = brown(jointed(s, [0, 0.5, 1], () => 0.21, 4, [[0, 1], [1, 1]])); n2.userData.lo = merge([brown(jointed(f, [0, 1], () => 0.25, 4, [[0, 1], [1, 1]])), club(6, 4)]); return { n1, n2 };
};
export const ladyLegs = () => { const b = (g) => { brown(g); brown(g.userData.lo); return g; }, foot = (n, m) => brown(merge([paint(xf(ball(1, n, m), [0, 0.34, 0.12], [0.1, 0, 0], [0.56, 0.42, 0.62]), '#ffffff'), ...[-1, 1].map((s) => paint(xf(ball(1, n, m), [s * 0.38, 0.32, 0.92], [0.12, s * 0.28, 0], [0.38, 0.35, 0.62]), '#ffffff'))])), ft = foot(14, 9); ft.userData.lo = foot(6, 4); return {
  l1: b(rod([[0.001, -0.2], [0.13, -0.17], [0.215, -0.06], [0.23, 0.05], [0.2, 0.15], [0.168, 0.19], [0.166, 0.215], [0.182, 0.25], [0.19, 0.5], [0.208, 0.78], [0.222, 0.9], [0.216, 0.955], [0.185, 0.985], [0.12, 0.995], [0.001, 1]], [[0.001, -0.18], [0.22, 0], [0.18, 0.2], [0.215, 0.9], [0.001, 1]])),
  l2: b(rod([[0.001, -0.06], [0.13, -0.05], [0.158, 0.02], [0.156, 0.09], [0.16, 0.4], [0.172, 0.7], [0.188, 0.86], [0.186, 0.93], [0.16, 0.975], [0.1, 0.99], [0.001, 1]], [[0.001, -0.05], [0.155, 0.05], [0.185, 0.88], [0.001, 1]])),
  l3: b(rod([[0.001, -0.1], [0.34, -0.05], [0.42, 0.15], [0.42, 0.7], [0.3, 0.95], [0.001, 1.02]], [[0.001, 0], [0.4, 0.2], [0.4, 0.8], [0.001, 1]])), foot: ft }; };
const lod = (f) => ({ hi: f(2), lo: Object.assign(f(1), {}), far: f(0) }), pair = (f) => { const q = lod(f); q.lo.userData.lo = q.far; q.hi.userData.lo = q.far; return q; };
export const ladyParts = () => ({ head: pair(ladyHead), body: pair(body), sL: pair((q) => wing(-1, q)), sR: pair((q) => wing(1, q)) });
export const ladyHair = () => { const c = [0, 1, -1.4], up = (x, y, z) => y > -0.8 && z < 3.2; return { hairL: hairs(dome, c, 420, 0.34, 21, (x, y, z) => x < -0.5 && up(x, y, z), 11), hairR: hairs(dome, c, 420, 0.34, 22, (x, y, z) => x > 0.5 && up(x, y, z), 11), hairH: hairs(HEAD, [0, 0, 2], 200, 0.22, 23, (x, y, z) => y > -0.4 && Math.hypot(Math.abs(x) - 1.9, y - 0.6, z - 3.7) > 1.7, 5) }; };
