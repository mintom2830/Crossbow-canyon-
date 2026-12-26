// The Tiny's body, sculpted piece by piece: big swept hair, freckles, a yellow T-shirt, brown shorts, bare hands and feet.
// Every piece carries its finish in uv.x (the whole part picks the finish, the fraction runs across a strip) and a length or radius in uv.y; see `tiny` in materials.js.
import { THREE, S, sdfGeo, merge, ball, tube } from './geo.js';
import { smin, smax, lerp, clamp, smooth, rng, TAU } from './util.js';
import { LIN } from './materials.js';
import { grad, settle } from './ant.js';

export const HIP = 0.7, LEG = 0.28, ARM = 0.205, FORE = 0.215, SHX = 0.15, SHY = 0.308, NECK = 0.323; // hip height, thigh and shin, upper arm and forearm, shoulder, neck
const SKIN = 0, KNIT = 1, TWILL = 5, HAIR = 8, EYE = 10, RIB = 11, PLAIN = 12, SOLE = 13, BOOT = 14, GILT = 15, SHELL = 16, STRAW = 17, GLOSS = 18; // polished brass, the shimmer of a beetle's wing, plaited straw, wet rubber and polished leather
const col = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, LIN(v)]));
export const C = col({ skin: '#e9855a', blush: '#e0603a', nail: '#e68d62', hair: '#533529', brow: '#33190f', lash: '#1c0c07', coat: '#da7f09', short: '#64432f', boot: '#5f9a2a', sole: '#7d5437', gold: '#dfa93e', thread: '#e6bd72' });
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k], mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], V = (a) => new THREE.Vector3(...a);
const tag = (g, id, y = 0.5) => { const n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = id + 0.5; a[i * 2 + 1] = y; } g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); return g; };
const dye = (g, c, id, y) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), p = g.attributes.position; for (let i = 0; i < n; i++) a.set(typeof c === 'function' ? c(p.getX(i), p.getY(i), p.getZ(i)) : c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return tag(g, id, y); };
const lump = (f, a, b, cell, c, id, y) => tag(sdfGeo(f, a, b, cell, { col: c }), id, y);
const rod = (pts, r, seg, sides, c, id, y, tp) => dye(tube(pts, r, seg, sides, tp), c, id, y);
const at = (o, x, y, z) => o.applyMatrix4(new THREE.Matrix4().makeTranslation(x, y, z));
// how much each of n joints pulls on every corner, for skin that bends smoothly
const weigh = (g, n, f) => { const p = g.attributes.position, wt = new Float32Array(p.count * n); for (let i = 0; i < p.count; i++) wt.set(f(p.getX(i), p.getY(i), p.getZ(i)), i * n); g.userData.sk = { n, wt }; return g; };

// a smooth sheet from a function of two numbers. uv(u, v) gives the place across (0..1) and along
// which way is out is worked out from the shape itself, unless told
function sheet(nu, nv, f, { id, c, uv = (u, v) => [u, v], flip, end = 0.996 }) {
  const P = [], N = [], K = [], T = [], I = [], e = 1.5e-3, a = new THREE.Vector3(), b = new THREE.Vector3();
  if (flip === undefined) { const Q = [], m = [0, 0, 0]; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv); Q.push(p); for (let k = 0; k < 3; k++) m[k] += p[k] / ((nu + 1) * (nv + 1)); } let vol = 0; const d = (p, q, r) => { const [ax, ay, az] = p.map((x, k) => x - m[k]), [bx, by, bz] = q.map((x, k) => x - m[k]), [cx, cy, cz] = r.map((x, k) => x - m[k]); vol += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx); }; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i, l = k + nu + 1; d(Q[k], Q[k + 1], Q[l]); d(Q[k + 1], Q[l + 1], Q[l]); } flip = vol < 0; }
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = f(u, v), v2 = clamp(v, 0.004, end), p1 = f(u + e, v2), p0 = f(u - e, v2), q1 = f(u, v2 + e), q0 = f(u, v2 - e); a.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]).cross(b.set(q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2])).normalize(); if (flip) a.negate();
    P.push(...p); N.push(a.x, a.y, a.z); K.push(...(typeof c === 'function' ? c(u, v, p) : c)); const t = uv(u, v, p); T.push(id + 0.04 + 0.92 * clamp(t[0], 0, 1), t[1]);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i, l = k + nu + 1; if (flip) I.push(k, l, k + 1, k + 1, l, l + 1); else I.push(k, k + 1, l, k + 1, l + 1, l); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g;
}
const curve = (pts, loop = false) => { const c = new THREE.CatmullRomCurve3(pts.map(V), loop), p = new THREE.Vector3(), t = new THREE.Vector3(); c.arcLengthDivisions = 40; return (k) => { const q = loop ? ((k % 1) + 1) % 1 : clamp(k, 0, 1); c.getPoint(q, p); c.getTangent(q, t); return [p, t]; }; };
const lay = (f, at, off = 0, e = 0.02) => { const p = settle(f, at, off), w = V(grad(f, ...p, e)), u = new THREE.Vector3(0, 1, 0).addScaledVector(w, -w.y); if (u.lengthSq() < 0.01) u.set(0, 0, 1).addScaledVector(w, -w.z); u.normalize(); return new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(u, w), u, w).setPosition(...p); };

// --- head, measured from the base of the neck. px() turns a spot in the reference drawing into a place on the head -------
const px = (x, y, z) => [(507 - x) / 811, (1442 - y) / 811 - 1.115, z];
const HY = 0.318, EX = 0.0825; // where the eyes sit
const skull = (x, y, z) => {
  const ax = Math.abs(x); let d = S.ell(x, y, z, 0, 0.356, -0.018, 0.158, 0.182, 0.17); d = smin(d, S.ell(x, y, z, 0, 0.243, 0.026, 0.139, 0.108, 0.13), 0.07); d = smin(d, S.ell(ax, y, z, 0.082, 0.226, 0.08, 0.06, 0.056, 0.06), 0.05);
  d = smin(d, S.ell(x, y, z, 0, 0.17, 0.1, 0.05, 0.035, 0.045), 0.05); return d;
};
const nose = (x, y, z) => { let d = S.ell(x, y, z, 0, 0.2645, 0.174, 0.029, 0.024, 0.033); return smin(d, S.ell(Math.abs(x), y, z, 0.021, 0.257, 0.164, 0.0135, 0.013, 0.017), 0.013); };
const earAt = (x, y, z) => { const q = 0.62, u = Math.abs(x) - 0.176, w = z + 0.012, a = u * Math.cos(q) - w * Math.sin(q); return [a, y - 0.26 - a * 0.14, u * Math.sin(q) + w * Math.cos(q)]; }; // turned to face forward a little
const EAR = (x, y, z) => {
  const [a, t, b] = earAt(x, y, z); let d = S.ell(a, t, b, 0.01, 0.004, 0, 0.055, 0.06, 0.021); d = smin(d, S.ell(a, t, b, 0.0, -0.044, 0.002, 0.024, 0.022, 0.013), 0.014);
  d = smax(d, -S.ell(a, t, b, 0.0165, 0.009, 0.021, 0.0375, 0.0415, 0.0225), 0.007); d = smin(d, S.ell(a, t, b, 0.0285, -0.0005, 0.0, 0.0085, 0.032, 0.0125), 0.01); return smin(d, S.ell(a, t, b, -0.016, -0.008, 0.012, 0.0105, 0.0145, 0.0115), 0.01); // rim, inner fold, the bump by the cheek
};
const neck = (x, y, z) => S.cap(x, y, z, 0, -0.08, -0.014, 0, 0.17, -0.008, 0.063, 0.057);
const FACE = (x, y, z) => smin(smin(skull(x, y, z), nose(x, y, z), 0.016), neck(x, y, z), 0.02);
const front = (f, x, y, off = 0) => { let z = 0.26; for (let i = 0; i < 30; i++) z -= (f(x, y, z) - off) * 0.75; return [x, y, z]; };
const smile = (k, dy = 0, off = 0.0002) => front(skull, k * 0.0705, 0.2075 + 0.0155 * k * k + dy, off);
const FR = LIN('#b4501f');

// o: { nose, brow (size), browX, browY, grin (an open smile), dots (how many freckles, 0..1), bald (no scalp under the hair) }
export function headGeo(o = {}) {
  const faceF = o.nose ? (x, y, z) => smin(smin(skull(x, y, z), o.nose(x, y, z), 0.016), neck(x, y, z), 0.02) : FACE;
  const bump = (x, y, r) => Math.exp(-(x * x + y * y) / (r * r));
  const L = [lump(faceF, [-0.2, -0.09, -0.21], [0.2, 0.55, o.nose ? 0.25 : 0.225], 0.0125, (x, y, z) => {
    const ax = Math.abs(x), f = z > 0.04 ? 1 : 0, ck = bump(ax - 0.108, (y - 0.246) * 1.25, 0.037) * 0.5 * f, no = bump(x, (y - 0.262) * 1.1, 0.031) * 0.42 * (z > 0.17 ? 1 : 0);
    return mul(mix(C.skin, C.blush, Math.max(ck, no)), lerp(0.74, 1, smooth(0.06, 0.15, y)));
  }, SKIN)];
  for (const s of [-1, 1]) L.push(lump(EAR, s > 0 ? [0.125, 0.17, -0.08] : [-0.255, 0.17, -0.08], s > 0 ? [0.255, 0.35, 0.05] : [-0.125, 0.35, 0.05], 0.0085, (x, y, z) => { const [a, t, b] = earAt(x, y, z), k = smooth(0.0125, 0.0, b) * bump((a - 0.016) * 1.15, t - 0.006, 0.036); return mul(mix(C.skin, C.blush, 0.22 + 0.55 * k), 1 - 0.42 * k); }, SKIN));
  // the smile, a soft lower lip and the little dents at its corners
  if (o.grin) { // open, with a row of teeth; a number above 1 is a laugh
    const g = Math.max(1, +o.grin), up = (k, d = 0) => 0.2125 - 0.009 * (g > 1) + 0.0145 * k * k + d, lo = (k) => up(k) - 0.034 * g * Math.pow(Math.max(0, 1 - k * k), 0.62), on = (k, t, q) => front(skull, k * (g > 1 ? 0.06 : 0.066), lerp(up(k), lo(k), t), q);
    L.push(sheet(14, 5, (u, v) => on(u * 2 - 1, v, 0.0006), { id: PLAIN, c: (u, v) => mix(LIN('#43100c'), LIN('#c2473f'), smooth(0.45, 0.95, v)), uv: () => [0.5, 0.5], flip: true }), sheet(14, 3, (u, v) => { const k = (u * 2 - 1) * 0.93; return on(k, 0.03 + v * 0.56 / g * Math.sqrt(1 - k * k * 0.8), 0.0018); }, { id: PLAIN, c: (u, v) => mul(LIN('#fff6ea'), 0.82 + 0.18 * Math.sin(v * 3.1)), uv: () => [0.5, 0.5], flip: true }));
    for (const t of [0, 1]) L.push(rod(Array.from({ length: 15 }, (_, i) => on(i / 7 - 1, t, 0.0004)), t ? 0.0062 : 0.0044, 26, 6, mix(mul(C.skin, 0.86), C.blush, 0.55), SKIN, 0.5, (q) => 0.35 + 0.75 * Math.pow(Math.sin(Math.PI * q), 0.5)));
  } else {
    L.push(rod(Array.from({ length: 13 }, (_, i) => smile(i / 6 - 1)), 0.003, 24, 5, LIN('#6b2a16'), PLAIN, 0.5, (t) => 0.4 + 0.7 * Math.pow(Math.sin(Math.PI * t), 0.6)));
    L.push(rod([-0.5, -0.25, 0, 0.25, 0.5].map((k) => smile(k, -0.009, -0.0024)), 0.0054, 12, 6, mix(C.skin, C.blush, 0.4), SKIN, 0.5, (t) => 0.25 + 0.85 * Math.sin(Math.PI * t)));
  }
  for (const s of [-1, 1]) {
    L.push(rod([[0.0725, 0.2305], [0.0765, 0.2235], [0.0745, 0.2165]].map(([x, y]) => front(skull, s * x, y, -0.0021)), 0.0036, 6, 5, mix(C.skin, C.blush, 0.45), SKIN, 0.5, (t) => 0.4 + 0.8 * Math.sin(Math.PI * t)));
    // thick eyebrows: blunt by the nose, swept to a point
    const b = curve([[0.0435, 0.4005], [0.066, 0.4075], [0.091, 0.4065], [0.115, 0.3945], [0.135, 0.3705]].map(([x, y]) => front(skull, s * x * (o.browX || 1), y + (o.browY || 0) * (1 - (x - 0.0435) * 5), 0.0015)));
    L.push(sheet(10, 14, (u, v) => { const [p, t] = b(v), O = V(grad(skull, p.x, p.y, p.z)), X = new THREE.Vector3().crossVectors(t, O).normalize(), r = 0.0142 * (o.brow || 1) * Math.min(1, Math.pow(v / 0.08 + 0.02, 0.5)) * Math.pow(Math.max(0, 1 - Math.pow(v, 2.4)), 0.8) + 0.0002, a = u * TAU, q = Math.cos(a) * r, h = Math.sin(a) * Math.min(r, 0.0085) * 0.75; return [p.x + X.x * q + O.x * h, p.y + X.y * q + O.y * h, p.z + X.z * q + O.z * h]; }, { id: HAIR, c: C.brow, uv: (u, v) => [u, v * 0.4], end: 0.94 }));
  }
  const R = rng(5), dot = (x, y, r, k) => L.push(dye(new THREE.CircleGeometry(r, 7), mix(C.skin, FR, k), PLAIN).applyMatrix4(lay(faceF, front(faceF, x, y), 0.0009)));
  for (const s of [-1, 1]) for (const [x, y] of [[0.066, 0.275], [0.079, 0.266], [0.093, 0.274], [0.088, 0.257], [0.104, 0.264], [0.117, 0.272], [0.112, 0.252], [0.074, 0.251], [0.099, 0.243], [0.127, 0.261]]) if (R() > 1 - 0.9 * (o.dots ?? 1)) dot(s * x + (R() - 0.5) * 0.007, y + (R() - 0.5) * 0.006, 0.0018 + R() * 0.0015, 0.5);
  if (!o.nose) for (const [x, y] of [[0.004, 0.3], [-0.019, 0.299], [-0.028, 0.292]]) dot(x, y, 0.0021, 0.45);
  // what shows between the locks
  const hairline = (x, y, z) => z - 0.085 - 0.03 * smooth(0.36, 0.4, y) * smooth(0.1, 0.13, Math.abs(x)) - 0.09 * smooth(0.425, 0.46, y) * smooth(0.075, 0.12, Math.abs(x)) - (y > 0.47 ? 0.3 : 0) + Math.max(0, 0.4 - y) * 0.75, scalp = (x, y, z) => Math.max(S.ell(x, y, z, 0, 0.35, -0.022, 0.179, 0.2, 0.192), hairline(x, y, z), 0.09 - y - z * 0.35);
  L.push(lump(scalp, [-0.2, 0.0, -0.23], [0.2, 0.57, 0.19], 0.02, () => mul(C.hair, 0.6), HAIR)); return merge(L);
}

// eyeball, lids and lashes in one piece, so a blink squashes them together
export const eyes = (o = {}) => [-1, 1].map((s) => {
  const e = front(skull, s * (o.x || EX), o.y || HY), n = V(grad(skull, ...e)), p = e.map((v, i) => v - n.getComponent(i) * 0.0085), w = n.multiplyScalar(0.62).add(new THREE.Vector3(0, 0.02, 0.38)).normalize(), u = new THREE.Vector3(0, 1, 0).addScaledVector(w, -w.y).normalize();
  const A = 0.0445, B = 0.0435, g = ball(1, 24, 16).scale(A, B, 0.021), P = g.attributes.position, a = new Float32Array(P.count * 2); dye(g, [1, 1, 1], EYE); for (let i = 0; i < P.count; i++) { a[i * 2] = EYE + 0.5 + (P.getX(i) + s * 0.0085) / 0.037 / 3.5; a[i * 2 + 1] = P.getY(i) / 0.037; } g.setAttribute('uv', new THREE.BufferAttribute(a, 2));
  const rim = (t, k, o) => { const x = Math.cos(t) * 0.0396 * k, y = Math.sin(t) * 0.039 * k; return [s * x, y, 0.0092 - x * x * (x > 0 ? 4.4 : 1.2) - y * y * 0.6 + o]; }, arc = (t0, t1, m, k, o) => Array.from({ length: m }, (_, i) => rim(lerp(t0, t1, i / (m - 1)), k, o));
  const lid = rod(arc(-0.25, Math.PI + 0.3, 15, 1.13, -0.0015), 0.0078, 26, 7, mix(C.skin, C.blush, 0.16), SKIN, 0.5, (t) => 0.35 + 0.75 * Math.pow(Math.sin(Math.PI * t), 0.7)), low = rod(arc(Math.PI + 0.2, TAU - 0.1, 11, 1.07, -0.0012), 0.0042, 18, 6, mix(C.skin, C.blush, 0.22), SKIN, 0.5, (t) => 0.4 + 0.7 * Math.sin(Math.PI * t));
  const lash = rod(arc(-0.12, Math.PI - 0.18, 15, 1.015, 0.0032), 0.0058, 28, 7, C.lash, PLAIN, 0.5, (t) => (t < 0.12 ? 0.25 + t * 6 : 1.02 - 0.62 * Math.pow(t, 2.4)));
  return { s, at: p, q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(u, w), u, w)), g: merge([g, lid, low, lash, ...(o.flick ? [[0.3, 1.4], [0.68, 1.34]].map(([t, k]) => rod([rim(t, 1, 0.004), rim(t + 0.05, (1 + k) / 2, 0.004), rim(t + 0.17, k, 0.001)], 0.0042, 6, 4, C.lash, PLAIN, 0.5, (v) => 1.05 - v)) : [])]).scale(o.k || 1, o.k || 1, o.k || 1) };
});
export const gaspGeo = () => { const m = lay(skull, front(skull, 0, 0.202), -0.003); return dye(ball(1, 14, 10), LIN('#4a1610'), PLAIN).scale(0.024, 0.029, 0.0075).applyMatrix4(m); }; // for long falls

// --- hair: every lock is a fat tapering strand that grows out of the crown and flicks to a point -------------------------
function lock(pts, w, { th = 0.62, seg = 16, tone = 1, sides = 10, raw = false, taper = 1.85 } = {}) {
  const n = strand++ % 40, P = raw ? pts : pts.map((p, i) => { const o = i === 0 ? 0.002 : 0.012 + w * 0.42; return skull(...p) < o ? settle(skull, p, o) : p; });
  const cv = curve(P), O = new THREE.Vector3(), X = new THREE.Vector3(), W = w * 1.26, wide = (v) => W * (0.62 + 0.38 * Math.sin(Math.min(v / 0.36, 1) * Math.PI / 2)) * Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.24) / 0.76), taper)) + 0.0003;
  return sheet(sides, seg, (u, v) => { v = 1 - Math.pow(Math.max(0, 1 - v), 1.4); const [p, t] = cv(v); O.set(p.x, (p.y - 0.33) * 0.85, p.z + 0.018); O.addScaledVector(t, -O.dot(t) / t.lengthSq()).normalize(); X.crossVectors(t, O).normalize(); const a = u * TAU, r = wide(v), cs = Math.cos(a) * r, sn = Math.sin(a) * r * (th + 0.3 * v); return [p.x + X.x * cs + O.x * sn, p.y + X.y * cs + O.y * sn, p.z + X.z * cs + O.z * sn]; },
    { end: 0.93, id: HAIR, c: (u, v) => mul(C.hair, tone * (0.72 + 0.42 * Math.sin(Math.PI * Math.min(1, v * 0.85 + 0.1))) * (0.8 + 0.3 * Math.max(0, Math.sin(u * TAU)))), uv: (u, v) => [u, v * 0.96 + n] });
}
let strand = 0;
const D = (l) => l.map((p) => px(...p));
// the locks in the drawing, as [points in the drawing with a depth, half width, shade]. `top` ones go under a helmet
const TOP = [
  [[[372, 176, 0.02], [318, 204, 0.005], [298, 240, -0.01], [296, 276, -0.02]], 0.034, 0.84],
  [[[392, 158, 0.07], [344, 214, 0.055], [308, 268, 0.035], [280, 284, 0.025], [257, 260, 0.02]], 0.036, 1.02],
  // swept to one side from the crown
  [[[580, 104, 0.02], [520, 66, 0.03], [448, 70, 0.035], [398, 96, 0.03], [370, 88, 0.025], [377, 50, 0.02]], 0.03, 1.0],
  [[[570, 112, 0.05], [492, 92, 0.07], [420, 118, 0.07], [366, 134, 0.055], [331, 122, 0.045], [335, 88, 0.035]], 0.031, 0.95],
  [[[566, 108, 0.09], [492, 84, 0.125], [424, 112, 0.125], [364, 156, 0.095], [306, 172, 0.055], [274, 212, 0.035]], 0.036, 1.04],
  [[[556, 118, 0.13], [502, 116, 0.16], [452, 150, 0.158], [408, 166, 0.145], [367, 144, 0.135]], 0.035, 1.1],
  [[[500, 130, 0.15], [440, 162, 0.15], [384, 192, 0.13], [340, 234, 0.105], [309, 224, 0.09]], 0.029, 1.0],
  [[[490, 136, 0.16], [462, 164, 0.166], [434, 182, 0.16], [404, 184, 0.148]], 0.019, 0.86],
  // the big lock over the brow
  [[[592, 136, 0.115], [568, 102, 0.15], [532, 108, 0.18], [509, 144, 0.198], [499, 190, 0.204], [507, 238, 0.198]], 0.044, 1.12],
  [[[592, 150, 0.13], [570, 134, 0.158], [545, 150, 0.17], [536, 190, 0.18], [518, 226, 0.188]], 0.026, 0.84],
  // and over to the other side
  [[[582, 112, 0.03], [628, 92, 0.04], [668, 122, 0.03], [688, 172, 0.02], [710, 198, 0.02], [739, 180, 0.015]], 0.039, 1.02],
  [[[586, 128, 0.09], [628, 122, 0.115], [660, 164, 0.1], [680, 218, 0.075], [694, 228, 0.065], [703, 212, 0.06]], 0.034, 1.08],
  [[[584, 142, 0.125], [614, 140, 0.148], [640, 170, 0.14], [644, 204, 0.128], [622, 229, 0.142]], 0.0265, 0.98],
  [[[600, 140, 0.1], [608, 158, 0.142], [624, 186, 0.15], [634, 220, 0.142], [640, 246, 0.128]], 0.027, 0.86], // fills the corner of the forehead
  [[[560, 122, 0.12], [566, 138, 0.15], [578, 158, 0.162], [588, 184, 0.163]], 0.024, 0.78],
  [[[640, 130, -0.01], [688, 186, -0.02], [716, 238, -0.02], [724, 268, -0.02], [711, 297, -0.015]], 0.034, 0.92],
];
const LOW = [
  [[[396, 186, 0.01], [352, 246, 0.0], [322, 300, -0.02], [302, 336, -0.025], [284, 325, -0.03]], 0.027, 0.92],
  [[[356, 292, -0.05], [330, 336, -0.05], [334, 364, -0.045]], 0.023, 0.8],
  [[[382, 350, -0.07], [358, 388, -0.06], [340, 394, -0.055], [325, 371, -0.05]], 0.024, 0.88],
  [[[404, 372, -0.08], [386, 408, -0.07], [392, 426, -0.065], [409, 421, -0.06]], 0.024, 0.82],
  [[[436, 392, -0.09], [418, 424, -0.08], [432, 440, -0.075], [458, 443, -0.075]], 0.024, 0.78],
  [[[404, 178, 0.07], [366, 228, 0.085], [356, 270, 0.09], [366, 306, 0.1], [384, 335, 0.112]], 0.021, 0.8], // in front of the ears
  [[[602, 180, 0.08], [638, 230, 0.095], [646, 266, 0.095], [642, 302, 0.104], [631, 335, 0.112]], 0.0195, 0.8],
  [[[616, 164, 0.04], [652, 200, 0.055], [662, 248, 0.045], [674, 282, 0.035], [700, 276, 0.025]], 0.03, 0.96],
  [[[668, 262, -0.03], [692, 294, -0.03], [694, 322, -0.03], [674, 340, -0.025]], 0.025, 0.86],
  [[[634, 352, -0.07], [648, 382, -0.06], [662, 388, -0.055], [676, 369, -0.05]], 0.022, 0.88],
  [[[614, 378, -0.08], [632, 408, -0.07], [622, 426, -0.065], [596, 424, -0.06]], 0.024, 0.82],
  [[[580, 394, -0.09], [592, 426, -0.08], [576, 442, -0.075], [550, 444, -0.075]], 0.024, 0.78],
];
const ring = (a, y, o) => { const k = Math.sqrt(Math.max(0.1, 1 - Math.pow((y - 0.352) / 0.21, 2))); return [Math.sin(a) * (0.162 * k + o), y, Math.cos(a) * (0.174 * k + o) - 0.02]; };
export function hairTopGeo() {
  const L = TOP.map(([p, w, tone]) => lock(D(p), w, { tone })), R = rng(23), crown = [-0.07, 0.535, -0.02];
  // the back of the crown, falling away from the same whorl
  for (const [a, y, o, w, t] of [[1.7, 0.425, 0.054, 0.045, 0.3], [2.1, 0.4, 0.06, 0.049, 0.32], [2.55, 0.385, 0.058, 0.05, 0.3], [3.0, 0.38, 0.06, 0.05, 0.26], [3.45, 0.385, 0.058, 0.05, -0.24], [3.9, 0.4, 0.056, 0.048, -0.28], [4.35, 0.42, 0.054, 0.046, -0.3], [4.75, 0.45, 0.05, 0.042, -0.3]]) { const m = ring(a, 0.525, 0.03), e = ring(a + t * 0.5, lerp(0.5, y, 0.72), 0.042); L.push(lock([crown, [lerp(crown[0], m[0], 0.62), 0.558 + R() * 0.01, lerp(crown[2], m[2], 0.62)], e, ring(a + t * 0.9, y - 0.012 + (R() - 0.5) * 0.03, o), ring(a + t * 1.5, y - 0.004 + R() * 0.016, o + 0.026)], w * (0.9 + R() * 0.25), { tone: 0.86 + R() * 0.26, taper: 1.5 })); }
  return merge(L);
}
export function hairLowGeo() {
  const L = LOW.map(([p, w, tone]) => lock(D(p), w, { tone })), R = rng(11);
  const fall = (a, y0, y1, o, w, t) => { const k = 0.7 + R() * 0.6, up = (R() - 0.35) * 0.022; L.push(lock([ring(a, y0, 0.0), ring(a + t * 0.2, lerp(y0, y1, 0.4), 0.02), ring(a + t * 0.5, lerp(y0, y1, 0.8), 0.024 + o * 0.2), ring(a + t * 0.85, y1, 0.026 + o * 0.62 * k), ring(a + t * 1.2, y1 + up, 0.03 + o * 1.05 * k)], w, { tone: 0.8 + R() * 0.28, taper: 1.5, seg: 12, sides: 9 })); };
  for (const s of [-1, 1]) for (const [a, y0, y1, o, w, t] of [[1.95, 0.35, 0.226, 0.036, 0.036, 0.2], [1.7, 0.45, 0.31, 0.052, 0.044, 0.34], [2.12, 0.46, 0.29, 0.052, 0.048, 0.34], [2.6, 0.45, 0.275, 0.048, 0.05, 0.3], [3.05, 0.45, 0.268, 0.044, 0.05, 0.16], [2.08, 0.36, 0.212, 0.05, 0.044, 0.3], [2.4, 0.36, 0.198, 0.05, 0.047, 0.3], [2.74, 0.35, 0.19, 0.046, 0.048, 0.24], [3.08, 0.35, 0.186, 0.044, 0.048, 0.12], [2.14, 0.27, 0.146, 0.042, 0.039, 0.26], [2.5, 0.27, 0.134, 0.042, 0.042, 0.24], [2.84, 0.26, 0.126, 0.04, 0.043, 0.18], [3.12, 0.26, 0.122, 0.038, 0.042, 0.1]]) fall(s * (a + (R() - 0.5) * 0.14), y0, y1 + (R() - 0.5) * 0.03, o, w * (0.85 + R() * 0.3), s * t * (R() < 0.3 && a > 2.3 ? -0.7 : 1.2));
  return merge(L);
}
// the curl that stands up from the crown, measured from its root so it can bounce
export const TUFT = px(583, 112, -0.005);
export const tuftGeo = () => at(lock(D([[583, 122, -0.005], [588, 78, -0.012], [562, 38, -0.012], [514, 22, -0.004], [466, 44, 0.006]]), 0.032, { tone: 1.1, seg: 18, raw: true }), -TUFT[0], -TUFT[1], -TUFT[2]);

// --- T-shirt: loose at the hem, ribbed round the neck ----------------------------------------------------------------------
const prof = [[-0.1, 0.184], [-0.055, 0.183], [0, 0.176], [0.12, 0.16], [0.22, 0.149], [0.3, 0.142], [0.345, 0.12], [0.38, 0.093], [0.41, 0.074], [0.45, 0.064]], girth = (y) => { let i = 1; while (i < prof.length - 1 && prof[i][0] < y) i++; const a = prof[i - 1], b = prof[i], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return lerp(a[1], b[1], t); };
const DEEP = 0.85, HEM = -0.062;
const torso = (x, y, z) => { const r = girth(y); let d = (Math.hypot(x / r, z / (r * DEEP)) - 1) * r * 0.88; d = Math.max(d, y - 0.395); return smin(d, S.ell(Math.abs(x), y, z, 0.132, 0.307, -0.002, 0.066, 0.06, 0.061), 0.05); };
const creases = (x, y, z) => { const a = Math.atan2(x, z); return 0.006 * Math.sin(y * 34 + a * 1.6 + 0.8 * Math.sin(a * 2)) * smooth(0.16, -0.02, y) * (0.4 + 0.6 * Math.abs(Math.sin(a))) + 0.0045 * Math.sin(a * 5 + 1) * smooth(0.06, -0.06, y); };
const loose = (x, y, z) => torso(x, y, z) - creases(x, y, z), shirt = (x, y, z) => smax(loose(x, y, z) + 0.009 * smooth(HEM + 0.05, HEM + 0.028, y), HEM + 0.016 - y, 0.004);
const reach = (f, a, y) => { let q = 0.12; for (let k = 0; k < 9; k++) q -= f(Math.sin(a) * q, y, Math.cos(a) * q) * 0.95; return q; };
const fold = (f, y0, y1, th, c, id, n = 40, wob = 0) => { const ym = (y0 + y1) / 2, h = Math.abs(y1 - y0) / 2, sg = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p); return sheet(12, n, (u, v) => { const a = v * TAU, b = u * TAU, y = ym + h * sg(Math.sin(b), 0.55), q = reach(f, a, y) + 0.0004 + th * sg(Math.cos(b), 0.6) - th * 0.35; return [Math.sin(a) * q, y + wob * Math.sin(a * 5 + 1), Math.cos(a) * q]; }, { id, c: (u) => mul(c, Math.cos(u * TAU) < -0.5 ? 0.4 : 1), uv: () => [0.5, 0.5] }); };
const round = (f, y, o, n = 37) => Array.from({ length: n }, (_, i) => { const a = i / (n - 1) * TAU, q = reach(f, a, y) + o; return [Math.sin(a) * q, y, Math.cos(a) * q]; });
const seam = (P, r, c, seg) => rod(P, r, seg || P.length + 8, 4, c, PLAIN);
export function chestGeo() {
  const L = [lump(shirt, [-0.215, -0.085, -0.18], [0.215, 0.42, 0.18], 0.0155, (x, y, z, a, b) => mul(C.coat, b > -0.6 ? 1 : 0.75), KNIT, 0.15), fold(loose, HEM, HEM + 0.036, 0.0062, C.coat, KNIT, 48)];
  L.push(lump((x, y, z) => S.ell(x, y, z, 0, 0.376, -0.002, 0.082, 0.026, 0.074), [-0.1, 0.33, -0.1], [0.1, 0.42, 0.1], 0.02, () => mul(C.skin, 0.9), SKIN)); // what shows inside the collar
  // collar: a flat ribbed band that dips in front
  L.push(sheet(10, 44, (u, v) => { const a = v * TAU, b = u * TAU, f = Math.cos(a), y = 0.4 - 0.017 * f - 0.011 * f * f, lean = 0.86 - 0.2 * f, p = 0.0155 * Math.sign(Math.cos(b)) * Math.pow(Math.abs(Math.cos(b)), 0.7), h = 0.0046 * Math.sin(b), rx = 0.0885 + p * lean + h * 0.6, rz = 0.0805 + p * lean + h * 0.6; return [Math.sin(a) * rx, y - p * (1.02 - lean * 0.42) + h * 0.8, f * rz]; }, { id: RIB, c: mul(C.coat, 1.02), uv: (u, v) => [((v * 3) % 1), 0.5] }));
  L.push(seam(round(loose, HEM + 0.0275, 0.0056, 49), 0.0017, mul(C.coat, 0.62))); return merge(L);
}
// Chitin Vest: overlapping beetle plates worn over the shirt
export function vestGeo() {
  const Y0 = -0.04, Y1 = 0.255, on = (u, y, o) => { const a = u * TAU, r = girth(y) + 0.02 + o; return [Math.sin(a) * r, y - 0.012 * Math.cos(a) * smooth(0.15, 0, y), Math.cos(a) * (girth(y) * DEEP + 0.022 + o)]; }, H = LIN('#a8431c');
  return merge([sheet(36, 24, (u, v) => { const k = Math.min(v * 4, 3.999) % 1; return on(u, lerp(Y0, Y1, v), 0.011 * (1 - k) - 0.003); }, { id: PLAIN, c: (u, v) => mul(H, 0.45 + 0.75 * Math.sin(Math.PI * Math.min(1, ((v * 4) % 1) + 0.12))) }), ...[[Y0, 0.009], [Y1, 0.0]].map(([y, o]) => rod(Array.from({ length: 29 }, (_, i) => on(i / 28, y, o)), 0.0095, 40, 6, mul(LIN('#d8a24a'), 0.9), PLAIN)), ...[0.19, 0.115, 0.04].map((y) => at(dye(ball(0.011, 8, 6), C.gold, PLAIN), ...on(0, y, 0.006)))]);
}

// Acorn Helmet: a scaly cup that sits down over the crown, lower at the back
export function helmGeo() {
  const R = 7, M1 = 18, C0 = LIN('#8d5a2c'), C1 = LIN('#43250f'), rim = (a) => 0.418 + 0.034 * Math.cos(a);
  const at0 = (a, k, o) => { const c = Math.pow(Math.max(0, Math.cos(k * Math.PI / 2)), 0.72), y0 = rim(a), q = 1 + o / 0.24; return [Math.sin(a) * 0.236 * c * q, y0 + (0.625 + o - y0) * Math.sin(k * Math.PI / 2), Math.cos(a) * 0.246 * c * q - 0.024]; };
  const cell = (u, r, j) => { const x = ((u * M1 + (j & 1) * 0.5) % 1 + 1) % 1 - 0.5; return [x, r - j + 0.42 * (1 - 4 * x * x)]; }; // where a spot lies on scale row j: across, and up from its tip
  const scale = (u, v) => { const r = v * R; for (let j = Math.floor(r) + 1; ; j--) { const [x, y] = cell(u, r, j); if (y >= 0) return (1 - y * 0.42) * (1 - x * x) * (1 - 0.5 * v) * lerp(0.3, 1, smooth(0, 0.34, -cell(u, r, j + 1)[1])); } };
  const L = [sheet(108, 42, (u, v) => at0(u * TAU, v, 0.0125 * scale(u, v)), { id: PLAIN, c: (u, v) => { const k = clamp(scale(u, v) * 1.5 - 0.3, 0, 1); return C1.map((x, i) => lerp(x, C0[i], k)); } }), rod(Array.from({ length: 41 }, (_, i) => at0(i / 40 * TAU, 0, -0.004)), 0.0145, 56, 7, mul(C0, 0.9), PLAIN)];
  L.push(rod([[0, 0.61, -0.024], [0.004, 0.66, -0.026], [0.026, 0.715, -0.034]], 0.018, 10, 8, mul(C1, 1.2), PLAIN), at(dye(ball(0.022, 10, 7), mul(C1, 1.5), PLAIN), 0.027, 0.718, -0.034)); return merge(L);
}

// Bubble Mask: goggles with a strap and a snorkel, measured like the head
export function maskGeo() {
  const N = 41, on = (a, k, o) => { const c = Math.cos(a), q = Math.sin(a), x = 0.139 * k * Math.sign(c) * Math.pow(Math.abs(c), 0.72), y = 0.327 + 0.064 * k * Math.sign(q) * Math.pow(Math.abs(q), 0.8) + (q < 0 ? 0.034 * Math.exp(-(x * x) / 0.0011) : 0); return front(skull, x, y, o); };
  const loop = (k, o) => Array.from({ length: N }, (_, i) => on(i / (N - 1) * TAU, k, o)), teal = LIN('#2f8f8c'), L = [rod(loop(1, 0.011), 0.0115, 64, 8, teal, PLAIN), rod(loop(0.93, 0.022), 0.0055, 64, 6, LIN('#a8e4f4'), PLAIN)];
  for (const s of [-1, 1]) L.push(rod([on(s > 0 ? 0 : Math.PI, 1, 0.012), [s * 0.172, 0.335, 0.05], [s * 0.186, 0.35, -0.03], [s * 0.165, 0.36, -0.12]], 0.0105, 16, 6, mul(teal, 0.6), PLAIN));
  L.push(rod([[-0.074, 0.2, 0.17], [-0.13, 0.186, 0.155], [-0.2, 0.215, 0.12], [-0.262, 0.33, 0.085], [-0.292, 0.48, 0.05], [-0.285, 0.62, 0.02]], 0.0135, 30, 9, LIN('#e8b030'), PLAIN), rod([[-0.286, 0.605, 0.022], [-0.285, 0.63, 0.018], [-0.284, 0.655, 0.013]], 0.0185, 4, 9, LIN('#d2482c'), PLAIN)); return merge(L);
}

// --- shorts and legs ---------------------------------------------------------------------------------------------------------
const seat = (x, y, z) => smin(S.ell(x, y, z, 0, 0.03, 0, 0.152, 0.1, 0.114), S.ell(Math.abs(x), y, z, 0.082, -0.035, -0.004, 0.094, 0.088, 0.105), 0.04);
const CUT = 0.243, HX = 0.078, HYJ = -0.02, SPLAY = 0.235; // where the shorts end down the thigh; the hip joint; how far apart the legs are sculpted
const legR = (y) => lerp(0.095, 0.107, clamp(y / CUT, 0, 1)), tubeF = (x, y, z) => (Math.hypot(x / legR(y), z / (legR(y) * 0.97)) - 1) * legR(y) * 0.97 - 0.003 * Math.sin(Math.atan2(x, z) * 3 + y * 26) * smooth(0.02, 0.12, y) * smooth(0.21, 0.15, y);
export const hipBind = (s) => new THREE.Matrix4().makeRotationZ(Math.PI + s * SPLAY).setPosition(s * HX, HYJ, 0); // the thigh's place while the shorts are sculpted
export function shortsGeo() {
  const M = [-1, 1].map((s) => hipBind(s).invert().elements), leg = (i, x, y, z) => { const e = M[i]; return [e[0] * x + e[4] * y + e[12], e[1] * x + e[5] * y + e[13], z]; };
  const f = (x, y, z) => { const a = seat(x, y, z), [p, q] = [0, 1].map((i) => { const l = leg(i, x, y, z); return smin(a, smax(tubeF(...l) + 0.009 * smooth(CUT - 0.075, CUT - 0.05, l[1]), Math.max(l[1] - CUT + 0.022, 0.0 - l[1]), 0.012), 0.04); }); return Math.min(p, q); };
  const on = (l, o = 0.0005) => l.map(([x, y]) => front(f, x, y, o)), dk = mul(C.short, 0.5), lt = mul(C.short, 1.7);
  const L = [lump(f, [-0.27, -0.27, -0.15], [0.27, 0.13, 0.15], 0.0165, (x, y, z, a, b) => mul(C.short, b < -0.6 && leg(x < 0 ? 0 : 1, x, y, z)[1] > CUT - 0.035 ? 0.7 : 1), TWILL, 0.1), seam(on([[0, 0.07], [0, 0.03], [0, -0.01], [0, -0.05], [0, -0.09]]), 0.0022, dk, 12), seam(on([[-0.034, 0.06], [-0.034, 0.02], [-0.032, -0.014], [-0.022, -0.036], [-0.003, -0.048]]), 0.0014, lt, 14)];
  for (const s of [-1, 1]) L.push(seam(on([[s * 0.092, 0.06], [s * 0.102, 0.03], [s * 0.122, -0.004], [s * 0.149, -0.028]]), 0.0021, dk, 11), seam(on([[s * 0.084, 0.06], [s * 0.095, 0.027], [s * 0.117, -0.011], [s * 0.147, -0.038]]), 0.0012, lt, 11));
  L.push(lump((x, y, z) => S.ell(x, y, z, 0, 0.02, -0.004, 0.142, 0.088, 0.112), [-0.17, -0.1, -0.14], [0.17, 0.13, 0.14], 0.03, () => C.short, TWILL, 0.1)); const solid = L[L.length - 1].attributes.position.count, g = merge(L), n = g.attributes.position.count; // keeps its fullness when the legs fold up
  let i = 0; return weigh(g, 3, (x, y, z) => { if (i++ >= n - solid) return [1, 0, 0]; const r = smooth(-0.022, 0.022, x), d = smooth(-0.005, 0.1, lerp(leg(0, x, y, z)[1], leg(1, x, y, z)[1], r)); return [1 - d, d * (1 - r), d * r]; });
}
// the turned-up hem and side seam of one leg of the shorts, along the thigh. out: which way is outward along local x
export const thighGeo = (out) => merge([fold(tubeF, CUT - 0.056, CUT, 0.0088, mul(C.short, 1.06), TWILL, 34), seam(round(tubeF, CUT - 0.047, 0.0074, 33), 0.0018, mul(C.short, 1.7)), seam([0.07, 0.11, 0.15, 0.19].map((y) => { const a = out * 1.45, q = reach(tubeF, a, y) + 0.0004; return [Math.sin(a) * q, y, Math.cos(a) * q]; }), 0.0022, mul(C.short, 0.55), 10)]);
const FLOOR = -0.05; // how far the tread sits under the ankle joint
// Bare leg, measured from the hip with +y down the leg and +z in front: thigh, knee, shin and foot in one skin. out: which way the little toe is
export function legGeo(out) {
  const B = FLOOR - 0.012, T = [[-0.037, 0.176, 0.0275, 0.0225], [0.0005, 0.184, 0.0188, 0.0178], [0.029, 0.173, 0.0176, 0.0168], [0.054, 0.155, 0.0162, 0.0156], [0.0755, 0.133, 0.015, 0.0145]]; // toes: sideways, forward, half width, half height
  const foot = (x, y, z) => { // measured from the ankle, sole down
    let d = S.ell(x, y, z, -0.002, B + 0.042, -0.029, 0.0455, 0.046, 0.0475); d = smin(d, S.cap(x, y, z, 0, 0.05, -0.004, 0.004, B + 0.034, 0.098, 0.0465, 0.032), 0.045); d = smin(d, S.ell(x, y, z, 0.014, B + 0.0245, 0.086, 0.069, 0.027, 0.05), 0.026); // heel, instep, ball
    d = smin(d, S.ell(Math.abs(x) - 0.04, y, z, 0, 0.026, -0.006, 0.0115, 0.0135, 0.0135), 0.02);
    return smax(d, B - y, 0.006);
  };
  const K = LEG, A = 2 * LEG, f = (x, y, z) => { let d = S.cap(x, y, z, 0, 0.13, 0, 0, K, 0.002, 0.07, 0.0595); d = smin(d, S.cap(x, y, z, 0, K, 0.002, 0, A - 0.05, 0, 0.0595, 0.0425), 0.02); d = smin(d, S.ell(x, y, z, 0, K + 0.1, -0.017, 0.053, 0.08, 0.05), 0.03); d = smin(d, S.ell(x, y, z, 0, K + 0.004, 0.028, 0.034, 0.04, 0.036), 0.03); return smin(d, foot(-x * -out, A - y, z), 0.03); };
  const hue = (x, y, z) => { const e = A - y; return mix(C.skin, C.blush, 0.16 * Math.exp(-(x * x + (y - K) * (y - K)) / 0.0012) * (z > 0 ? 1 : 0) + 0.24 * smooth(0.13, 0.19, z) + 0.12 * smooth(-0.02, B, e)); };
  const L = [lump(f, [-0.11, 0.055, -0.1], [0.11, A + 0.078, 0.16], 0.0125, hue, SKIN)], flip = new THREE.Matrix4().set(out, 0, 0, 0, 0, -1, 0, A, 0, 0, 1, 0, 0, 0, 0, 1), put = (g) => { g.applyMatrix4(flip); const ix = g.index.array; if (out > 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } L.push(g); };
  for (const [a, b, r, h] of T) {
    const z0 = b - 0.066, skin = (t, v, o = 0) => { const q = Math.max(0, (v - 0.5) / 0.5) * Math.PI / 2, w = v < 0.5 ? lerp(0.8, 1, smooth(0, 0.5, v)) : Math.cos(q), z = v < 0.5 ? lerp(z0, b, v * 2) : b + Math.sin(q) * (r * 0.95 + o), sn = Math.sin(t); return [a * lerp(0.86, 1, Math.min(1, v * 2)) + Math.cos(t) * (r + o) * w, B + h + 0.001 + 0.0025 * (1 - v) * (1 - v) + sn * (h + o) * w * (sn < 0 ? 0.96 : 1.06), z]; };
    put(sheet(11, 9, (u, v) => skin(u * TAU, v), { id: SKIN, c: (u, v) => mul(mix(C.skin, C.blush, 0.1 + 0.2 * v), 0.94 + 0.08 * v), uv: () => [0.5, 0.9], end: 0.985 })); // uv.y .9: keep this shape whole at every distance
    put(sheet(5, 4, (u, v) => skin(Math.PI / 2 + (0.5 - u) * 1.35 * Math.pow(Math.sin(Math.PI * clamp(0.18 + v * 0.7, 0, 1)), 0.45), 0.5 + v * 0.3, 0.0015 * Math.pow(Math.max(0, Math.sin(Math.PI * u) * Math.sin(Math.PI * v)), 0.4) - 0.0002), { id: SKIN, c: C.nail, uv: () => [0.5, 0.9], flip: false }));
  }
  L.push(at(dye(ball(0.0565, 12, 8), C.skin, SKIN), 0, K, 0)); return weigh(merge(L), 3, (x, y, z) => { const k = smooth(K - 0.055, K + 0.055, y), t = Math.max(smooth(A - 0.085, A - 0.02, y), smooth(0.05, 0.075, z) * smooth(A - 0.14, A - 0.09, y)); return [1 - k, k * (1 - t), t]; });
}
// Grasshopper Boots, pulled on over the bare foot
export function bootGeo() { // measured from the ankle, toes to +z
  const plan = (x, z, g) => { const a = S.ell(x, 0, z, 0, 0, 0.098, 0.093 + g, 1, 0.098 + g), b = S.ell(x, 0, z, 0, 0, -0.012, 0.079 + g, 1, 0.088 + g); return smin(a, b, 0.06); };
  const up = (x, y, z) => { let d = S.cap(x, y, z, 0, 0.13, -0.004, 0, 0.04, -0.008, 0.064, 0.07); d = Math.max(d, y - 0.135); d = smin(d, S.ell(x, y, z, 0, 0.004, 0.105, 0.089, 0.078, 0.095), 0.02); d = smin(d, S.ell(x, y, z, 0, 0.03, -0.012, 0.076, 0.1, 0.084), 0.05); d = smin(d, S.cap(x, y, z, 0, 0.06, 0.02, 0, 0.012, 0.09, 0.066, 0.066), 0.03); return smax(d, FLOOR + 0.03 - y, 0.008); };
  const sole = (x, y, z) => { const k = plan(x, z, 0.006), h = FLOOR + 0.012; let d = smax(k * 0.9, Math.abs(y - h) - 0.026, 0.012); const lug = Math.abs(((z / 0.036 % 1) + 1) % 1 - 0.5) * 0.036 - 0.0085; return smax(d, -Math.max(lug, y - (FLOOR + 0.004), -0.024 - k), 0.004); };
  const L = [lump(up, [-0.115, -0.05, -0.12], [0.115, 0.19, 0.225], 0.017, (x, y, z) => mul(C.boot, 0.95 + 0.18 * smooth(0.05, 0.15, z)), BOOT), lump(sole, [-0.125, FLOOR - 0.025, -0.125], [0.125, 0.0, 0.23], 0.0115, (x, y) => mul(C.sole, y > FLOOR + 0.028 ? 1.25 : y < FLOOR + 0.002 ? 0.72 : 1), SOLE)];
  const ring = (g, y) => Array.from({ length: 30 }, (_, i) => { const a = i / 30 * TAU, dx = Math.sin(a), dz = Math.cos(a); let r = 0.02; for (let k = 0; k < 40; k++) r -= plan(dx * r, 0.045 + dz * r, g) * 0.8; return [dx * r, y, 0.045 + dz * r]; }); L.push(rod([...ring(0.0045, FLOOR + 0.037), ring(0.0045, FLOOR + 0.037)[0]], 0.0066, 40, 5, mul(C.sole, 1.35), SOLE)); // the welt
  L.push(sheet(8, 26, (u, v) => { const a = v * TAU, b = u * TAU; return [Math.sin(a) * (0.066 + 0.0125 * Math.cos(b)), 0.132 + 0.019 * Math.sin(b) + 0.006 * Math.cos(a * 2), Math.cos(a) * (0.068 + 0.0125 * Math.cos(b)) - 0.004]; }, { id: BOOT, c: mul(C.boot, 1.35), uv: (u, v) => [u, v] })); // rolled top
  return merge(L);
}

// --- arms and hands ------------------------------------------------------------------------------------------------------------
export const armGeo = () => {
  const E = 0.142, r = (y) => lerp(0.061, 0.0695, clamp(y / E, 0, 1)), sl = (x, y, z) => (Math.hypot(x, z) - r(y)) * 0.98 - 0.0036 * Math.sin(y * 48 + Math.atan2(x, z) * 2) * smooth(0.01, 0.06, y) * smooth(0.13, 0.1, y), f = (x, y, z) => smax(smin(Math.max(sl(x, y, z) + 0.008 * smooth(E - 0.045, E - 0.026, y), -y), S.ell(x, y, z, 0, 0, 0, 0.0615, 0.06, 0.0605), 0.012), y - E + 0.013, 0.004);
  return merge([lump(f, [-0.09, -0.075, -0.09], [0.09, 0.165, 0.09], 0.0145, (x, y, z, a, b) => mul(C.coat, b > 0.6 && y > E - 0.03 ? 0.75 : 1), KNIT, 0.07), fold(sl, E - 0.033, E, 0.0056, C.coat, KNIT, 30), seam(round(sl, E - 0.026, 0.0049, 29), 0.0016, mul(C.coat, 0.62))]);
};
const WRIST = FORE - 0.058;
// Bare arm from under the sleeve to the fingertips, along the upper arm. pd: which way the palm looks along local x; the thumb leads toward -z
export function armSkin(pd, fist) {
  const F = [[-0.032, 0.92, 0.0152], [-0.0105, 1.04, 0.0156], [0.0112, 0.98, 0.015], [0.0318, 0.78, 0.0136]], cap = (x, y, z, a, b, r, q) => S.cap(x, y, z, a[0] * pd, a[1], a[2], b[0] * pd, b[1], b[2], r, q);
  const J = F.map(([q, l, r]) => (fist ? [[0.004, 0.084, q], [0.036, 0.1, q], [0.062, 0.076, q * 0.95], [0.05, 0.046, q * 0.9]] : [[0.001, 0.08, q], [0.004, 0.08 + 0.032 * l, q * 1.1], [0.013, 0.08 + 0.058 * l, q * 1.14], [0.027, 0.08 + 0.078 * l, q * 1.12]]).concat([r]));
  const H = fist ? [[0.008, 0.03, -0.034], [0.042, 0.05, -0.052], [0.07, 0.062, -0.03]] : [[0.006, 0.026, -0.032], [0.016, 0.058, -0.058], [0.026, 0.09, -0.064]];
  const hand = (x, y, z) => { let d = S.ell(x, y, z, 0, 0.05, 0, 0.0235, 0.05, 0.0445); d = smin(d, S.ell(x, y, z, 0.008 * pd, 0.034, -0.026, 0.019, 0.03, 0.02), 0.016); for (const [a, b, c, e, r] of J) d = smin(d, Math.min(cap(x, y, z, a, b, r, r * 0.98), cap(x, y, z, b, c, r * 0.98, r * 0.92), cap(x, y, z, c, e, r * 0.92, r * 0.8)), 0.0045); return smin(d, Math.min(cap(x, y, z, H[0], H[1], 0.0185, 0.0168), cap(x, y, z, H[1], H[2], 0.0168, 0.0145)), 0.013); };
  const W = ARM + WRIST, f = (x, y, z) => { let d = S.cap(x, y, z, 0, 0.07, 0, 0, ARM, 0, 0.0475, 0.0435); d = smin(d, S.cap(x, y, z, 0, ARM, 0, 0, W + 0.015, 0, 0.0435, 0.0295), 0.02); d = smin(d, S.ell(x, y, z, 0, ARM + 0.05, 0, 0.0425, 0.06, 0.044), 0.02); return smin(d, hand(x, y - W, z), 0.024); };
  const hue = (x, y) => mix(C.skin, C.blush, 0.16 * smooth(W + 0.11, W + 0.16, y) + 0.1 * Math.exp(-Math.pow((y - ARM) / 0.03, 2))), L = [lump(f, [-0.09, 0.015, -0.092], [0.09, W + 0.18, 0.065], 0.0104, hue, SKIN)];
  const nail = (a, b, r) => { const p = V(b), t = V(b).sub(V(a)).normalize(), o = new THREE.Vector3(-1, 0, 0).addScaledVector(t, t.x).normalize(); p.addScaledVector(o, r * 0.74).addScaledVector(t, r * 0.25); p.x *= pd; t.x *= pd; o.x *= pd; return at(dye(ball(1, 7, 5), C.nail, SKIN).scale(r * 0.62, r * 0.78, 0.002).applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(t, o), t, o).setPosition(p)), 0, W, 0); };
  for (const [, , c, e, r] of J) L.push(nail(c, e, r * 0.82)); if (!fist) L.push(nail(H[1], H[2], 0.0145)); L.push(at(dye(ball(0.0405, 10, 7), C.skin, SKIN), 0, ARM, 0)); return weigh(merge(L), 2, (x, y) => { const k = smooth(ARM - 0.045, ARM + 0.045, y); return [1 - k, k]; });
}

// The same tools shape the people of the village. inks() lends them their own colours while a piece is made.
export function inks(o, make) { const was = { ...C }; Object.assign(C, col(o)); try { return make(); } finally { Object.assign(C, was); } }
export { SKIN, KNIT, TWILL, HAIR, EYE, RIB, PLAIN, SOLE, BOOT, GILT, SHELL, STRAW, GLOSS, mul, mix, dye, lump, rod, at, sheet, curve, lay, weigh, skull, front, lock, ring, px, fold, round, seam, reach, torso, FLOOR, TOP, D as draw };
