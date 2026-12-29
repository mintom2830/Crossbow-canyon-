// Small modelling kit: paints and bakes primitives into one mesh, with optional rigid bones.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { noise3, clamp } from './util.js';
const cache = new Map();
const memo = (k, f) => { let g = cache.get(k); if (!g) cache.set(k, (g = f())); return g; };
const cc = new Map();
export const col = (h) => { let c = cc.get(h); if (!c) { const k = new T.Color(h); cc.set(h, (c = [k.r, k.g, k.b])); } return c; };
export const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** detail factor for round things: 1 is full, lower is lighter */
let K = 1; export const setDetail = (k) => (K = k); const seg_ = (s, m = 5) => (s <= m ? s : Math.max(m, Math.round(s * K)));
export const ball = (s0 = 14, s = seg_(s0, 6)) => memo('b' + s, () => new T.SphereGeometry(1, s, Math.max(6, Math.round(s * 0.7))));
export const ico = (d = 2) => memo('i' + d, () => { const g = new T.IcosahedronGeometry(1, d); g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = mergeVertices(g, 1e-4); m.setAttribute('normal', m.attributes.position.clone()); return m; });
export const gem = (d = 0) => memo('gem' + d, () => new T.IcosahedronGeometry(1, d).toNonIndexed ? flat(new T.IcosahedronGeometry(1, d)) : null);
export const flat = (g) => { const f = g.index ? g.toNonIndexed() : g.clone(); f.computeVertexNormals(); return f; };
export const cyl = (a, b, h, s = 12, open = false, hs = 1) => (s = seg_(s, 6), memo)(`c${a},${b},${h},${s},${open},${hs}`, () => new T.CylinderGeometry(a, b, h, s, hs, open));
export const cone = (r, h, s = 12) => memo(`k${r},${h},${s}`, () => new T.ConeGeometry(r, h, s, 1));
export const box = (w, h, d, r = 0.05, s = 2) => memo(`x${w},${h},${d},${r},${s}`, () => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01)));
export const cap = (r, l, s = 10) => memo(`p${r},${l},${s}`, () => new T.CapsuleGeometry(r, l, 4, s));
export const torus = (R, r, s = 8, t = 20, a = Math.PI * 2) => (s = seg_(s, 4), t = seg_(t, 8), memo)(`t${R},${r},${s},${t},${a}`, () => new T.TorusGeometry(R, r, s, t, a));
export const lathe = (pts, s0 = 16, s = seg_(s0, 8)) => new T.LatheGeometry(pts.map((p) => new T.Vector2(Math.max(0, p[0]), p[1])), s);
export const tube = (pts, r, seg = 10, rs = 7) => { seg = seg_(seg, 3); rs = seg_(rs, 4);
  const c = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), g = new T.TubeGeometry(c, seg, 1, rs, false), P = g.attributes.position, v = new T.Vector3(), q = new T.Vector3();
  for (let i = 0; i <= seg; i++) { const k = typeof r === 'function' ? r(i / seg) : r; c.getPointAt(i / seg, q); for (let j = 0; j <= rs; j++) { const n = i * (rs + 1) + j; v.fromBufferAttribute(P, n).sub(q).multiplyScalar(k).add(q); P.setXYZ(n, v.x, v.y, v.z); } }
  return g;
};
export const extrude = (pts, d, b = 0.04) => { const s = new T.Shape(pts.map((p) => new T.Vector2(p[0], p[1]))); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2, steps: 1, curveSegments: 6 }); g.translate(0, 0, -d / 2); return g; };
/** push the surface in and out with noise */
export const lump = (g, amp, fr = 2, seed = 0) => {
  const m = g.clone(), P = m.attributes.position, N = m.attributes.normal;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = (noise3(x * fr + seed, y * fr + seed * 1.7, z * fr - seed) - 0.5) * 2 * amp; P.setXYZ(i, x + N.getX(i) * k, y + N.getY(i) * k, z + N.getZ(i) * k); }
  m.computeVertexNormals(); return m;
};
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3(), N3 = new T.Matrix3();
export class Mesher {
  constructor() { this.P = []; this.N = []; this.C = []; this.A = []; this.B = []; this.I = []; this.base = null; }
  /** c: '#hex', ['#low','#high'] gradient, or fn(x,y,z,nx,ny,nz)->[r,g,b]. o: p r s m glow sway gloss b */
  add(g, c, o = {}) {
    const p = o.p || [0, 0, 0], r = o.r || [0, 0, 0], s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
    if (o.m) M.copy(o.m); else M.compose(V.set(...p), Q.setFromEuler(E.set(r[0], r[1], r[2], o.o || 'XYZ')), S.set(...s));
    if (this.base) M.premultiply(this.base);
    N3.getNormalMatrix(M); const flip = M.determinant() < 0;
    const A = g.attributes.position, B = g.attributes.normal, n0 = this.P.length / 3, n = A.count, glow = o.glow || 0, gloss = o.gloss || 0, sw = o.sway || 0, bone = o.b || 0;
    let y0 = 1e9, y1 = -1e9; const st = this.P.length;
    for (let i = 0; i < n; i++) { V.fromBufferAttribute(A, i).applyMatrix4(M); this.P.push(V.x, V.y, V.z); if (V.y < y0) y0 = V.y; if (V.y > y1) y1 = V.y; V.fromBufferAttribute(B, i).applyMatrix3(N3).normalize(); this.N.push(V.x, V.y, V.z); }
    const two = Array.isArray(c) && typeof c[0] === 'string', ca = two ? col(c[0]) : typeof c === 'string' ? col(c) : Array.isArray(c) ? c : null, cb = two ? col(c[1]) : null;
    for (let i = 0; i < n; i++) {
      const k = st + i * 3, x = this.P[k], y = this.P[k + 1], z = this.P[k + 2], ny = this.N[k + 1];
      const q = two ? mixc(ca, cb, (y - y0) / (y1 - y0 || 1)) : ca || c(x, y, z, this.N[k], ny, this.N[k + 2]);
      const sh = glow > 0.3 || o.flat ? 1 : 0.87 + 0.13 * ny; this.C.push(q[0] * sh, q[1] * sh, q[2] * sh);
      this.A.push(q.length > 3 ? q[3] : glow, typeof sw === 'function' ? sw(x, y, z) : sw, gloss); this.B.push(bone);
    }
    const ix = g.index; const c3 = ix ? ix.count : n;
    for (let i = 0; i < c3; i += 3) { const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, d = ix ? ix.getX(i + 2) : i + 2; if (flip) this.I.push(n0 + a, n0 + d, n0 + b); else this.I.push(n0 + a, n0 + b, n0 + d); }
    return this;
  }
  /** mirrored pair on x; bones b and b2 */
  pair(g, c, o) { this.add(g, c, o); const p = o.p || [0, 0, 0], r = o.r || [0, 0, 0]; return this.add(g, c, { ...o, p: [-p[0], p[1], p[2]], r: [r[0], -r[1], -r[2]], b: o.b2 ?? o.b }); }
  tri(pts, n, c, aux = [0, 0, 0], b = 0) { const s = this.P.length / 3; for (const p of pts) { this.P.push(...p); this.N.push(...n); this.C.push(...c); this.A.push(...aux); this.B.push(b); } for (let i = 1; i < pts.length - 1; i++) this.I.push(s, s + i, s + i + 1); return this; }
  at(p, ry = 0, s = 1, fn) { const o = this.base; const m = new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(s, s, s)); this.base = o ? o.clone().multiply(m) : m; fn(this); this.base = o; return this; }
  geo(skin = false) {
    const g = new T.BufferGeometry(), n = this.P.length / 3;
    g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.C, 3)); g.setAttribute('aux', new T.Float32BufferAttribute(this.A, 3));
    if (skin) { const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = this.B[i]; sw[i * 4] = 1; } g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); }
    g.setIndex(n > 65535 ? new T.Uint32BufferAttribute(this.I, 1) : new T.Uint16BufferAttribute(this.I, 1)); g.computeBoundingSphere(); return g;
  }
}
/** bones: [name, parentIndex, x, y, z] in model space */
export function rig(mesher, bones, mat, radius = 1.6) {
  const g = mesher.geo ? mesher.geo(true) : mesher, bs = bones.map(([n]) => { const b = new T.Bone(); b.name = n; return b; });
  bones.forEach(([, p, x, y, z], i) => { if (p < 0) bs[i].position.set(x, y, z); else { const q = bones[p]; bs[i].position.set(x - q[2], y - q[3], z - q[4]); bs[p].add(bs[i]); } });
  const m = new T.SkinnedMesh(g, mat); m.add(bs[0]); m.updateMatrixWorld(true); m.bind(new T.Skeleton(bs)); m.boundingSphere = new T.Sphere(new T.Vector3(0, radius * 0.5, 0), radius); m.castShadow = true; m.receiveShadow = true;
  return { mesh: m, geo: g, bones: Object.fromEntries(bs.map((b) => [b.name, b])) };
}
export { clamp };
