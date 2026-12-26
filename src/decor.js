// Storybook dressing shared by every set piece: thick moss, sprouts, round stones, twisted rope, log posts, lanterns, doors and lit windows.
import { LM, LIGHTS, THREE, merge, paint, xf, box, ball, torus, tube, lathe, leafGeo, addShape, boxS, ellipsoid, capsule, cylS, tubeS, height, rng, TAU, lerp, LIN } from './kit.js';
import { rockGeo } from './geo.js';
import { sheet, sprout, cloverTop, leafy, tuffet } from './flora.js';
import { n3, smooth, sat } from './util.js';

export const WOOD = '#8a5530', PALE = '#d9a566', ROPE = '#e0ab4e', GREY = '#b4abb0', BRASS = '#c8902e', MOSSY = [1, 1, 1];
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M4 = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);

// --- moss -------------------------------------------------------------------
// Lifts everything that faces up into a thick lumpy mat. `f` is the noise scale, `keep` can limit where it grows.
export function mossMat(g, { t = 0.1, from = 0.42, soft = 0.3, f = 1.7, seed = 1, keep = null, fringe = 14, w = 0.42, h = 0.3 } = {}) {
  const p = g.attributes.position, n = g.attributes.normal, N = p.count, K = new Float32Array(N), o = seed * 7.3, r = rng(seed + 5);
  for (let i = 0; i < N; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); K[i] = smooth(from, from + soft, n.getY(i) + 0.44 * n3(x * f + o, y * f, z * f)) * (keep ? keep(x, y, z) : 1); }
  const src = g.index ? g.index.array : Array.from({ length: N }, (_, i) => i), map = new Int32Array(N).fill(-1), pos = [], col = [], idx = [], edge = [];
  const put = (i) => { if (map[i] >= 0) return map[i]; const k = K[i], x = p.getX(i), y = p.getY(i), z = p.getZ(i), lump = 0.62 + 0.55 * Math.abs(n3(x * f * 3.1 + o, y * f * 3.1, z * f * 3.1)) + 0.3 * n3(x * f * 7, y * f * 7 + o, z * f * 7), d = k > 0.02 ? t * Math.pow(k, 0.42) * lump : -t * 0.4; pos.push(x + n.getX(i) * d, y + n.getY(i) * d + k * t * 0.25, z + n.getZ(i) * d); const c = (0.5 + 0.62 * Math.pow(k, 0.7)) * (0.72 + 0.45 * lump); col.push(c * 1.02, c, c * 0.8); return (map[i] = pos.length / 3 - 1); };
  for (let i = 0; i < src.length; i += 3) { const a = src[i], b = src[i + 1], c = src[i + 2]; if (Math.max(K[a], K[b], K[c]) < 0.03) continue; idx.push(put(a), put(b), put(c)); if (K[a] > 0.03 && K[a] < 0.75) edge.push(a); }
  if (!idx.length) return null; const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); m.setIndex(idx); m.computeVertexNormals();
  const cards = []; for (let j = 0; j < fringe && edge.length; j++) { const i = edge[r() * edge.length | 0]; cards.push(tuft([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)], w * (0.8 + r() * 0.5), h * (0.8 + r() * 0.5), t * 0.5, r() * 1.1, 0.25 + r() * 0.35)); }
  return { mat: m, fringe: cards.length ? merge(cards) : null };
}
// one ragged tuft cut from the painted moss: rooted at p, hanging down and away from the surface
function tuft(p, n, w, h, t, u, out) {
  A.set(...n); B.set(0, -1, 0).addScaledVector(A, A.y); if (B.lengthSq() < 0.02) B.set(1, 0, 0); B.normalize().addScaledVector(A, out).normalize(); C.crossVectors(B, A).normalize(); const N = A.clone(); A.crossVectors(C, B);
  const g = new THREE.PlaneGeometry(w, h); g.translate(0, h * 0.36, 0); sheet(g, (a, b) => [1.02 + a * 0.96, 1.985 - b * 0.96]); void u; g.applyMatrix4(M4.makeBasis(C, B, A).setPosition(p[0] + N.x * t, p[1] + N.y * t, p[2] + N.z * t)); const q = g.attributes.normal; for (let i = 0; i < 4; i++) q.setXYZ(i, N.x * 0.7, N.y * 0.7 + 0.5, N.z * 0.7); return paint(g, '#fff2a8', (x, y, z, i) => (i < 2 ? 1.25 : 0.8));
}
export const pebble = (seed, det = 2, flat = 0.72) => { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.2 * n3(x * 0.9 + seed * 3.1, y * 0.9, z * 0.9); p.setXYZ(i, x * k, y * k * flat, z * k * 0.9); } g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = merge([withN(g)]); m.computeVertexNormals(); return m; };
const withN = (g) => { g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); return g; };

// Bark texture runs along the wood: uv becomes (distance round, distance along). t marks tubes, whose uv is the other way about.
export function grain(g, round, long, t) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) { const a = u.getX(i), b = u.getY(i); u.setXY(i, (t ? b : a) * round, (t ? a : b) * long); } return g; }
// --- rope and logs ----------------------------------------------------------
// twisted cord: the dark strand steps one side round for every ring, so it winds
export function rope(pts, r, hex = ROPE, sides = 6) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = Math.max(4, Math.min(110, Math.round(c.getLength() / (r * 1.5)))), g = new THREE.TubeGeometry(c, n, r, sides, false), k = LIN(hex), p = g.attributes.position, col = [], P = c.getSpacedPoints(n);
  for (let i = 0; i <= n; i++) for (let j = 0; j <= sides; j++) { const s = (i + j) % 3, q = s ? 1.06 : 0.86, e = s === 0 ? 0.42 : s === 1 ? 1.12 : 0.92, v = i * (sides + 1) + j; p.setXYZ(v, P[i].x + (p.getX(v) - P[i].x) * q, P[i].y + (p.getY(v) - P[i].y) * q, P[i].z + (p.getZ(v) - P[i].z) * q); col.push(k[0] * e, k[1] * e, k[2] * e); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
export function coil(R, r, n = 3, hex = ROPE, seg = 14) { // lashings round a post along y
  const k = LIN(hex), L = []; for (let q = 0; q < n; q++) { const g = new THREE.TorusGeometry(R + r * 0.55, r, 5, seg), col = []; for (let j = 0; j <= 5; j++) for (let i = 0; i <= seg; i++) { const e = (i + j) % 3 ? 1.02 : 0.5; col.push(k[0] * e, k[1] * e, k[2] * e); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); L.push(xf(g, [0, (q - (n - 1) / 2) * r * 1.75, 0], [Math.PI / 2 + 0.05 * (q - 1), 0, 0])); } return merge(L);
}
export function log(a, b, r0, r1 = r0, hex = WOOD, s = 11) { // a peeled log with pale ringed ends
  const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length(), g = new THREE.CylinderGeometry(r1, r0, l, s, 3), p = g.attributes.position, n = g.attributes.normal, W = LIN(hex), E = LIN(PALE), seed = a[0] * 3 + a[2], col = [];
  for (let i = 0; i < p.count; i++) { const end = Math.abs(n.getY(i)) > 0.5, q = Math.hypot(p.getX(i), p.getZ(i)), an = Math.atan2(p.getZ(i), p.getX(i)); if (end) { const e = q < 0.01 ? 0.92 : 0.62; col.push(E[0] * e, E[1] * e, E[2] * e); } else { const k = 1 + 0.07 * Math.sin(an * 3 + seed) + 0.05 * Math.sin(an * 5 + p.getY(i)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); const e = 0.86 + 0.24 * Math.sin(an * 4 + seed * 2); col.push(W[0] * e, W[1] * e, W[2] * e); } }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, v.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g;
}

// A little stage standing somewhere in the world: everything on it is placed in its own frame (u right, v up, w forward).
export class Stage {
  constructor(b, x, z, yaw = 0, s = 1, y = height(x, z)) { this.b = b; this.x = x; this.y = y; this.z = z; this.yaw = yaw; this.s = s; this.c = Math.cos(yaw); this.n = Math.sin(yaw); }
  at(u, v, w) { const s = this.s; return [this.x + (u * this.c + w * this.n) * s, this.y + v * s, this.z + (-u * this.n + w * this.c) * s]; }
  gy(u, w) { const p = this.at(u, 0, w); return (height(p[0], p[2]) - this.y) / this.s; }
  add(mat, g, hex = '#ffffff', p = [0, 0, 0], r = [0, 0, 0], k = 1, fn) { if (!g) return this; if (mat === 'wbark' && this.s !== 1) grain(g, this.s, this.s); if (hex) paint(g, hex, fn); xf(g, p, r, k); xf(g, [this.x, this.y, this.z], [0, this.yaw, 0], this.s); this.b.add(mat, g, null); return this; }
  // solid things
  cap(a, b, r0, r1 = r0, m) { addShape(capsule(this.at(...a), this.at(...b), r0 * this.s, r1 * this.s, m)); return this; }
  ell(p, R, yaw = 0, m) { addShape(ellipsoid(...this.at(...p), R[0] * this.s, R[1] * this.s, R[2] * this.s, this.yaw + yaw, m)); return this; }
  hull(p, h, r = [0, 0, 0], e = 0.3, m) { addShape(boxS(this.at(...p), h.map((v) => v * this.s), [r[0], this.yaw + r[1], r[2]], e * this.s, m)); return this; }
  can(p, r0, r1, h, m) { const q = this.at(...p); addShape(cylS(q[0], q[1], q[1] + h * this.s, q[2], r0 * this.s, r1 * this.s, m)); return this; }
  pipe(p, r, len, th, m) { const q = this.at(...p); addShape(tubeS(q[0], q[1], q[2], r * this.s, len * this.s, this.yaw, th * this.s, false, m)); return this; }
  // garnish
  moss(g, o) { const m = mossMat(g, o); if (m) { this.add('moss', m.mat, null); if (m.fringe) this.add('card', m.fringe, null); } return this; }
  rock(p, R, seed, yaw = 0, o = {}) { const big = Math.max(...R) * this.s, P = [p, [0, yaw, o.tilt || 0], R], g = xf(rockGeo(seed, o.det ?? (big > 16 ? 4 : 3), 1), ...P); if (o.moss !== 0) this.moss(big > 3 ? xf(rockGeo(seed, big > 26 ? 5 : 4, 1), ...P) : g, { t: Math.min(...R) * 0.11, f: 1.7 / Math.max(...R), seed, fringe: Math.round((o.fringe ?? 16) * 1.7), w: R[0] * 0.3, h: R[0] * 0.3, from: o.moss ?? 0.42 }); const q = g.attributes.position; let top = 0, n = 0; for (let i = 0; i < q.count; i++) if (Math.hypot((q.getX(i) - p[0]) / R[0], (q.getZ(i) - p[2]) / R[2]) < 0.34 && q.getY(i) > p[1]) { top += q.getY(i) - p[1]; n++; } this.add('rock', g, o.hex || GREY); this.ell(p, [R[0] * 0.94, n ? top / n * 1.05 + (o.moss !== 0 ? Math.min(...R) * 0.05 : 0) : R[1] * 0.95, R[2] * 0.94], yaw); return this; }
  stones(l, hex = GREY) { l.forEach(([u, w, r, v], i) => { const y = v ?? this.gy(u, w); this.add('rock', pebble(i + (u * 3 | 0), r * this.s > 1.2 ? 2 : 1), hex, [u, y + r * 0.3, w], [0, i * 2.1, 0], r, () => 0.86 + (i * 37 % 10) * 0.03); if (r * this.s > 0.7) this.ell([u, y + r * 0.3, w], [r * 0.95, r * 0.7, r * 0.88], i * 2.1); }); return this; }
  sprouts(l) { l.forEach(([u, w, k, v, kind], i) => { const y = v ?? this.gy(u, w), g = kind === 'fern' ? tuffet() : kind === 'clover' ? xf(cloverTop(1), [0, 0.6, 0], [0.5, 0, 0]) : kind === 'grass' ? xf(blades(i), [0, 0, 0]) : sprout(4 + i % 3, i * 3 + (k * 7 | 0)); this.add('card', g, null, [u, y - 0.02, w], [0, i * 1.9 + u, 0], k); }); return this; }
  // built things
  log(a, b, r0, r1, hex, o = {}) { this.add('wood', log(a, b, r0, r1, hex, o.s), null); if (!o.ghost) this.cap(a, b, r0, r1 ?? r0); return this; }
  lash(p, R, r, n = 3, rot = [0, 0, 0], hex) { return this.add('cord', coil(R, r, n, hex), null, p, rot); }
  rope(pts, r, hex, sides) { return this.add('cord', rope(pts, r, hex, sides), null); }
  lantern(p, k = 1, o = {}) { // brass storm lantern: p is the middle of its base
    const pr = lathe([[0.001, 0], [0.66, 0], [0.7, 0.05], [0.7, 0.2], [0.6, 0.27], [0.56, 0.32], [0.001, 0.32]], 14), top = lathe([[0.001, 1.24], [0.6, 1.24], [0.68, 1.3], [0.66, 1.38], [0.46, 1.52], [0.3, 1.6], [0.3, 1.68], [0.2, 1.74], [0.001, 1.76]], 14), bars = [0, 1, 2, 3].map((i) => tube([[Math.sin(i * 1.571) * 0.52, 0.3, Math.cos(i * 1.571) * 0.52], [Math.sin(i * 1.571 + 0.35) * 0.68, 0.78, Math.cos(i * 1.571 + 0.35) * 0.68], [Math.sin(i * 1.571 + 0.7) * 0.54, 1.27, Math.cos(i * 1.571 + 0.7) * 0.54]], 0.05, 6, 4)), ring = tube([[-0.62, 1.42, 0], [-0.62, 1.9, 0], [0, 2.36, 0], [0.62, 1.9, 0], [0.62, 1.42, 0]], 0.055, 14, 5);
    this.add('metal', merge([pr, top, ...bars, ring]), o.hex || BRASS, p, [0, o.yaw || 0, 0], k, (x, y) => 0.78 + 0.3 * sat(y - 0.6)); this.add('glow', xf(ball(0.54, 12, 8), [0, 0.78, 0], [0, 0, 0], [1, 0.95, 1]), '#ffffff', p, [0, 0, 0], k); const q = this.at(p[0], p[1] + 0.8 * k, p[2]); LIGHTS.push({ x: q[0], y: q[1], z: q[2], r: o.r || Math.min(70, 16 * k * this.s), c: [2.1, 1.15, 0.38], night: o.night ?? 1 }); return this;
  }
  window(p, r, yaw = 0, pitch = 0, hex = '#a5672f', light = 1) { // round, cross-barred and lit from inside
    const f = merge([torus(r, r * 0.2, 6, 20), xf(box(r * 2, r * 0.14, r * 0.16, 0.02, 1), [0, 0, 0.02]), xf(box(r * 0.14, r * 2, r * 0.16, 0.02, 1), [0, 0, 0.02])]), g = new THREE.CircleGeometry(r * 0.98, 20); for (const [q, m, h] of [[f, 'wood', hex], [g, 'glow', '#ffffff']]) { xf(q, [0, 0, 0], [pitch, 0, 0]); this.add(m, q, h, p, [0, yaw, 0]); }
    if (light) { const q = this.at(p[0] + Math.sin(yaw) * r * 2, p[1], p[2] + Math.cos(yaw) * r * 2); LIGHTS.push({ x: q[0], y: q[1], z: q[2], r: r * this.s * 9, c: [1.6, 0.85, 0.28], night: 1 }); } return this;
  }
  door(p, w, h, yaw = 0, hex = '#8a4f28') { // boards under an arch, with a brass ring
    const n = 5, bw = w / n, L = []; for (let i = 0; i < n; i++) { const x = (i + 0.5) * bw - w / 2, H = h - w / 2 + Math.sqrt(Math.max(0, w * w / 4 - x * x)) * 0.98; L.push(paint(xf(new THREE.BoxGeometry(bw * 0.93, H, w * 0.1), [x, H / 2, 0]), hex, () => 0.8 + 0.14 * (i * 3 % 4))); }
    const S = [], R = w * 0.56, seg = 9; for (let i = 0; i < seg; i++) { const a = Math.PI * (i + 0.5) / seg; S.push(xf(box(R * Math.PI / seg * 1.02, w * 0.15, w * 0.2, w * 0.03, 1), [Math.cos(a) * R, h - w / 2 + Math.sin(a) * R, 0.02], [0, 0, a + Math.PI / 2])); } for (const s of [-1, 1]) for (let i = 0; i < 2; i++) S.push(xf(box(w * 0.15, (h - w / 2) / 2 * 0.97, w * 0.2, w * 0.03, 1), [s * R, (h - w / 2) * (0.25 + i * 0.5), 0.02])); const fr = merge(S); paint(fr, '#b9793c', (x, y) => 0.85 + 0.2 * Math.sin(x * 9 + y * 7));
    this.add('wood', merge([...L, fr]), null, p, [0, yaw, 0]); this.add('metal', merge([xf(torus(w * 0.09, w * 0.025, 5, 12), [w * 0.27, h * 0.42, w * 0.1]), xf(ball(w * 0.05, 8, 6), [w * 0.27, h * 0.42 + w * 0.08, w * 0.08])]), BRASS, p, [0, yaw, 0]); return this;
  }
  leaf(p, r, L, W, hex = '#86c23a', o = {}) { return this.add('leaf', xf(leafGeo({ len: L, w: W / 2, seg: o.seg || 9, cols: 6, cup: o.cup ?? -0.1, droop: o.droop ?? 0.22, curl: o.curl ?? 0.08, shape: o.shape }), [0, 0, 0], [0, 0, 0]), hex, p, r, 1, o.fn || ((x, y, z) => 0.72 + 0.4 * z / L)); }
  creeper(pts, n, k, seed = 1) { // a clover vine that follows a line of points
    const r = rng(seed), c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), q = new THREE.Vector3(); this.add('wood', tube(pts, k * 0.09, pts.length * 5, 5), '#5f7a28'); for (let i = 0; i < n; i++) { c.getPointAt((i + 0.4) / n, q); this.add('card', cloverTop(k * (0.8 + r() * 0.55)), null, [q.x + (r() - 0.5) * k, q.y + (r() - 0.3) * k * 0.6, q.z + k * 0.28 + r() * k * 0.2], [1.1 + (r() - 0.5) * 0.7, (r() - 0.5) * 1.1, r() * TAU]); } return this;
  }
}
const blades = (seed) => { const r = rng(seed + 40), l = []; for (let i = 0; i < 7; i++) l.push(xf(leafy(0.9 + r() * 0.5, 0.2, 1.25 - r() * 0.4), [0, 0, 0], [0, i / 7 * TAU + r() * 0.6, 0])); return merge(l); };
export { lerp, sat, smooth, n3 };
void LM; void MOSSY;
