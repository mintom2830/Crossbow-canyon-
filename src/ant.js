// The ant: a big seamed abdomen, a domed back, a tilted egg of a head with bright eyes, bell-shaped shins and hooked feet.
// Keep every part under 5000 triangles: the pools in critters.js crush anything bigger, which tears the eye sockets.
// Everything is measured in ant units (an ant is about 17 long) with +z forward. uv.x marks special skin: 3 = eye, -1 = abdomen (its seams are drawn by the shader).
import { THREE, sdfGeo, S, merge, paint, xf, ball, lathe, torus, tube } from './geo.js';
import { smin, lerp, clamp, rng, TAU } from './util.js';

const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
export const grad = (f, x, y, z, e = 0.02) => { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
export const settle = (f, p, off = 0) => { let [x, y, z] = p; for (let i = 0; i < 8; i++) { const g = grad(f, x, y, z), d = (f(x, y, z) - off) * 0.9; x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; } return [x, y, z]; };
export const mark = (g, u) => { const a = g.attributes.uv || new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2); for (let i = 0; i < a.count; i++) a.setXY(i, u, 0.5); g.setAttribute('uv', a); return g; };

// --- shapes ----------------------------------------------------------------------
// head, measured from the neck
const HC = [0, 0.7, 1.45], HS = [0, -0.72, 2.7];
const head = (x, y, z) => { let d = S.cap(x * 0.95, y, z, ...HC, ...HS, 2.08, 1.56); d = smin(d, S.ell(x, y, z, 0, 0.05, -0.15, 0.75, 0.75, 0.7), 0.35); return d; };
export const eyeOn = (f, at) => { const p = settle(f, at), n = grad(f, ...p, 0.3), w = V(n), u = new THREE.Vector3(0, 1, -0.3).addScaledVector(w, -(w.y - 0.3 * w.z)).normalize(), r = new THREE.Vector3().crossVectors(u, w); return new THREE.Matrix4().makeBasis(r, u, w).setPosition(p[0] - n[0] * 0.1, p[1] - n[1] * 0.1, p[2] - n[2] * 0.1); };
const EYE = (s) => eyeOn(head, [s * 1.62, 0.5, 2.42]);
const EW = 0.8, EH = 1.1, ED = 0.46;
// thorax: a domed shell with a wavy lower edge over a tucked-in underside, then the two waist beads
const rim = (z) => -0.12 + 0.62 * Math.exp(-Math.pow((z - 0.85) / 0.62, 2)) - 0.35 * clamp(z - 1.2, 0, 1);
const body = (x, y, z) => {
  let shell = S.ell(x, y, z, 0, 0.72, 0.1, 1.72, 1.7, 1.98); shell = smin(shell, S.ell(x, y, z, 0, 0.42, 1.75, 1.0, 0.88, 0.8), 0.4); { const c = rim(z) - y, k = 0.2, h = Math.max(k - Math.abs(shell - c), 0) / k; shell = Math.max(shell, c) + h * h * k * 0.25; }
  let low = S.ell(x, y, z, 0, -0.5, 0.35, 1.0, 1.25, 1.55); low = smin(low, S.ell(x, y, z, 0, -1.15, -1.0, 0.95, 0.95, 0.95), 0.25); const q = Math.abs(x);
  low = smin(low, S.ell(q, y, z, 0.78, -0.12, -1.22, 0.56, 0.86, 0.52), 0.08);
  for (const c of COXA) low = smin(low, S.cap(q, y, z, 0.75, -0.85, c, 1.3, -1.6, c, 0.52, 0.42), 0.12);
  return Math.min(smin(shell, low, 0.06), smin(S.ell(x, y, z, 0, 0.12, -2.12, 0.84, 1.22, 0.5), S.ell(x, y, z, 0, -0.2, -2.3, 0.55, 0.5, 0.75), 0.2));
};
export const COXA = [0.95, -0.15, -1.2];
// abdomen, measured from the waist
const gas = (x, y, z) => S.ell(x, y, z, 0, 0.18, -3.3, 3.35, 3.3, 3.62 + clamp(z + 3.3, -4, 4) * 0.05);

const shade = (k, warm = 0) => [k * (1 + warm * 0.12), k * (1 + warm * 0.7), k * (1 + warm * 0.4)];
const low = (y, a, b) => clamp((y - a) / (b - a), 0, 1);

const skin = (x, y, z) => shade(0.86 + 0.16 * low(y, -2, 1.5), 0.55 * (1 - low(y, -1.8, 0.4)));
// a smooth lid from the edge of the eye down onto the head, so the two never cut into each other
export function socket(m, f = head, w = EW, h = EH, tone = skin) {
  const n = 48, rows = [[0.985, 0, 0.3], [1.03, 0.1, 0.42], [1.09, 0.3, 0.72], [1.19, 0.72, 0.92], [1.34, 1, 1], [1.5, 1.12, 1]], P = [], N = [], C = [], I = [], p = new THREE.Vector3(), o = new THREE.Vector3(), z = new THREE.Vector3().setFromMatrixColumn(m, 2);
  rows.forEach(([r, k, c], i) => { for (let j = 0; j < n; j++) { const a = j / n * TAU; p.set(Math.cos(a) * w * r, Math.sin(a) * h * r, 0.06).applyMatrix4(m); o.copy(p); for (let q = 0; q < 24; q++) o.addScaledVector(z, -f(o.x, o.y, o.z) * 0.8); p.lerp(o, Math.min(k, 1)); const g = grad(f, p.x, p.y, p.z), lift = i === 5 ? -0.09 : i === 4 ? 0.012 : 0.02; P.push(p.x + g[0] * lift, p.y + g[1] * lift, p.z + g[2] * lift); N.push(...g); const t = tone(p.x, p.y, p.z); C.push(t[0] * c, t[1] * c, t[2] * c); } });
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const v = g.attributes.normal, s = v.getX(4 * n) * N[12 * n] + v.getY(4 * n) * N[12 * n + 1] + v.getZ(4 * n) * N[12 * n + 2] < 0; if (s) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.setIndex(I); g.computeVertexNormals(); } for (let i = 4 * n; i < 6 * n; i++) v.setXYZ(i, N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return merge([g]);
}

export function antHead(cell, fine) {
  const L = [], I = [-1, 1].map((s) => EYE(s)), J = I.map((m) => m.clone().invert()), p = new THREE.Vector3();
  L.push(sdfGeo(head, [-2.3, -2.6, -1.1], [2.3, 3, 5.1], cell, { col: (x, y, z) => { const c = skin(x, y, z); let k = 1; for (const m of J) { p.set(x, y, z).applyMatrix4(m); const e = Math.hypot(p.x / EW, p.y / EH); if (e < 1.35 && p.z > -1.2) k = lerp(0.5, 1, clamp((e - 1.0) / 0.2, 0, 1)); } return c.map((v) => v * k); } }));
  for (const m of I) { L.push(mark(paint(ball(1, fine ? 22 : 12, fine ? 14 : 8), '#050506').scale(EW, EH, ED).applyMatrix4(m), 3)); if (fine) L.push(socket(m)); }
  // the smile, drawn along the skin, and two small dark jaws below it
  const smile = [[1.42, -0.92, 2.95], [1.42, -1.22, 2.98], [1.2, -1.66, 3.4], [0.66, -1.86, 3.9], [0, -1.92, 4.1], [-0.66, -1.86, 3.9], [-1.2, -1.66, 3.4], [-1.42, -1.22, 2.98], [-1.42, -0.92, 2.95]].map((q) => settle(head, q, 0.0)); L.push(paint(tube(smile, 0.06, fine ? 36 : 14, fine ? 5 : 3, (t) => 0.55 + 0.45 * Math.min(1, Math.sin(Math.PI * t) * 6)), '#5a4038'));
  for (const s of [-1, 1]) L.push(paint(tube([[s * 0.46, -1.75, 3.55], [s * 0.6, -2.08, 3.82], [s * 0.44, -2.34, 4.04], [s * 0.16, -2.42, 4.18]], 0.25, fine ? 8 : 4, fine ? 6 : 3, (t) => 1 - t * 0.85), '#8a6a5a', () => 0.55));
  return merge(L);
}
export const antBody = (cell) => merge([sdfGeo(body, [-2.1, -2.4, -3.3], [2.1, 2.7, 2.9], cell, { col: (x, y, z) => { const e = clamp(Math.abs(rim(z) - 0.1 - y) / 0.16, 0, 1); return shade((0.68 + 0.34 * low(y, -2, 1.2)) * (z > -1.6 && z < 1.7 && Math.abs(x) > 0.5 ? lerp(0.45, 1, e) : 1) * (z < -1.45 && z > -1.75 ? 0.6 : 1), 0.25); } })]);
export const antGas = (cell) => merge([mark(sdfGeo(gas, [-3.8, -3.6, -7.4], [3.8, 3.9, 0.8], cell, { col: (x, y, z) => shade((0.78 + 0.24 * low(y, -3, 2)) * lerp(0.62, 1, clamp((-z - 0.05) / 0.7, 0, 1)), 0.15) }), -1)]);

// --- legs and feelers ---------------------------------------------------------------
// Leg rods run from y 0 to 1 and are as thick as they are long, so radii are fractions of the length.
const spin = (pts, n) => { const g = lathe(pts, n), r = Math.max(...pts.map((p) => p[0])); return paint(g, '#ffffff', (x, y, z) => 0.62 + 0.4 * Math.min(1, Math.hypot(x, z) / r + 0.12)); };
export const rod = (pts, lo) => { const g = spin(pts, 11); g.userData.lo = spin(lo, 6); return g; };
export const antLegs = () => ({
  l1: rod([[0.001, -0.12], [0.1, -0.09], [0.158, 0.02], [0.168, 0.12], [0.148, 0.24], [0.118, 0.29], [0.116, 0.31], [0.15, 0.35], [0.172, 0.48], [0.162, 0.66], [0.128, 0.88], [0.122, 0.96], [0.085, 1.04], [0.001, 1.07]], [[0.001, -0.1], [0.16, 0.1], [0.165, 0.5], [0.12, 0.95], [0.001, 1.05]]),
  l2: rod([[0.001, -0.04], [0.046, -0.028], [0.068, 0.01], [0.072, 0.05], [0.066, 0.075], [0.076, 0.13], [0.1, 0.3], [0.12, 0.48], [0.124, 0.57], [0.114, 0.615], [0.094, 0.632], [0.066, 0.636], [0.062, 0.66], [0.06, 0.8], [0.064, 0.92], [0.076, 0.955], [0.078, 0.985], [0.064, 1.005], [0.001, 1.015]], [[0.001, -0.03], [0.07, 0.05], [0.122, 0.55], [0.064, 0.64], [0.066, 1], [0.001, 1.01]]),
  l3: rod([[0.001, -0.04], [0.16, -0.03], [0.195, 0.03], [0.185, 0.5], [0.195, 0.8], [0.235, 0.9], [0.23, 1.0], [0.001, 1.06]], [[0.001, 0], [0.19, 0.02], [0.21, 1], [0.001, 1.03]]),
  foot: (() => { const mk = (n, m) => merge([paint(xf(ball(1, n, m), [0, 0.06, 0.12], [0.12, 0, 0], [0.38, 0.32, 0.54]), '#ffffff'), ...[-1, 1].map((s) => paint(tube([[s * 0.13, 0.08, 0.36], [s * 0.2, 0.2, 0.72], [s * 0.21, 0.06, 1.08], [s * 0.17, -0.24, 1.24]], 0.17, n > 8 ? 7 : 3, n > 8 ? 6 : 3, (t) => 1.05 - t * 0.85), '#ffffff', (x, y, z) => (z > 0.9 ? 0.72 : 1)))]); const g = mk(10, 7); g.userData.lo = mk(6, 4); return g; })(),
});
// a jointed feeler bent in the yz plane: every segment has softly rounded shoulders
export function jointed(pts, cuts, rad, sides, knots) {
  const c = new THREE.CatmullRomCurve3(pts.map(V)), P = [], N = [], C = [], I = [], a = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3(), R = []; for (let i = 0; i < cuts.length - 1; i++) { const A = cuts[i], B = cuts[i + 1], end = i === cuts.length - 2; for (const [k, q] of knots) R.push([lerp(A, B, k), rad(lerp(A, B, k)) * (end && k > 0.5 ? Math.sqrt(Math.max(0.0001, 1 - Math.pow((k - 0.5) / 0.5, 4))) : q), q]); }
  R.forEach(([u, r, q]) => { c.getPointAt(Math.min(1, u), a); c.getTangentAt(Math.min(1, u), t); n.set(0, -t.z, t.y); for (let j = 0; j < sides; j++) { const h = j / sides * TAU, x = Math.cos(h), y = Math.sin(h); P.push(a.x + x * r, a.y + n.y * y * r, a.z + n.z * y * r); N.push(x, n.y * y, n.z * y); C.push(...Array(3).fill(q < 0.9 ? 0.55 : 1)); } });
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < sides; j++) { const p = i * sides + j, q = i * sides + (j + 1) % sides, u = p + sides, v = q + sides; I.push(p, u, q, q, u, v); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return merge([g]);
}
const HI = [[0, 0.8], [0.1, 0.98], [0.5, 1], [0.9, 1.03], [1, 0.8]], LO = [[0, 1], [1, 1]];
export const SCAPE = 3.05, FEEL = { at: [0.95, 2.1, 2.3], tilt: 0.68, splay: 0.2 };
export const antFeelers = () => {
  const s = [[0, 0, 0], [0, 1, 0.1], [0, 2.1, 0.1], [0, SCAPE, -0.04]], f = [[0, 0, 0], [0, 0.12, 0.7], [0, -0.3, 1.7], [0, -1.35, 2.75], [0, -2.6, 3.4], [0, -3.7, 3.7]], even = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 1];
  const n1 = merge([jointed(s, [0, 0.42, 0.84, 1], (t) => 0.205 + 0.03 * t, 8, HI), paint(xf(torus(0.21, 0.09, 5, 12), [0, 0.03, 0], [Math.PI / 2, 0, 0]), '#cfc6c0')]), n2 = jointed(f, even, (t) => 0.2 + 0.035 * t, 8, HI); n1.userData.lo = jointed(s, [0, 0.5, 1], () => 0.21, 4, LO); n2.userData.lo = jointed(f, [0, 0.3, 0.6, 1], () => 0.21, 4, LO); return { n1, n2 };
};

// --- fine golden hairs, only drawn close up -----------------------------------------------
export function hairs(f, c, n, len, seed, keep, from = 7) {
  const r = rng(seed), P = [], N = [], C = []; for (let i = 0, tries = 0; i < n && tries < n * 9; tries++) {
    const h = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - h * h), d = [Math.cos(a) * q, h, Math.sin(a) * q]; let k = from, x, y, z; for (let j = 0; j < 40; j++) { x = c[0] + d[0] * k; y = c[1] + d[1] * k; z = c[2] + d[2] * k; const e = f(x, y, z); if (e < 0.01) break; k -= e * 0.8; } if (k < 0.2 || !keep(x, y, z)) continue; i++;
    const g = grad(f, x, y, z), l = len * (0.6 + r() * 0.8), w = 0.008 + r() * 0.006, b = V([g[1], g[2], g[0]]).cross(V(g)).normalize(), tx = g[0] * l + (r() - 0.5) * l * 0.5, ty = g[1] * l + 0.22 * l, tz = g[2] * l - 0.42 * l; P.push(x + b.x * w, y + b.y * w, z + b.z * w, x - b.x * w, y - b.y * w, z - b.z * w, x + tx, y + ty, z + tz); for (let j = 0; j < 3; j++) N.push(...g); C.push(0.85, 0.3, 0.06, 0.85, 0.3, 0.06, 1, 0.66, 0.24);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return merge([g]);
}
export const antHair = () => ({ hairH: hairs(head, HC, 420, 0.3, 5, (x, y, z) => { const e = Math.hypot(Math.abs(x) - 1.7, (y - 0.42) * 0.8, z - 2.5); return e > 1.05 && y > -1.6; }), hairB: hairs(body, [0, 0.4, 0.1], 260, 0.3, 6, (x, y) => y > 0), hairG: hairs(gas, [0, 0.18, -3.3], 760, 0.34, 7, (x, y, z) => z < -0.5) });
export const antShinHair = () => { const r = rng(8), P = [], N = [], C = []; for (let i = 0; i < 34; i++) { const t = 0.1 + r() * 0.5, a = r() * TAU, R = 0.07 + 0.052 * Math.min(1, t / 0.5), c = Math.cos(a), s = Math.sin(a), l = 0.045 * (0.6 + r() * 0.7), w = 0.0022; P.push(c * R - s * w, t, s * R + c * w, c * R + s * w, t, s * R - c * w, c * (R + l), t + l * 0.7, s * (R + l)); for (let j = 0; j < 3; j++) N.push(c, 0, s); C.push(0.85, 0.3, 0.06, 0.85, 0.3, 0.06, 1, 0.66, 0.24); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return merge([g]); };
