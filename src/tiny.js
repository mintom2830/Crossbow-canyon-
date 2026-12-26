// The Tiny's body, sculpted piece by piece: leaf cap, flicked hair, freckles, chunky scarf, knitted jumper, leather pack, cargo shorts, laced boots.
// Every piece carries its finish in uv.x (the whole part picks the finish, the fraction runs across a strip) and a length or radius in uv.y; see `tiny` in materials.js.
import { THREE, S, sdfGeo, merge, paint, xf, ball, torus, tube, box, cyl } from './geo.js';
import { smin, smax, lerp, clamp, smooth, rng, TAU } from './util.js';
import { LIN } from './materials.js';
import { grad, settle } from './ant.js';

export const HIP = 0.68, LEG = 0.28, BIG = 1.08, ARM = 0.195, FORE = 0.195; // hip height, thigh and shin length, head size, upper arm and forearm
const SKIN = 0, KNIT = 1, YARN = 2, HIDE = 3, STRAP = 4, TWILL = 5, CAP = 6, LEAF = 7, HAIR = 8, GOLD = 9, EYE = 10, RIB = 11, PLAIN = 12, SOLE = 13, BOOT = 14;
const col = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, LIN(v)]));
export const C = col({ skin: '#ec9760', blush: '#e2704c', hair: '#7f4e2f', cap: '#86932b', vein: '#c0c65e', edge: '#a0ab3e', sprout: '#bcd23c', scarf: '#e0402a', coat: '#e39412', short: '#724938', boot: '#6e402b', sole: '#7d5437', lace: '#dd9c30', sock: '#f2dcb0', roll: '#43a49b', strap: '#74432a', pack: '#7c4a31', gold: '#dfa93e', thread: '#e6bd72' });
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k], mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], V = (a) => new THREE.Vector3(...a);
const tag = (g, id, y = 0.5) => { const n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = id + 0.5; a[i * 2 + 1] = y; } g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); return g; };
const dye = (g, c, id, y) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), p = g.attributes.position; for (let i = 0; i < n; i++) a.set(typeof c === 'function' ? c(p.getX(i), p.getY(i), p.getZ(i)) : c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return tag(g, id, y); };
const lump = (f, a, b, cell, c, id, y) => tag(sdfGeo(f, a, b, cell * 1.27, { col: c }), id, y); // 1.27: as few triangles as still look round
const rod = (pts, r, seg, sides, c, id, y, tp) => dye(tube(pts, r, seg, sides, tp), c, id, y);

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
// a flat strip that lies on a surface f: leather straps, belts
function strip(f, pts, w, th, seg, c, id, off = 0) {
  const P = pts.map((p) => settle(f, p, off + th * 0.5)), cv = curve(P), O = new THREE.Vector3(), X = new THREE.Vector3(); let len = 0; for (let i = 1; i < P.length; i++) len += Math.hypot(...P[i].map((v, k) => v - P[i - 1][k])); const wd = typeof w === 'function' ? w : () => w;
  const at = (v) => { const [p, t] = cv(v), n = grad(f, p.x, p.y, p.z, 0.02); O.set(...n).addScaledVector(t, -(O.dot(t))).normalize(); X.crossVectors(t, O).normalize(); return [p, X, O]; };
  const g = sheet(12, seg, (u, v) => { const [p, x, o] = at(v), a = u * TAU, cs = Math.cos(a), sn = Math.sin(a), q = Math.sign(cs) * Math.pow(Math.abs(cs), 0.42) * wd(v) * 0.5, h = Math.sign(sn) * Math.pow(Math.abs(sn), 0.55) * th * 0.5; return [p.x + x.x * q + o.x * h, p.y + x.y * q + o.y * h, p.z + x.z * q + o.z * h]; }, { id, c, uv: (u, v) => { const cs = Math.cos(u * TAU); return [0.5 + 0.5 * Math.sign(cs) * Math.pow(Math.abs(cs), 0.42), v * len]; } });
  g.userData.at = (v) => { const [p, x, o] = at(v), t = cv(v)[1]; return new THREE.Matrix4().makeBasis(x.clone(), new THREE.Vector3().crossVectors(o, x), o.clone()).setPosition(p.clone().addScaledVector(o, th * 0.5)); }; return g;
}
// a panel sewn onto a surface: a rounded rectangle that hugs it and stands proud by th
function panel(f, p, hw, hh, th, nx, ny, c, id, y, r = 0.35) {
  const m = lay(f, p).elements, edge = (t) => clamp(t / 0.84, -1, 1);
  return sheet(nx, ny, (u, v) => { const s = u * 2 - 1, t = v * 2 - 1, a = edge(s), b = edge(t), k = 1 - r * 0.3 * Math.max(0, a * a + b * b - 1), x = a * hw * k, z = b * hh * k, o = lerp(th, -0.006, clamp((Math.max(Math.abs(s), Math.abs(t)) - 0.84) / 0.16, 0, 1)); return settle(f, [m[12] + m[0] * x + m[4] * z, m[13] + m[1] * x + m[5] * z, m[14] + m[2] * x + m[6] * z], o); }, { id, c, uv: () => [0.5, y], flip: false });
}
// a frame standing on a surface: x across, y up, z out
const lay = (f, at, off = 0, e = 0.02) => { const p = settle(f, at, off), w = V(grad(f, ...p, e)), u = new THREE.Vector3(0, 1, 0).addScaledVector(w, -w.y); if (u.lengthSq() < 0.01) u.set(0, 0, 1).addScaledVector(w, -w.z); u.normalize(); return new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(u, w), u, w).setPosition(...p); };
const buckle = (w, h, r = 0.0062) => { const x = w / 2, y = h / 2, k = Math.min(x, y) * 0.3; const ring = curve([[-x + k, y, 0], [0, y, 0.002], [x - k, y, 0], [x, y - k, 0], [x, 0, 0.002], [x, -y + k, 0], [x - k, -y, 0], [0, -y, 0.002], [-x + k, -y, 0], [-x, -y + k, 0], [-x, 0, 0.002], [-x, y - k, 0]], true), P = Array.from({ length: 25 }, (_, i) => ring(i / 24)[0].toArray()); return merge([rod(P, r, 26, 6, C.gold, GOLD), rod([[0, y, 0.003], [0, 0, 0.008], [0, -y + 0.004, 0.006]], r * 0.62, 4, 5, C.gold, GOLD)]); };
const button = (r, c, id) => merge([xf(dye(cyl(r, r * 1.06, r * 0.7, 12), c, id), [0, 0, r * 0.3], [Math.PI / 2, 0, 0]), xf(dye(torus(r * 0.8, r * 0.26, 5, 14), mul(c, 1.15), id), [0, 0, r * 0.62])]);
const stitches = (f, pts, n, c = C.thread, len = 0.016, r = 0.0034) => { const cv = curve(pts), L = []; for (let i = 0; i < n; i++) { const v = (i + 0.5) / n, [p, t] = cv(v), q = settle(f, p.toArray(), r * 0.35), o = V(grad(f, ...q, 0.01)), y = t.clone().addScaledVector(o, -t.dot(o)).normalize(); L.push(dye(ball(1, 6, 4), c, PLAIN).scale(r, len / 2, r).applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, o), y, o).setPosition(...q))); } return merge(L); };

// --- head, measured from the neck (scaled up a touch when it is put on) ------------------------------
const HY = 0.272; // eye line
const skull = (x, y, z) => { const ax = Math.abs(x); let d = S.ell(x, y, z, 0, 0.292, -0.004, 0.176, 0.178, 0.18); d = smin(d, S.ell(x, y, z, 0, 0.207, 0.038, 0.142, 0.106, 0.136), 0.07); d = smin(d, S.ell(ax, y, z, 0.084, 0.2, 0.1, 0.062, 0.056, 0.062), 0.05); return smin(d, S.ell(x, y, z, 0, 0.226, 0.176, 0.026, 0.0235, 0.03), 0.014); };
const EAR = (x, y, z) => { const ax = Math.abs(x), u = ax - 0.176, w = z + 0.012 + (y - 0.21) * 0.2; let d = S.ell(u, y, w, 0.016, 0.21, 0, 0.026, 0.055, 0.04); return smax(d, -S.ell(u, y, w, 0.043, 0.214, 0.007, 0.0245, 0.036, 0.024), 0.012); };
const faceF = (x, y, z) => smin(Math.min(skull(x, y, z), S.cap(x, y, z, 0, -0.04, -0.012, 0, 0.16, -0.004, 0.06, 0.056)), EAR(x, y, z), 0.014);
const smile = (k) => settle(skull, [k * 0.06, 0.1705 + 0.0135 * k * k + (Math.abs(k) > 0.9 ? 0.0015 : 0), 0.2], 0);
const crown = { R: [0.217, 0.186, 0.23], at: [0, 0.37, -0.012], tilt: -0.25, end: 1.62 };
const dome = (a, k, o = 0) => { const p = k * crown.end, s = Math.sin(p), pf = 1 - 0.018 * Math.pow(Math.abs(Math.cos(a * 4)), 6) * s; return [Math.sin(a) * s * (crown.R[0] * pf + o), Math.cos(p) * (crown.R[1] + o), Math.cos(a) * s * (crown.R[2] * pf + o)]; };
// one lock of hair: grows from the first point, fattens, and flicks to a point
function lock(pts, w, th = 0.42, seg = 9, tone = 1) {
  const cv = curve(pts), O = new THREE.Vector3(), X = new THREE.Vector3(); return sheet(9, seg, (u, v) => { const [p, t] = cv(v); O.set(p.x, (p.y - 0.27) * 0.45, p.z + 0.01); O.addScaledVector(t, -O.dot(t) / t.lengthSq()).normalize(); X.crossVectors(t, O).normalize(); const a = u * TAU, r = w * (0.62 + 0.38 * Math.sin(Math.min(v / 0.4, 1) * Math.PI / 2)) * Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.16) / 0.84), 1.75)) + 0.0004, cs = Math.cos(a) * r, sn = Math.sin(a) * r * (th + 0.35 * v); return [p.x + X.x * cs + O.x * sn, p.y + X.y * cs + O.y * sn, p.z + X.z * cs + O.z * sn]; }, { end: 0.9, id: HAIR, c: (u, v) => mul(C.hair, tone * (0.82 + 0.45 * v) * (0.86 + 0.2 * Math.max(0, Math.sin(u * TAU)))), uv: (u, v) => [u, v] });
}
function hairdo() {
  const R = rng(11), L = [], ring = (a, y, o) => { const k = Math.sqrt(Math.max(0.12, 1 - Math.pow((y - 0.29) / 0.24, 2))); return [Math.sin(a) * (0.183 * k + o), y, Math.cos(a) * (0.19 * k + o) - 0.012]; };
  const fall = (a, y0, y1, out, w, turn, up, tone) => { const k = smooth(1.9, 2.7, Math.abs(a)); y1 -= 0.022 * k; out *= 1 - 0.45 * k; up *= 1 - 0.8 * k; turn *= 1 - 2.1 * k; L.push(lock([ring(a, y0, -0.012), ring(a + turn * 0.25, lerp(y0, y1, 0.4), 0.016), ring(a + turn * 0.62, lerp(y0, y1, 0.86), 0.03 + out * 0.3), ring(a + turn, y1 + up, 0.022 + out)], w, 0.44, 9, tone)); };
  // sides and back, three layers with the tips flicked out
  for (const s of [-1, 1]) {
    for (const [a, y0, y1, o, w, t, u] of [[1.1, 0.36, 0.262, 0.074, 0.034, 0.42, 0.016], [1.5, 0.37, 0.248, 0.096, 0.042, 0.4, 0.024], [1.95, 0.36, 0.236, 0.1, 0.044, 0.36, 0.026], [2.4, 0.34, 0.224, 0.09, 0.046, 0.3, 0.022], [2.85, 0.32, 0.21, 0.078, 0.046, 0.2, 0.016], [1.62, 0.29, 0.168, 0.078, 0.036, 0.4, 0.016], [2.08, 0.28, 0.146, 0.076, 0.042, 0.36, 0.018], [2.52, 0.26, 0.128, 0.066, 0.044, 0.3, 0.014], [2.95, 0.24, 0.114, 0.056, 0.044, 0.18, 0.01], [1.95, 0.2, 0.082, 0.05, 0.034, 0.34, 0.012], [2.4, 0.19, 0.06, 0.044, 0.038, 0.28, 0.01], [2.86, 0.18, 0.046, 0.034, 0.04, 0.14, 0.006]]) fall(s * (a + (R() - 0.5) * 0.06), y0, y1 + (R() - 0.5) * 0.012, o, w, s * t, u, 0.9 + R() * 0.22);
    // in front of the ear
    L.push(lock([[s * 0.168, 0.4, 0.075], [s * 0.189, 0.312, 0.086], [s * 0.189, 0.232, 0.088], [s * 0.172, 0.178, 0.122]], 0.032, 0.5, 9, 1));
    L.push(lock([[s * 0.14, 0.43, 0.115], [s * 0.178, 0.36, 0.122], [s * 0.192, 0.3, 0.112], [s * 0.2, 0.252, 0.125]], 0.029, 0.5, 9, 1.08));
  }
  // the fringe: a big lock over the brow and smaller ones swept to both sides
  for (const [p, w, k] of [[[[0.03, 0.47, 0.12], [0.026, 0.418, 0.186], [0.012, 0.36, 0.206], [-0.018, 0.292, 0.196]], 0.044, 1.06], [[[-0.02, 0.47, 0.12], [-0.05, 0.414, 0.182], [-0.092, 0.376, 0.18], [-0.142, 0.336, 0.146]], 0.037, 0.96], [[[0.07, 0.465, 0.11], [0.09, 0.415, 0.172], [0.116, 0.372, 0.168], [0.15, 0.318, 0.138]], 0.037, 0.98], [[[0.045, 0.47, 0.12], [0.056, 0.42, 0.186], [0.066, 0.378, 0.192], [0.074, 0.33, 0.184]], 0.03, 0.9], [[[-0.075, 0.46, 0.1], [-0.112, 0.408, 0.156], [-0.15, 0.362, 0.142], [-0.186, 0.316, 0.108]], 0.034, 1.04]]) L.push(lock(p, w, 0.4, 10, k));
  // what shows between the locks
  const scalp = (x, y, z) => Math.max(S.ell(x, y, z, 0, 0.292, -0.016, 0.19, 0.19, 0.19), smin(z - 0.1 + Math.max(0, 0.37 - y) * 1.05, 0.45 - y + (z < 0.1 ? 9 : 0), 0.02), 0.075 - y - z * 0.2);
  L.push(lump(scalp, [-0.22, 0.03, -0.24], [0.22, 0.5, 0.22], 0.018, () => mul(C.hair, 0.6), PLAIN)); return merge(L);
}
export function headGeo() {
  const L = [lump(faceF, [-0.24, -0.11, -0.2], [0.24, 0.49, 0.23], 0.0135, (x, y, z) => { const q = Math.exp(-(Math.pow((Math.abs(x) - 0.112) / 0.036, 2) + Math.pow((y - 0.205) / 0.027, 2))) * (z > 0.05 ? 0.55 : 0), n = Math.exp(-(x * x + (y - 0.222) * (y - 0.222)) / 0.0006) * (z > 0.17 ? 0.35 : 0), e = Math.abs(x) > 0.19 ? Math.exp(-(Math.pow((y - 0.214) / 0.026, 2) + Math.pow((z + 0.004) / 0.018, 2))) * 0.5 : 0; return mul(mix(C.skin, C.blush, Math.max(q, n, e)), (y < 0.09 ? 0.78 : 1) * (1 - 0.35 * e)); }, SKIN)];
  L.push(rod(Array.from({ length: 11 }, (_, i) => smile(i / 5 - 1)), 0.0034, 18, 5, LIN('#662a18'), PLAIN, 0.5, (t) => 0.55 + 0.6 * Math.sin(Math.PI * t)));
  for (const s of [-1, 1]) {
    L.push(dye(ball(0.0042, 6, 5), LIN('#a85430'), PLAIN).applyMatrix4(lay(skull, [s * 0.0615, 0.1845, 0.2], -0.0016))); // the corners of the smile
    const b = curve([[s * 0.046, 0.336, 0.19], [s * 0.076, 0.35, 0.18], [s * 0.106, 0.344, 0.165], [s * 0.132, 0.322, 0.14]].map((p) => settle(skull, p, 0.002))); L.push(sheet(8, 9, (u, v) => { const [p, t] = b(v), n = grad(skull, p.x, p.y, p.z), O = V(n), X = new THREE.Vector3().crossVectors(t, O).normalize(), r = (0.0125 - 0.005 * v) * Math.pow(Math.max(0, Math.sin(Math.PI * clamp(v * 0.9 + 0.07, 0, 1))), 0.45), a = u * TAU; return [0, 1, 2].map((k) => [p.x, p.y, p.z][k] + X.getComponent(k) * Math.cos(a) * r + O.getComponent(k) * Math.sin(a) * r * 0.55); }, { id: HAIR, c: mul(C.hair, 0.72), uv: (u, v) => [u, v * 0.5] }));
  }
  const R = rng(5), fr = [[0.07, 0.226], [0.088, 0.217], [0.108, 0.223], [0.099, 0.206], [0.123, 0.212], [0.079, 0.206], [0.137, 0.224], [0.052, 0.219], [0.06, 0.235], [0.117, 0.235]]; for (const s of [-1, 1]) for (const [x, y] of fr) if (R() > 0.12) L.push(dye(new THREE.CircleGeometry(0.0024 + R() * 0.0016, 6), mix(C.skin, LIN('#a04c22'), 0.62), PLAIN).applyMatrix4(lay(skull, [s * x + (R() - 0.5) * 0.008, y + (R() - 0.5) * 0.007, 0.2], 0.0009))); // freckles
  for (const [x, y] of [[-0.014, 0.243], [0.011, 0.246], [0.021, 0.234]]) L.push(dye(new THREE.CircleGeometry(0.0028, 6), mix(C.skin, LIN('#a04c22'), 0.5), PLAIN).applyMatrix4(lay(skull, [x, y, 0.2], 0.0009)));
  L.push(hairdo(), capGeo()); return merge(L).scale(BIG, BIG, BIG);
}
export const eyes = () => [-1, 1].map((s) => { const n = V(grad(skull, ...settle(skull, [s * 0.082, HY, 0.2]))), p = settle(skull, [s * 0.082, HY, 0.2], -0.0085), w = n.multiplyScalar(0.7).add(new THREE.Vector3(0, 0.02, 0.3)).normalize(), u = new THREE.Vector3(0, 1, 0).addScaledVector(w, -w.y).normalize(), g = ball(1, 20, 14).scale(0.0445, 0.0405, 0.0205), P = g.attributes.position, a = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { a[i * 2] = EYE + 0.5 + P.getX(i) / 0.0445 * 0.45; a[i * 2 + 1] = P.getY(i) / 0.0405; } dye(g, [1, 1, 1], EYE); g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); return { s, at: p.map((v) => v * BIG), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(u, w), u, w)), g: g.scale(BIG, BIG, BIG) }; });

export const gaspGeo = () => { const m = lay(skull, [0, 0.166, 0.2], -0.003); return dye(ball(1, 14, 10), LIN('#4a1610'), PLAIN).scale(0.021, 0.026, 0.0075).applyMatrix4(m).scale(BIG, BIG, BIG); }; // for long falls

// --- cap ----------------------------------------------------------------------------------------------
function capGeo() {
  const L = [sheet(40, 12, (u, v) => dome(u * TAU, Math.max(v, 0.002)), { id: CAP, c: (u, v) => mul(C.cap, 0.9 + 0.16 * v), uv: (u, v) => [u, v] })];
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU + 0.0; L.push(rod([0.04, 0.25, 0.5, 0.75, 0.96].map((k) => dome(a, k, 0.0015)), 0.0046, 12, 5, C.vein, PLAIN, 0.5, (t) => 0.75 + 0.45 * t)); }
  const rim = (a, o = 0, dy = 0) => { const p = dome(a, 1, o); p[1] += dy; return p; };
  L.push(sheet(44, 7, (u, v) => { const a = u * TAU, b = v * TAU, p = rim(a, 0.001 + Math.cos(b) * 0.0135, 0.007 + Math.sin(b) * 0.0195); return p; }, { id: CAP, c: (u, v) => mul(C.edge, 0.82 + 0.2 * Math.sin(v * TAU)), uv: (u) => [u, 3] }));
  for (let i = 0; i < 15; i++) { const a = (i + 0.35) / 15 * TAU, p = [-1, 0, 1].map((k) => { const q = rim(a + k * 0.088, 0.0165 - Math.abs(k) * 0.005, 0.017 + k * 0.006); return q; }); L.push(rod(p, 0.0066, 5, 6, C.thread, PLAIN, 0.5, (t) => 0.7 + 0.5 * Math.sin(Math.PI * t))); }
  // the peak: long in front, arched down at the sides, with a thick rolled edge
  const A = 1.22, peak = (u, s, h) => { const a = (u * 2 - 1) * A, e = Math.pow(Math.max(0, Math.cos(a / A * Math.PI / 2)), 0.5), p = rim(a, -0.004), x = Math.sin(a), l = 0.158 * e * s; return [p[0] + x * l * 0.8, p[1] - 0.004 - 0.075 * x * x * (0.35 + s * 0.65) - 0.2 * l * s + 0.012 * Math.sin(s * Math.PI) + h, p[2] + Math.cos(a) * l]; };
  L.push(sheet(30, 14, (u, v) => { const t = v * 2, r = 0.0115; if (t < 0.8) return peak(u, t / 0.8 * 0.95, r); if (t > 1.2) return peak(u, (2 - t) / 0.8 * 0.95, -r); const b = (t - 0.8) / 0.4 * Math.PI, p = peak(u, 0.95 + 0.05 * Math.sin(b), Math.cos(b) * r * 1.12); return p; }, { id: CAP, c: (u, v) => (v < 0.36 ? mul(C.cap, 1.06) : v < 0.62 ? C.edge : mul(C.cap, 0.62)), uv: (u, v) => [u, 3 + v] }));
  for (const u of [0.32, 0.44, 0.56, 0.68]) L.push(rod([0.1, 0.35, 0.6, 0.88].map((s) => peak(u + (u - 0.5) * s * 0.12, s, 0.0112)), 0.0027, 7, 4, C.vein, PLAIN, 0.5, (t) => 1.2 - 0.7 * t));
  return xf(merge(L), crown.at, [crown.tilt, 0, 0]);
}
export const SPROUT = (() => { const p = V([0, crown.R[1] - 0.004, 0]).applyEuler(new THREE.Euler(crown.tilt, 0, 0)); return [(p.x + crown.at[0]) * BIG, (p.y + crown.at[1]) * BIG, (p.z + crown.at[2]) * BIG]; })();
export function sproutGeo() {
  const L = []; for (const s of [-1, 1]) {
    const k = s < 0 ? 1.12 : 1, lean = s < 0 ? -0.6 : -0.25, stem = [[0, -0.012, 0], [s * 0.004, 0.022, 0], [s * 0.018, 0.05, 0.002], [s * 0.044, 0.07, 0.004]]; L.push(rod(stem, 0.0105, 9, 7, mul(C.sprout, 0.75), LEAF, 0, (t) => 1.05 - 0.4 * t));
    const cv = curve(s < 0 ? [[-0.036, 0.064, 0.004], [-0.09, 0.098, 0.006], [-0.15, 0.108, 0.01], [-0.215, 0.1, 0.018]] : [[0.036, 0.064, 0.004], [0.075, 0.112, 0], [0.125, 0.142, -0.006], [0.18, 0.156, -0.012]]), wide = (v) => 0.056 * k * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(clamp(v, 0, 1), 0.82))), 0.62) + 0.0015;
    L.push(sheet(16, 14, (u, v) => { const [p, t] = cv(v), T = t.clone().normalize(), Z = new THREE.Vector3(0, lean, 1); Z.addScaledVector(T, -Z.dot(T)).normalize(); const N = new THREE.Vector3().crossVectors(Z, T).normalize().multiplyScalar(s), a = u * TAU, x = Math.cos(a), w = wide(v), h = Math.sin(a) * Math.min(0.0085, w * 0.7) + 0.016 * x * x * (w / 0.056) - 0.004 * Math.exp(-x * x * 60) * (Math.sin(a) > 0 ? 1 : 0); return [p.x + Z.x * x * w + N.x * h, p.y + Z.y * x * w + N.y * h, p.z + Z.z * x * w + N.z * h]; }, { id: LEAF, c: (u, v) => mul(C.sprout, (Math.sin(u * TAU) > 0 ? 1 : 0.8) * (0.85 + 0.25 * v)), uv: (u, v) => [0.5 + 0.5 * Math.cos(u * TAU), 0.02 + v] }));
  } return merge(L);
}

// --- chest: jumper, collar panel, straps, scarf ------------------------------------------------------------
const prof = [[-0.075, 0.156], [-0.045, 0.162], [0, 0.156], [0.08, 0.148], [0.17, 0.142], [0.24, 0.13], [0.3, 0.098], [0.35, 0.066], [0.4, 0.05]], girth = (y) => { let i = 1; while (i < prof.length - 1 && prof[i][0] < y) i++; const a = prof[i - 1], b = prof[i], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return lerp(a[1], b[1], t); };
const torso = (x, y, z) => { const r = girth(y); let d = (Math.hypot(x / r, z / (r * 0.84)) - 1) * r * 0.86; d = Math.max(d, y - 0.38); return smin(d, S.ell(Math.abs(x), y, z, 0.118, 0.25, -0.004, 0.066, 0.066, 0.066), 0.05); };
const jumper = (x, y, z) => { let d = torso(x, y, z) - 0.0035 * Math.sin(Math.atan2(x, z) * 5 + y * 30) * smooth(0.16, 0, y); const hem = Math.max(torso(x, y, z) - 0.0125, Math.abs(y + 0.045) - 0.02); d = smin(Math.max(d, -0.05 - y), hem, 0.012); return smax(d, -Math.max(torso(x, y, z) + 0.016, y + 0.045), 0.006); };
const S1 = (s) => [[s * 0.088, 0.3, -0.13], [s * 0.092, 0.35, -0.06], [s * 0.093, 0.34, 0.03], [s * 0.092, 0.27, 0.12], [s * 0.096, 0.17, 0.14], [s * 0.112, 0.07, 0.13], [s * 0.142, 0.0, 0.08], [s * 0.17, -0.02, 0], [s * 0.145, -0.01, -0.09]];
export function chestGeo() {
  const L = [lump(jumper, [-0.21, -0.085, -0.17], [0.21, 0.4, 0.17], 0.0135, (x, y) => mul(C.coat, y < -0.026 ? 0.9 : 1), KNIT, 0.15)];
  L.push(panel(torso, [0, 0.215, 0.2], 0.027, 0.078, 0.0085, 8, 12, mul(C.coat, 0.86), KNIT, 0.15), stitches((x, y, z) => torso(x, y, z) - 0.0085, [[-0.019, 0.285, 0.2], [-0.019, 0.21, 0.2], [-0.018, 0.149, 0.2], [0, 0.144, 0.2], [0.018, 0.149, 0.2], [0.019, 0.21, 0.2], [0.019, 0.285, 0.2]], 19, C.thread, 0.0095, 0.0019)); for (const y of [0.262, 0.203]) L.push(button(0.0125, LIN('#7b4428'), HIDE).applyMatrix4(lay(torso, [0, y, 0.2], 0.0075)));
  for (const s of [-1, 1]) {
    const g = strip(jumper, S1(s), (v) => (v < 0.56 ? 0.056 : lerp(0.056, 0.036, smooth(0.56, 0.66, v))), 0.0145, 34, C.strap, STRAP, 0.001); L.push(g);
    const at = g.userData.at(0.455); L.push(buckle(0.072, 0.056).applyMatrix4(at.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.003)))); L.push(xf(dye(box(0.05, 0.02, 0.0095, 0.004, 2), mul(C.strap, 1.25), HIDE), [0, 0.001, 0.005]).applyMatrix4(at));
    L.push(xf(dye(box(0.064, 0.017, 0.012, 0.005, 2), mul(C.strap, 1.1), HIDE), [0, 0, 0.002]).applyMatrix4(g.userData.at(0.545)));
  }
  // three loose turns of scarf
  for (const [y, rx, rz, r, tx, tz, ph] of [[0.352, 0.128, 0.118, 0.045, 0.16, 0.05, 0], [0.403, 0.119, 0.111, 0.041, 0.05, -0.1, 2.1], [0.437, 0.108, 0.106, 0.036, 0.12, 0.08, 4]]) {
    const len = TAU * rx, f = (u, v) => { const a = v * TAU, b = u * TAU, q = 1 + 0.09 * Math.sin(a * 3 + ph) + 0.05 * Math.sin(a * 5 + ph * 2), R = r * q, h = Math.cos(b) * R, k = Math.sin(b) * R * 0.92, dx = Math.sin(a), dz = Math.cos(a), w = 0.006 * Math.sin(a * 2 + ph); return [dx * (rx + h + w), y + k + dz * -tx * rx + dx * tz * rx + 0.007 * Math.sin(a * 3 + ph), dz * (rz + h + w) + 0.004]; };
    L.push(sheet(12, 34, f, { id: YARN, c: (u, v) => mul(C.scarf, 0.8 + 0.24 * Math.sin(u * TAU) + 0.05 * Math.cos(u * TAU)), uv: (u, v) => [u, v * len] }));
  } return merge(L);
}
// Chitin Vest: overlapping beetle plates worn over the jumper
export function vestGeo() {
  const Y0 = -0.03, Y1 = 0.225, at = (u, y, o) => { const a = u * TAU, r = girth(y) + 0.027 + o; return [Math.sin(a) * r, y - 0.012 * Math.cos(a) * smooth(0.15, 0, y), Math.cos(a) * (girth(y) * 0.84 + 0.03 + o)]; }, H = LIN('#a8431c');
  return merge([sheet(36, 24, (u, v) => { const k = Math.min(v * 4, 3.999) % 1; return at(u, lerp(Y0, Y1, v), 0.011 * (1 - k) - 0.003); }, { id: PLAIN, c: (u, v) => mul(H, 0.45 + 0.75 * Math.sin(Math.PI * Math.min(1, ((v * 4) % 1) + 0.12))) }), ...[[Y0, 0.009], [Y1, 0.0]].map(([y, o]) => rod(Array.from({ length: 29 }, (_, i) => at(i / 28, y, o)), 0.0095, 40, 6, mul(LIN('#d8a24a'), 0.9), PLAIN)), ...[0.16, 0.095, 0.03].map((y) => dye(ball(0.011, 8, 6), C.gold, PLAIN).translate(...at(0, y, 0.006)))]);
}
// one loose end of the scarf, hanging down from its first joint; it bends smoothly because each row leans on two joints
export function tailGeo(n, L) {
  const len = n * L, w = (v) => lerp(0.062, 0.075, smooth(0, 0.3, v)), P = [sheet(18, n * 5, (u, v) => { const a = u * TAU, cs = Math.cos(a), sn = Math.sin(a), x = Math.sign(cs) * Math.pow(Math.abs(cs), 0.6) * w(v), h = Math.sign(sn) * Math.pow(Math.abs(sn), 0.7) * 0.0135; return [x, -v * len, h + 0.007 * Math.sin(x * 62 + v * 5) * smooth(0, 0.2, v)]; }, { id: YARN, c: (u, v) => mul(C.scarf, 0.93 + 0.1 * Math.sin(u * TAU)), uv: (u, v) => [0.5 + 0.5 * Math.cos(u * TAU), v * len] })];
  P.push(sheet(18, 1, (u, v) => { const a = u * TAU, cs = Math.cos(a), sn = Math.sin(a), k = 1 - v; return [Math.sign(cs) * Math.pow(Math.abs(cs), 0.6) * w(1) * Math.max(k, 0.01), -len, Math.sign(sn) * Math.pow(Math.abs(sn), 0.7) * 0.0135 * k + 0.007 * Math.sin(Math.sign(cs) * Math.pow(Math.abs(cs), 0.6) * w(1) * k * 62 + 5)]; }, { id: YARN, c: mul(C.scarf, 0.85), flip: true }));
  for (let i = 0; i < 7; i++) { const x = (i / 6 - 0.5) * 0.132, j = Math.sin(i * 2.4) * 0.006; P.push(rod([[x, -len + 0.006, 0], [x + j, -len - 0.03, 0.004 * Math.cos(i * 3)], [x + j * 2, -len - 0.072 - Math.abs(j), 0.002]], 0.0078, 5, 6, mul(C.scarf, 0.92), YARN, 0.5, (t) => (t < 0.12 ? 1.25 : 1 - 0.3 * t))); P.push(dye(ball(0.0056, 6, 4), mul(C.scarf, 0.9), PLAIN).translate(x + j * 2, -len - 0.073 - Math.abs(j), 0.002)); }
  const g = merge(P), p = g.attributes.position, m = p.count, ix = new Uint8Array(m * 2), wt = new Float32Array(m * 2); for (let i = 0; i < m; i++) { const s = clamp(-p.getY(i) / L, 0, n - 0.001), j = Math.floor(s), t = s - j; let a = j, b = j, k = 0; if (t < 0.5 && j > 0) { b = j - 1; k = 0.5 - t; } else if (t >= 0.5 && j < n - 1) { b = j + 1; k = t - 0.5; } ix[i * 2] = a; ix[i * 2 + 1] = b; wt[i * 2] = 1 - k; wt[i * 2 + 1] = k; } g.userData.sk = { ix, wt }; return g;
}

// --- backpack: measured from its middle, the back faces -z ----------------------------------------------------
const bag = (x, y, z) => { const b = 0.012 * Math.cos(clamp(y / 0.15, -1, 1) * 1.5) * Math.cos(clamp(x / 0.13, -1, 1) * 1.5); return S.box(x, y, z, 0, 0, 0, 0.128 + b * 0.5, 0.152, 0.074 + b, 0.05); };
const flap = (x, y, z) => { const e = 0.012 + 0.022 * Math.min(1, (x / 0.13) * (x / 0.13)); return smax(S.box(x, y, z, 0, 0.03, -0.006, 0.139, 0.136, 0.085, 0.055), Math.max(-(y - e), z - 0.052), 0.012); };
export function packGeo() {
  const Lx = [], hide = (k) => (x, y) => mul(C.pack, k * (0.92 + 0.5 * clamp(y, -0.15, 0.17))); Lx.push(lump(bag, [-0.16, -0.18, -0.12], [0.16, 0.18, 0.1], 0.0145, hide(0.96), HIDE)); Lx.push(lump(flap, [-0.17, -0.02, -0.12], [0.17, 0.19, 0.09], 0.0135, hide(1.18), HIDE));
  // the pocket low on the back, with its own flap
  const pk = (x, y, z) => S.box(x, y, z, 0, -0.077, -0.088, 0.084, 0.05, 0.03, 0.024), pf = (x, y, z) => smax(S.box(x, y, z, 0, -0.07, -0.09, 0.09, 0.05, 0.035, 0.026), -(y + 0.064 - 0.01 * Math.cos(x * 24)), 0.008); Lx.push(lump(pk, [-0.1, -0.14, -0.13], [0.1, -0.01, -0.04], 0.012, hide(1.12), HIDE), lump(pf, [-0.11, -0.09, -0.14], [0.11, -0.005, -0.04], 0.0115, hide(1.34), HIDE));
  // side pouches
  for (const s of [-1, 1]) { const q = (x, y, z) => S.box(x, y, z, s * 0.14, -0.062, -0.002, 0.03, 0.062, 0.05, 0.024), r = (x, y, z) => smax(S.box(x, y, z, s * 0.142, -0.05, -0.002, 0.034, 0.06, 0.055, 0.026), -(y + 0.042), 0.008); const X = s > 0 ? [0.1, 0.19] : [-0.19, -0.1]; Lx.push(lump(q, [X[0], -0.14, -0.07], [X[1], 0.02, 0.07], 0.012, hide(1.05), HIDE), lump(r, [X[0], -0.06, -0.08], [X[1], 0.03, 0.08], 0.0115, hide(1.3), HIDE)); const m = lay(q, [s * 0.2, -0.06, 0], 0.004); Lx.push(xf(dye(box(0.028, 0.075, 0.009, 0.004, 2), C.strap, HIDE), [0, 0, 0]).applyMatrix4(m), xf(buckle(0.044, 0.036, 0.0052), [0, -0.004, 0.006]).applyMatrix4(m)); }
  // two straps hold the flap down
  for (const s of [-1, 1]) { const g = strip((x, y, z) => Math.min(bag(x, y, z), flap(x, y, z), pk(x, y, z) + 0.0), [[s * 0.066, 0.17, 0.02], [s * 0.066, 0.17, -0.05], [s * 0.066, 0.11, -0.12], [s * 0.066, 0.05, -0.12], [s * 0.066, -0.012, -0.12]], 0.031, 0.0105, 16, mul(C.strap, 1.1), STRAP); Lx.push(g, xf(buckle(0.05, 0.042, 0.0056), [0, 0, 0.003]).applyMatrix4(g.userData.at(0.76)), xf(dye(box(0.028, 0.014, 0.0095, 0.004, 2), mul(C.strap, 1.5), HIDE), [0, 0, 0.004]).applyMatrix4(g.userData.at(0.76))); }
  Lx.push(stitches(flap, [[-0.122, 0.1, -0.12], [-0.12, 0.052, -0.12], [-0.07, 0.034, -0.12], [0, 0.026, -0.12], [0.07, 0.034, -0.12], [0.12, 0.052, -0.12], [0.122, 0.1, -0.12]], 20)); Lx.push(stitches(pf, [[-0.074, -0.035, -0.14], [-0.07, -0.05, -0.14], [0, -0.045, -0.14], [0.07, -0.05, -0.14], [0.074, -0.035, -0.14]], 13)); Lx.push(button(0.011, C.gold, GOLD).applyMatrix4(lay(pf, [0, -0.052, -0.14], 0)));
  // bedroll: a fat roll with the spiral showing at both ends
  const R = 0.063, H = 0.168, at = [0, 0.214, -0.006], roll = [sheet(26, 8, (u, v) => { const a = u * TAU, t = v * 2 - 1, e = Math.pow(Math.abs(t), 14), r = R * (1 + 0.025 * Math.sin(a * 2 + t * 3)) * (1 - 0.12 * e); return [t * H, Math.cos(a) * r, Math.sin(a) * r]; }, { id: KNIT, c: (u) => mul(C.roll, 0.94 + 0.08 * Math.sin(u * TAU * 2)), uv: () => [0.5, 0.06] })];
  for (const s of [-1, 1]) roll.push(sheet(26, 13, (u, v) => { const a = u * TAU * s, r = R * 0.88 * Math.max(v, 0.002), g = ((v * 3.3 - u * 1) % 1 + 1) % 1; return [s * (H + 0.004 - 0.011 * Math.pow(Math.abs(g * 2 - 1), 3) - 0.004 * v), Math.cos(a) * r, Math.sin(a) * r]; }, { id: KNIT, c: (u, v) => { const g = ((v * 3.3 - u) % 1 + 1) % 1; return mul(C.roll, 0.42 + 0.72 * (1 - Math.pow(Math.abs(g * 2 - 1), 3))); }, uv: () => [0.5, 0.06], flip: true }));
  for (const x of [-0.088, 0.088]) { roll.push(sheet(10, 26, (u, v) => { const a = v * TAU, b = u * TAU, r = R * 1.045 + 0.0065 * Math.sign(Math.sin(b)) * Math.pow(Math.abs(Math.sin(b)), 0.6); return [x + 0.0165 * Math.sign(Math.cos(b)) * Math.pow(Math.abs(Math.cos(b)), 0.45), Math.cos(a) * r, Math.sin(a) * r]; }, { id: STRAP, c: mul(C.strap, 1.1), uv: (u, v) => [0.5 + 0.5 * Math.sign(Math.cos(u * TAU)) * Math.pow(Math.abs(Math.cos(u * TAU)), 0.45), v * TAU * R] })); roll.push(xf(buckle(0.042, 0.034, 0.005), [x, 0.0, -R * 1.045 - 0.008], [0, Math.PI, 0])); }
  Lx.push(xf(merge(roll), at)); return merge(Lx);
}

// --- shorts, sleeves, hands, legs -----------------------------------------------------------------------------
export const hipsGeo = () => { const f = (x, y, z) => { let d = S.ell(x, y, z, 0, 0.035, 0, 0.146, 0.1, 0.122); d = smin(d, S.ell(Math.abs(x), y, z, 0.074, -0.035, -0.004, 0.09, 0.09, 0.106), 0.05); return d; }; return merge([lump(f, [-0.19, -0.15, -0.15], [0.19, 0.13, 0.15], 0.0155, () => C.short, TWILL, 0.13)]); };
const leg = (x, y, z) => { const r = lerp(0.089, 0.1, clamp(y / 0.2, 0, 1)); return Math.max((Math.hypot(x / r, z / (r * 0.98)) - 1) * r * 0.97, y - 0.2, -Math.hypot(Math.max(0, 0.03 - y), 0) - 0.05 - y); };
export function thighGeo(out) { // out: which way is outward along local x
  const cuff = (x, y, z) => { const r = Math.hypot(x, z); return Math.hypot(Math.max(Math.abs(r - 0.103) - 0.0045, 0), Math.max(Math.abs(y - 0.178) - 0.0235, 0)) - 0.009; }, body = (x, y, z) => { let d = S.ell(x, y, z, 0, 0, 0, 0.09, 0.09, 0.09); d = smin(d, leg(x, y, z) - 0.003 * Math.sin(Math.atan2(x, z) * 4 + y * 40) * smooth(0.02, 0.12, y), 0.02); return smax(Math.min(d, cuff(x, y, z)), -S.cap(x, y, z, 0, 0.185, 0, 0, 0.3, 0, 0.088, 0.1), 0.006); };
  const L = [lump(body, [-0.14, -0.11, -0.14], [0.14, 0.24, 0.14], 0.0145, (x, y, z) => mul(C.short, y > 0.145 ? (Math.hypot(x, z) < 0.092 ? 0.45 : 1.12) : 1), TWILL, 0.1), lump((x, y, z) => S.cap(x, y, z, 0, 0.12, 0, 0, LEG, 0, 0.062, 0.052), [-0.08, 0.04, -0.08], [0.08, 0.35, 0.08], 0.016, () => C.skin, SKIN)];
  const a = out * 1.05, X = Math.sin(a), Z = Math.cos(a), turn = (f) => (x, y, z) => f(x * Z - z * X, y, x * X + z * Z); // pockets face outward and a little forward
  const pk = turn((x, y, z) => S.box(x, y, z, 0, 0.078, 0.093, 0.045, 0.046, 0.017, 0.012)), pf = turn((x, y, z) => S.box(x, y, z, 0, 0.038, 0.097, 0.05, 0.0205, 0.0185, 0.0105)), bx = X * 0.095, bz = Z * 0.095;
  L.push(lump(pk, [bx - 0.07, 0.02, bz - 0.07], [bx + 0.07, 0.14, bz + 0.07], 0.0115, () => mul(C.short, 1.05), TWILL, 0.1), lump(pf, [bx - 0.075, 0.005, bz - 0.075], [bx + 0.075, 0.075, bz + 0.075], 0.0105, () => mul(C.short, 1.22), TWILL, 0.1), button(0.0092, C.gold, GOLD).applyMatrix4(lay(pf, [X * 0.2, 0.044, Z * 0.2], 0.0))); return merge(L);
}
export function shinGeo() { // local: +y runs down to the ankle, +z is the front
  const L = [lump((x, y, z) => smin(S.cap(x, y, z, 0, 0, 0, 0, 0.12, 0, 0.0525, 0.047), S.ell(x, y, z, 0, 0.002, 0.02, 0.034, 0.036, 0.034), 0.03), [-0.075, -0.075, -0.075], [0.075, 0.19, 0.08], 0.0145, () => C.skin, SKIN)];
  const sock = (r0, r1, y0, y1) => sheet(28, 8, (u, v) => { const a = u * TAU, r = lerp(r0, r1, v) * (1 - 0.1 * Math.pow(Math.abs(v * 2 - 1), 6)); return [Math.sin(a) * r, lerp(y0, y1, v), Math.cos(a) * r]; }, { id: RIB, c: C.sock, uv: (u, v) => [u, v] });
  L.push(sock(0.063, 0.06, 0.03, 0.15), sock(0.0705, 0.0705, 0.024, 0.074)); for (const y of [0.026, 0.0735]) L.push(dye(torus(0.0605, 0.0085, 6, 26), mul(C.sock, 0.95), RIB).rotateX(Math.PI / 2).translate(0, y, 0));
  const up = (x, y, z) => { const r = lerp(0.077, 0.074, clamp((y - 0.1) / 0.16, 0, 1)) + 0.004 * Math.exp(-Math.pow((y - 0.108) / 0.012, 2)); return (Math.hypot(x / r, (z - 0.002) / (r * 1.1)) - 1) * r * 0.95; };
  const shaft = (x, y, z) => { const top = 0.1 + 0.012 * Math.cos(Math.atan2(x, z) * 2), w = Math.atan2(Math.abs(x), z), split = 0.4 * smooth(0.235, 0.12, y); let d = smax(up(x, y, z), top - y, 0.012); d = smax(d, -(up(x, y, z) + 0.014 + (y > 0.19 ? 1 : 0)), 0.008); return smax(smax(d, y - 0.3, 0.02), (split - w) * 0.07 * (y < 0.235 && z > 0 ? 1 : 0) - (y < 0.235 && z > 0 ? 0 : 9), 0.006); };
  L.push(lump(shaft, [-0.1, 0.07, -0.105], [0.1, 0.32, 0.11], 0.0115, (x, y) => mul(C.boot, 0.92 + (y < 0.125 ? 0.28 : 0)), BOOT));
  L.push(lump((x, y, z) => { const t = up(x, y, z); return smax(Math.max(Math.abs(t + 0.009) - 0.0075, Math.abs(x) - 0.036 - 0.0), Math.max(0.075 - y + x * x * 9, y - 0.24, 0.02 - z), 0.008); }, [-0.055, 0.055, 0.01], [0.055, 0.255, 0.11], 0.0095, () => mul(C.boot, 0.86), BOOT)); // tongue
  const eye = (s, y) => settle(up, [s * (0.03 + 0.05 * (0.235 - y)), y, 0.12], 0.002), ROW = [0.126, 0.166, 0.206]; for (const s of [-1, 1]) for (const y of ROW) L.push(dye(torus(0.0078, 0.0034, 5, 12), C.gold, GOLD).applyMatrix4(lay(up, eye(s, y), 0.0025)), dye(new THREE.CircleGeometry(0.0062, 8), [0.02, 0.01, 0.006], PLAIN).applyMatrix4(lay(up, eye(s, y), 0.0015)));
  const lace = (a, b, h) => rod([a, [0, 1, 2].map((k) => lerp(a[k], b[k], 0.3) + (k === 2 ? h : 0)), [0, 1, 2].map((k) => lerp(a[k], b[k], 0.7) + (k === 2 ? h : 0)), b], 0.0056, 8, 6, C.lace, PLAIN); L.push(lace(eye(-1, ROW[0]), eye(1, ROW[0]), 0.013), lace(eye(-1, ROW[2]), eye(1, ROW[2]), 0.012)); for (const [a, b] of [[0, 1], [1, 2]]) for (const s of [-1, 1]) L.push(lace(eye(s, ROW[a]), eye(-s, ROW[b]), s > 0 ? 0.02 : 0.012));
  return merge(L);
}
const FLOOR = -0.05; // how far the tread sits under the ankle joint
export function bootGeo() { // measured from the ankle, toes to +z
  const plan = (x, z, g) => { const a = S.ell(x, 0, z, 0, 0, 0.098, 0.093 + g, 1, 0.098 + g), b = S.ell(x, 0, z, 0, 0, -0.012, 0.079 + g, 1, 0.088 + g); return smin(a, b, 0.06); };
  const up = (x, y, z) => { let d = S.ell(x, y, z, 0, 0.004, 0.105, 0.089, 0.078, 0.095); d = smin(d, S.ell(x, y, z, 0, 0.03, -0.012, 0.076, 0.1, 0.084), 0.05); d = smin(d, S.cap(x, y, z, 0, 0.06, 0.02, 0, 0.012, 0.09, 0.066, 0.066), 0.03); return smax(d, FLOOR + 0.03 - y, 0.008); };
  const sole = (x, y, z) => { const k = plan(x, z, 0.006), h = FLOOR + 0.012; let d = smax(k * 0.9, Math.abs(y - h) - 0.026, 0.012); const lug = Math.abs(((z / 0.036 % 1) + 1) % 1 - 0.5) * 0.036 - 0.0085; return smax(d, -Math.max(lug, y - (FLOOR + 0.004), -0.024 - k), 0.004); };
  const L = [lump(up, [-0.115, -0.05, -0.12], [0.115, 0.17, 0.225], 0.0135, (x, y, z) => mul(C.boot, 0.95 + 0.18 * smooth(0.05, 0.15, z)), BOOT), lump(sole, [-0.125, FLOOR - 0.025, -0.125], [0.125, 0.0, 0.23], 0.009, (x, y) => mul(C.sole, y > FLOOR + 0.028 ? 1.25 : y < FLOOR + 0.002 ? 0.72 : 1), SOLE)];
  const ring = (g, y) => Array.from({ length: 30 }, (_, i) => { const a = i / 30 * TAU, dx = Math.sin(a), dz = Math.cos(a); let r = 0.02; for (let k = 0; k < 40; k++) r -= plan(dx * r, 0.045 + dz * r, g) * 0.8; return [dx * r, y, 0.045 + dz * r]; }); L.push(rod([...ring(0.0045, FLOOR + 0.037), ring(0.0045, FLOOR + 0.037)[0]], 0.0066, 40, 5, mul(C.sole, 1.35), SOLE)); // the welt
  const cap = [-1.25, -0.9, -0.5, 0, 0.5, 0.9, 1.25].map((a) => settle(up, [Math.sin(a) * 0.12, 0.055 - 0.05 * Math.abs(a / 1.25) ** 1.5, 0.095 + 0.03 * Math.cos(a)], 0.0006)); L.push(rod(cap, 0.0042, 20, 5, mul(C.boot, 0.78), BOOT), stitches(up, cap.map((p) => [p[0], p[1] - 0.004, p[2] + 0.012]), 13, C.thread, 0.011, 0.0024));
  return merge(L);
}
// Sleeves run past the elbow (both halves end in the same round joint there) to a fat rolled cuff; little bare arm shows.
const folds = (x, y, z, k) => 0.0028 * Math.sin(y * 62 + Math.atan2(x, z) * 2) * k;
export const armGeo = () => lump((x, y, z) => S.cap(x, y, z, 0, 0, 0, 0, ARM, 0, 0.066, 0.065) - folds(x, y, z, smooth(0.03, 0.1, y)), [-0.1, -0.085, -0.1], [0.1, ARM + 0.085, 0.1], 0.0135, () => C.coat, KNIT, 0.07);
export const foreGeo = () => { const Y = 0.078, cuff = (x, y, z) => Math.hypot(Math.max(Math.abs(Math.hypot(x, z) - 0.0665) - 0.005, 0), Math.max(Math.abs(y - Y) - 0.017, 0)) - 0.0105, f = (x, y, z) => { let d = S.cap(x, y, z, 0, 0, 0, 0, Y, 0, 0.065, 0.066) - folds(x, y, z, smooth(0, 0.03, y)); d = Math.max(d, y - Y); return smax(Math.min(d, cuff(x, y, z)), -S.cap(x, y, z, 0, Y + 0.01, 0, 0, 0.3, 0, 0.056, 0.062), 0.006); };
  return merge([lump(f, [-0.1, -0.085, -0.1], [0.1, 0.13, 0.1], 0.0125, (x, y, z) => mul(C.coat, y > 0.05 ? (Math.hypot(x, z) < 0.06 ? 0.45 : 1.06) : 1), KNIT, 0.07), lump((x, y, z) => S.cap(x, y, z, 0, 0.06, 0, 0, FORE - 0.03, 0, 0.048, 0.037), [-0.07, 0.0, -0.07], [0.07, FORE + 0.03, 0.07], 0.014, () => C.skin, SKIN)]); };
export function handGeo(pd, fist) { // pd: which way the palm looks along local x; the thumb leads toward -z
  const F = [-0.0295, -0.0098, 0.0098, 0.0285], len = [0.64, 0.74, 0.7, 0.56], X = (v) => v * pd; const f = (x, y, z) => { let d = S.ell(x, y, z, 0, 0.226, 0, 0.0225, 0.043, 0.0385); d = smin(d, S.cap(x, y, z, 0, 0.18, 0, 0, 0.21, 0, 0.029, 0.027), 0.02);
    for (let i = 0; i < 4; i++) { const q = F[i], l = len[i]; const t = fist ? Math.min(S.cap(x, y, z, X(0.004), 0.254, q, X(0.03), 0.272, q, 0.0118, 0.0112), S.cap(x, y, z, X(0.03), 0.272, q, X(0.052), 0.252, q * 0.95, 0.0112, 0.0108), S.cap(x, y, z, X(0.052), 0.252, q * 0.95, X(0.044), 0.229, q * 0.9, 0.0108, 0.01)) : Math.min(S.cap(x, y, z, X(0.002), 0.254, q, X(0.007), 0.254 + 0.032 * l, q * 1.08, 0.0128, 0.0124), S.cap(x, y, z, X(0.007), 0.254 + 0.032 * l, q * 1.08, X(0.024), 0.254 + 0.062 * l, q * 1.08, 0.0124, 0.0108)); d = smin(d, t, 0.006); }
    return smin(d, fist ? Math.min(S.cap(x, y, z, X(0.008), 0.215, -0.034, X(0.036), 0.236, -0.05, 0.0145, 0.013), S.cap(x, y, z, X(0.036), 0.236, -0.05, X(0.062), 0.243, -0.03, 0.013, 0.0115)) : Math.min(S.cap(x, y, z, X(0.004), 0.208, -0.03, X(0.012), 0.238, -0.056, 0.0145, 0.0128), S.cap(x, y, z, X(0.012), 0.238, -0.056, X(0.019), 0.268, -0.06, 0.0128, 0.0105)), 0.012); };
  return lump(f, [-0.082, 0.14, -0.085], [0.082, 0.345, 0.06], 0.0064, () => C.skin, SKIN).translate(0, -0.226, 0).scale(1.1, 1.1, 1.1).translate(0, FORE - 0.017, 0);
}
