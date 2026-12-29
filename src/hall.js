// The great hall around the store: steel roof with glass strips, rings of light, big letters, the banner, rugs and the raised entrance.
import * as THREE from 'three';
import { Font } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import letters from '../assets/letters.json';
import { Kit, mat, lerp } from './kit.js';
import { sheet } from './photo.js';
import { S, TRUSS, COLUMNS, RINGS, RUGS, roofY, glassAt } from './storeplan.js';

const both = [-1, 1], TAU = Math.PI * 2;
export const gold = () => { const m = mat('brass', '#e9bf72'); m.metalness = 0.9; m.roughness = 0.24; return m; }, white = () => mat('paint', '#f1eee8'), steel = () => mat('paint', '#a39d93'), walnut = () => mat('wood', '#8a5230'), oak = () => mat('wood', '#b9783f'), warm = (e = 1.5) => mat('light', '#ffdca6', { e }), dark = () => mat('black', '#2c241f'), terrazzo = () => { const m = mat('terrazzo', '#e6ddd0'); m.envMapIntensity = 0.7; return m; };
const font = new Font(letters);
/** white letters standing off a wall. h: height of a capital */
export function word(text, h, depth = 0.09) { const g = new TextGeometry(text, { font, size: h / 0.72, depth, curveSegments: 5, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }); g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, 0); g.userData.w = b.max.x - b.min.x; return g; }
const lit = () => { const m = mat('paint', '#fffdf8'); m.emissive.set('#fff3e0'); m.emissiveIntensity = 0.55; return m; };
/** letters on a wall; ry turns them like the wall */
export function letterSign(k, text, h, x, y, z, ry = 0) { const g = word(text, h); k.add(g, lit(), x, y, z, { ry }); return g.userData.w; }

const inst = (group, geo, m, list, shadow) => { const o = new THREE.InstancedMesh(geo, m, list.length); list.forEach((q, i) => o.setMatrixAt(i, q)); o.computeBoundingSphere(); o.castShadow = !!shadow; group.add(o); return o; };
const one = (k) => { const g = k.build(); return g.children[0].geometry; };
const at = (x, y, z, ry = 0, s = 1) => new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z);

/** trusses, purlins, glazing bars, columns */
export function roof(group, k, { lite } = {}) {
  const st = steel(), t = new Kit(), n = 12, X = Array.from({ length: n + 1 }, (_, i) => lerp(-S.u, S.u, i / n)), low = (x) => S.eave - 0.35 + 1.55 * (1 - (x / S.u) ** 2), hi = (x) => roofY(x) - 0.1, sg = lite ? 4 : 6;
  for (let i = 0; i < n; i++) { const a = X[i], b = X[i + 1], m = (a + b) / 2; t.rod([a, hi(a), 0], [b, hi(b), 0], 0.055, st, { n: sg }); t.rod([a, low(a), 0], [b, low(b), 0], 0.045, st, { n: sg }); if (i) t.rod([a, low(a), 0], [a, hi(a), 0], 0.026, st, { n: 4 }); t.rod([i < n / 2 ? b : a, low(i < n / 2 ? b : a), 0], [i < n / 2 ? a : b, hi(i < n / 2 ? a : b), 0], 0.026, st, { n: 4 }); void m; }
  t.rod([-S.u, S.eave - 0.35, 0], [-S.u + 1.6, S.f1 + 3.6, 0], 0.001, st, { n: 3 });
  inst(group, one(t), st, TRUSS.map((z) => at(0, 0, z)));
  // along the hall: lattice girders over the columns, purlins under the roof
  const L = S.z1 - S.z0, zc = (S.z0 + S.z1) / 2; for (const x of [-10.8, -7.6, -1.1, 1.1, 7.6, 10.8]) k.box(0.07, 0.12, L, x, roofY(x) - 0.13, zc, st, { r: 0 }); k.box(0.12, 0.14, L, 0, S.ridge - 0.16, zc, st, { r: 0 });
  const g = new Kit(), D = 3.4; for (const x of both) { const X0 = x * (S.m + 0.16), y0 = low(X0) - 0.05, y1 = y0 - 0.75; g.rod([X0, y0, 0], [X0, y0, -D], 0.035, st, { n: 4 }); g.rod([X0, y1, 0], [X0, y1, -D], 0.035, st, { n: 4 }); for (let i = 0; i < 4; i++) g.rod([X0, i % 2 ? y1 : y0, (-D * i) / 4], [X0, i % 2 ? y0 : y1, (-D * (i + 1)) / 4], 0.02, st, { n: 4 }); }
  inst(group, one(g), st, TRUSS.slice(0, -1).map((z) => at(0, 0, z)));
  // the glass: bars both ways, frosted panes here and there, a curb round each strip
  const sl = Math.atan2(S.ridge - S.eave, S.u), bar = new Kit(), z0 = S.z0 + 0.8, z1 = S.z1 - 0.8, W = S.sky[1] - S.sky[0]; for (let i = 0; i <= 4; i++) { const x = S.sky[0] + (i / 4) * W; for (const s of both) k.box(i % 4 ? 0.05 : 0.2, i % 4 ? 0.07 : 0.26, z1 - z0, s * x, roofY(x) - (i % 4 ? 0.03 : 0.12), zc, i % 4 ? st : white(), { r: 0 }); }
  for (const s of both) { const a = s * S.sky[0], b = s * S.sky[1]; bar.rod([a, roofY(a), 0], [b, roofY(b), 0], 0.026, st, { n: 4 }); } const N = Math.floor((z1 - z0) / 1.13); inst(group, one(bar), st, Array.from({ length: N + 1 }, (_, i) => at(0, 0.02, z0 + i * 1.13)));
  const P = [], I = []; for (const s of both) for (let i = 0; i < 4; i++) for (let j = 0; j < N; j++) { const x0 = S.sky[0] + (i / 4) * W, x1 = x0 + W / 4, z = z0 + j * 1.13, xm = (x0 + x1) / 2, zm = z + 0.5, h = Math.abs(Math.sin(i * 12.9898 + j * 78.233 + (s > 0 ? 3 : 0)) * 43758.5453) % 1; if (h > 0.34) continue; const o = P.length / 3; for (const [x, q] of [[x0, z], [x1, z], [x1, z + 1.13], [x0, z + 1.13]]) P.push(s * x, roofY(x) + 0.02, q); I.push(o, o + 1, o + 2, o, o + 2, o + 3); void xm; void zm; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); pg.setIndex(I); const pm = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ color: '#e8f1f7', transparent: true, opacity: 0.42, side: 2, depthWrite: false })); pm.renderOrder = 1; group.add(pm); void sl; void glassAt;
  for (const z of COLUMNS) for (const s of both) { const x = s * (S.m + 0.16); k.box(0.2, low(x) + 0.05, 0.2, x, 0, z, white(), { r: 0.012 }); k.box(0.34, 0.1, 0.34, x, 0, z, white(), { r: 0 }); for (const q of both) k.rod([x, low(x) - 1.6, z], [x, low(x) - 0.3, z + q * 1.3], 0.035, st, { n: 5 }); k.rod([x, low(x) - 1.8, z], [x - s * 1.6, low(x - s * 1.6), z], 0.035, st, { n: 5 }); }
  // glazed gables
  for (const [z, f] of [[S.z0 + 0.02, 1], [S.z1 + 0.05, -1]]) { void f; for (let x = -12; x <= 12.1; x += 1.5) k.box(Math.abs(x) % 6 < 0.1 ? 0.12 : 0.05, roofY(x) - S.eave, 0.08, x, S.eave, z, st, { r: 0 }); for (const y of [S.eave, 10.7, 11.9]) { const w = (S.ridge - y) / ((S.ridge - S.eave) / S.u); k.box(w * 2, y === S.eave ? 0.3 : 0.06, 0.12, 0, y - (y === S.eave ? 0.15 : 0), z, st, { r: 0 }); } for (const s of both) k.rod([0, S.ridge - 0.05, z], [s * S.u, S.eave, z], 0.1, white(), { n: 6 }); }
  // small white bell lamps on long stems
  const b = new Kit(), wl = white(); b.lathe([[0.03, 0.2], [0.05, 0.17], [0.075, 0.12], [0.15, 0.02], [0.165, 0], [0.155, 0.004], [0.06, 0.12]], 0, 0, 0, wl, { n: lite ? 10 : 16 }); b.cyl(0.008, 0.008, 3.2, 0, 0.18, 0, wl, { n: 4 }); const lamp = [], bulb = new THREE.SphereGeometry(0.07, 10, 6); bulb.scale(1, 0.7, 1); bulb.translate(0, 0.03, 0);
  TRUSS.forEach((z, i) => { for (const x of i % 2 ? [-10.6, -6.6, 6.6, 10.6] : [-8.6, -2.6, 2.6, 8.6]) lamp.push(at(x, low(x) - 1.3 - 0.35 * ((i * 7 + Math.abs(x) * 3) % 3), z)); }); wl.side = 2; inst(group, one(b), wl, lamp); inst(group, bulb, mat('light', '#ffe9c8', { e: 5 }), lamp);
  // rings of light
  for (const [x, y, z, r] of RINGS) { const q = r > 2 ? 0.075 : 0.055, sq = (R, w, h, y0, m) => { const g2 = new THREE.LatheGeometry([[R - w, y0], [R + w, y0], [R + w, y0 + h], [R - w, y0 + h], [R - w, y0]].map((p) => new THREE.Vector2(...p)), lite ? 48 : 84); k.add(g2, m, x, y, z); }; sq(r, q, q * 1.9, 0, gold()); sq(r - q * 0.98, 0.012, q * 1.5, q * 0.2, mat('light', '#ffe2b0', { e: 4.6 })); sq(r, q * 0.72, 0.012, -0.011, mat('light', '#ffe2b0', { e: 5.2 })); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4, X1 = x + Math.cos(a) * r; k.rod([X1, y + q, z + Math.sin(a) * r], [X1, roofY(X1) - 0.1, z + Math.sin(a) * r], 0.006, st, { n: 4 }); } }
}

/** the tall fashion banner over the escalators */
export function banner(group, k, x, y, z, w = 5.5) {
  const h = w * (860 / 788), g = new THREE.PlaneGeometry(w, h, 16, 12), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(P.getX(i) * 1.1 + 0.4) * 0.05 + Math.sin(P.getX(i) * 2.7) * 0.012 * (1 - P.getY(i) / h)); g.computeVertexNormals();
  const t = sheet('banner.webp', (im) => { t.image = im; t.needsUpdate = true; }), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: 2, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.34, envMapIntensity: 0.8 })); m.position.set(x, y + h / 2, z); group.add(m); for (const q of [y - 0.03, y + h - 0.01]) k.box(w + 0.1, 0.05, 0.05, x, q, z, dark(), { r: 0 }); for (const s of both) k.rod([x + s * w * 0.46, y + h, z], [x + s * w * 0.46, roofY(x + s * w * 0.46) - 0.1, z], 0.008, dark(), { n: 4 });
}

let rugT;
/** a woven rug in faded reds and blues, drawn once */
export function rugTexture() {
  if (rugT) return rugT; const W = 640, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), P = ['#6e2f2c', '#3a3f4c', '#b89a76', '#8c4a38', '#cdb691', '#5d6258', '#7a3b36']; g.fillStyle = P[0]; g.fillRect(0, 0, W, H);
  const frame = (i, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.strokeRect(i, i, W - i * 2, H - i * 2); }; frame(5, 10, P[2]); frame(16, 8, P[1]); g.fillStyle = P[1]; g.fillRect(26, 26, W - 52, H - 52); frame(26, 3, P[4]);
  const rose = (x, y, r, a, b, d) => { for (let q = 0; q < 8; q++) { const t = (q / 8) * TAU; g.fillStyle = a; g.beginPath(); g.ellipse(x + Math.cos(t) * r * 0.62, y + Math.sin(t) * r * 0.62, r * 0.42, r * 0.2, t, 0, TAU); g.fill(); } g.fillStyle = b; g.beginPath(); g.arc(x, y, r * 0.42, 0, TAU); g.fill(); g.fillStyle = d; g.beginPath(); g.arc(x, y, r * 0.2, 0, TAU); g.fill(); };
  for (let x = 52; x < W - 30; x += 38) for (const y of [48, H - 48]) rose(x, y, 15, (x / 38 | 0) % 2 ? P[3] : P[2], P[4], P[0]); for (let y = 86; y < H - 60; y += 38) for (const x of [52, W - 52]) rose(x, y, 15, (y / 38 | 0) % 2 ? P[3] : P[2], P[4], P[0]);
  g.fillStyle = P[6]; g.fillRect(74, 74, W - 148, H - 148); g.strokeStyle = P[2]; g.lineWidth = 4; g.strokeRect(74, 74, W - 148, H - 148); g.strokeStyle = P[1]; g.lineWidth = 3; g.strokeRect(82, 82, W - 164, H - 164);
  for (let y = 104; y < H - 90; y += 34) for (let x = 104 + ((y / 34 | 0) % 2) * 22; x < W - 90; x += 44) rose(x, y, 11, [P[2], P[1], P[5], P[3]][(x * 3 + y) % 4 | 0], P[4], P[1]);
  const cx = W / 2, cy = H / 2; for (const [r, col] of [[128, P[4]], [120, P[1]], [100, P[3]], [92, P[0]], [64, P[2]], [56, P[1]]]) { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 64; i++) { const t = (i / 64) * TAU, q = r * (1 + 0.1 * Math.cos(t * 8)); g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * q * 1.25, cy + Math.sin(t) * q); } g.fill(); } for (let i = 0; i < 12; i++) { const t = (i / 12) * TAU; rose(cx + Math.cos(t) * 98, cy + Math.sin(t) * 78, 13, P[4], P[3], P[1]); } rose(cx, cy, 40, P[4], P[3], P[1]);
  const d = g.getImageData(0, 0, W, H), a = d.data; let s = 7; for (let i = 0; i < W * H; i++) { s = (s * 16807) % 2147483647; const y = (i / W) | 0, x = i % W, n = 0.8 + 0.3 * (s / 2147483647) + 0.05 * Math.sin(y * 0.9) + 0.07 * Math.sin(x * 0.013 + y * 0.021) * Math.cos(y * 0.011 - x * 0.007), fade = 0.36; for (let q = 0; q < 3; q++) { const v = a[i * 4 + q] * n; a[i * 4 + q] = v + (150 - q * 20 - v) * fade; } } g.putImageData(d, 0, 0);
  rugT = new THREE.CanvasTexture(c); rugT.colorSpace = THREE.SRGBColorSpace; rugT.anisotropy = 8; return rugT;
}
/** all rugs in one mesh, lit by the floor's own light */
export function rugs(group, lightMap) {
  const P = [], U = [], V = [], N = [], I = []; for (const [i, [x, z, w, d]] of RUGS.entries()) { const o = P.length / 3; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const X = x + (a - 0.5) * w, Z = z + (b - 0.5) * d; P.push(X, 0.014, Z); N.push(0, 1, 0); U.push(i % 2 ? 1 - a : a, b); V.push((X - S.x0) / (S.x1 - S.x0), (Z - S.z0) / (S.z1 - S.z0)); } I.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['uv1', V, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(I); const m = new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 1, lightMap, lightMapIntensity: Math.PI * 0.95, envMapIntensity: 0.12 }), o = new THREE.Mesh(g, m); o.receiveShadow = true; group.add(o); return o;
}

/** a trailing plant: glossy heart-shaped leaves, some hanging down on vines */
export function pothos(k, x, y, z, { r = 0.3, n = 60, vines = 4, drop = 0.8, leaf = 0.15, seed = 1, big } = {}) {
  let s = seed * 7919 + 13; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647), P = [], N = [], I = [], C = new THREE.Vector3(), T = new THREE.Vector3(), B = new THREE.Vector3(), U = new THREE.Vector3(), q = new THREE.Vector3();
  const blade = (c, dir, L) => { T.copy(dir).normalize(); B.set(-T.z, (R() - 0.5) * 0.5, T.x).normalize(); U.crossVectors(B, T).normalize(); if (U.y < 0) U.negate(); const o = P.length / 3, w = L * (big ? 0.34 : 0.42); for (const [t, a] of [[0, 0.0], [0.12, 0.72], [0.32, 1], [0.6, 0.78], [0.84, 0.36], [1, 0]]) for (const e of [-1, 0, 1]) { q.copy(c).addScaledVector(T, t * L).addScaledVector(B, e * a * w).addScaledVector(U, Math.abs(e) * a * w * 0.32 - t * t * L * 0.3); P.push(q.x, q.y, q.z); N.push(U.x - B.x * e * 0.35, U.y + 0.25, U.z - B.z * e * 0.35); } for (let i = 0; i < 5; i++) for (let e = 0; e < 2; e++) { const a = o + i * 3 + e; I.push(a, a + 1, a + 4, a, a + 4, a + 3); } };
  for (let i = 0; i < n; i++) { const a = i * 2.39996, e = 0.1 + 1.25 * R(), d = r * (0.25 + 0.75 * Math.sqrt(R())); C.set(x + Math.cos(a) * d * Math.cos(e) * 0.9, y + Math.sin(e) * r * (big ? 1.5 : 1.0) * R() + 0.02, z + Math.sin(a) * d * Math.cos(e) * 0.9); blade(C, T.set(Math.cos(a) * Math.cos(e), Math.sin(e) * 0.7 - 0.1, Math.sin(a) * Math.cos(e)).clone(), leaf * (0.7 + 0.6 * R())); }
  const stem = mat('leaf', '#5f8a3e'); for (let i = 0; i < vines; i++) { const a = R() * TAU, L = drop * (0.5 + 0.5 * R()), pts = [[x + Math.cos(a) * r * 0.6, y + 0.04, z + Math.sin(a) * r * 0.6], [x + Math.cos(a) * r * 1.02, y + 0.02, z + Math.sin(a) * r * 1.02]]; for (let j = 1; j <= 5; j++) pts.push([x + Math.cos(a + Math.sin(j) * 0.08) * r * (1.06 + 0.03 * Math.sin(j * 2 + i)), y - (L * j) / 5, z + Math.sin(a + Math.sin(j) * 0.08) * r * (1.06 + 0.03 * Math.cos(j * 2 + i))]); k.tube(pts, 0.004, stem, { seg: 18, n: 4 }); const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); for (let t = 0.15; t < 1; t += 0.085 / Math.max(0.35, L)) { cv.getPoint(t, C); const b = a + (R() - 0.5) * 2.6; blade(C.clone(), new THREE.Vector3(Math.cos(b), -0.55 + R() * 0.5, Math.sin(b)), leaf * (0.55 + 0.4 * R())); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); const m = mat('leaf', ['#3d6b2a', '#476f30', '#33602a'][Math.floor(seed) % 3]); m.roughness = 0.34; k.add(g, m); return k;
}
/** a stone pot */
export const pot = (k, x, y, z, r = 0.24, h = 0.36, m = mat('concrete', '#e2dcd1')) => { k.lathe([[0.001, 0], [r * 0.72, 0], [r * 0.8, h * 0.06], [r, h * 0.94], [r * 1.02, h], [r * 0.9, h], [r * 0.88, h * 0.86], [0.001, h * 0.86]], x, y, z, m, { n: 28 }); return y + h * 0.86; };
/** a folded pile. cols from the bottom up */
export function pile(k, x, y, z, cols, ry = 0, w = 0.34, d = 0.27, th = 0.052) { cols.forEach((c, i) => { const j = ((i * 7) % 5 - 2) * 0.006; k.soft(w, th * 1.12, d, x + j, y + i * th, z + j * 0.7, mat('cloth', c), { r: 0.022, dome: 0.1, ry: ry + j * 3 }); }); return y + cols.length * th; }

/** steps, handrails, plinths and plants at the front of the hall. Returns where things stand. */
export function entrance(k, L) {
  const T = S.t, tz = S.tz, P = S.p, tr = terrazzo(), wd = oak(), g = gold();
  k.box(6.7, T, S.z1 - 9.55, 0, 0, (S.z1 + 9.55) / 2, tr, { r: 0 }); k.box(S.tw * 2 + 0.1, T, 9.6 - tz, 0, 0, (9.6 + tz) / 2, tr, { r: 0 }); for (let i = 1; i < 3; i++) k.box(S.tw * 2 + 0.1, T * (1 - i / 3), 0.32, 0, 0, tz - 0.15 - (i - 1) * 0.3, tr, { r: 0.004 }); for (let i = 0; i < 3; i++) k.box(S.tw * 2 + 0.08, 0.004, 0.03, 0, T * (1 - i / 3) + 0.001, tz - i * 0.3 + (i ? 0.01 : 0) - 0.02, mat('metal', '#a59c8c'), { r: 0 });
  for (const s of both) { // handrails
    const x = s * 1.62, y = T + 0.88, w = 0.027; k.tube([[x, T, 9.2], [x, y - 0.2, 9.2], [x, y - 0.03, 9.13], [x, y, 8.95], [x, y, 8.3], [x, y, tz + 0.05], [x, y - 0.12, tz - 0.2], [x, 0.98, tz - 0.8], [x, 0.9, tz - 0.98], [x, 0.7, tz - 1.08], [x, 0, tz - 1.08]].map((p) => p), w, g, { seg: 90, n: 10 }); k.cyl(w * 0.86, w * 0.86, y - T, x, T, tz + 0.12, g, { n: 10 }); for (const [z, y0] of [[9.2, T], [tz + 0.12, T], [tz - 1.08, 0]]) k.cyl(0.05, 0.05, 0.012, x, y0, z, g, { n: 16 }); L.colliders.push([x - 0.04, tz - 1.12, x + 0.04, 9.24]);
  }
  // left: a long plinth for the first rack; right: steps of walnut for the mannequins
  k.box(4.5, P, 5.4, -4.2, 0, 6.8, wd, { r: 0.012 }); k.box(4.54, 0.02, 5.44, -4.2, P - 0.09, 6.8, walnut(), { r: 0 }); k.box(4.5, 0.08, 5.4, -4.2, 0, 6.8, dark(), { r: 0 });
  k.box(4.5, P, 5.4, 4.2, 0, 6.8, wd, { r: 0.012 }); k.box(4.5, 0.08, 5.4, 4.2, 0, 6.8, dark(), { r: 0 }); for (const [x, z, r] of [[2.95, 7.35, 0.62], [3.5, 5.75, 0.55], [3.6, 4.65, 0.5]]) { k.cyl(r, r, 0.1, x, P, z, wd, { n: 48 }); k.cyl(r + 0.004, r + 0.004, 0.012, x, P + 0.012, z, walnut(), { n: 48 }); }
  L.colliders.push([-6.45, 4.1, -1.95, 9.55], [1.95, 4.1, 6.45, 9.55], [-6.5, 9.55, -3.3, 11], [3.3, 9.55, 6.5, 11]); for (const s of both) k.box(3.2, 0.7, 1.45, s * 4.9, 0, 10.25, wd, { r: 0.01 });
  // folded piles on the walnut steps
  const N = ['#18233c', '#1d2b49', '#141d32'], C = ['#cfc5b1', '#c6baa2', '#d3cab8'], M = ['#451020', '#4f1424', '#3b0e1b'], G = ['#7f8183', '#8a8c8d', '#747678'], B = ['#131418', '#1a1b20', '#0f1013']; k.box(0.62, 0.05, 2.0, 2.3, P + 0.34, 6.15, wd, { r: 0.008 }); for (const z of [5.18, 7.12]) k.box(0.6, 0.34, 0.04, 2.3, P, z, wd, { r: 0 }); k.box(0.04, 0.34, 1.96, 2.58, P, 6.15, wd, { r: 0 });
  [[N, 4], [C, 3], [M, 4], [G, 4]].forEach(([c, n], i) => pile(k, 2.28, P + 0.39, 5.42 + i * 0.46, Array.from({ length: n }, (_, j) => c[j % 3]), Math.PI / 2, 0.36, 0.3)); [[G, 5], [B, 5], [N, 5], [B, 4]].forEach(([c, n], i) => pile(k, 2.26, P + 0.0, 5.42 + i * 0.46, Array.from({ length: n }, (_, j) => c[j % 3]), Math.PI / 2, 0.36, 0.3)); [[G, 5], [C, 3], [M, 4], [B, 5]].forEach(([c, n], i) => pile(k, 4.7, P, 4.8 + i * 0.7, Array.from({ length: n }, (_, j) => c[j % 3]), 0.1 * i, 0.42, 0.34));
  // green everywhere
  pothos(k, -2.3, pot(k, -2.3, P, 9.0, 0.24, 0.3) , 9.0, { r: 0.36, n: 70, leaf: 0.27, vines: 3, drop: 0.3, seed: 2, big: 1 }); k.box(0.62, 1.5, 0.62, -4.35, P, 6.0, walnut(), { r: 0.01 }); pothos(k, -4.35, pot(k, -4.35, P + 1.5, 6.0, 0.27, 0.42), 6.0, { r: 0.42, n: 110, leaf: 0.2, vines: 11, drop: 1.35, seed: 3 }); pothos(k, 2.35, pot(k, 2.35, P, 9.05, 0.26, 0.34), 9.05, { r: 0.36, n: 70, leaf: 0.25, vines: 3, drop: 0.3, seed: 4, big: 1 });
  pothos(k, 2.35, P + 0.02, 4.5, { r: 0.3, n: 90, leaf: 0.17, vines: 9, drop: 0.8, seed: 5 }); pothos(k, 2.7, P + 0.25, 4.45, { r: 0.4, n: 80, leaf: 0.18, vines: 0, seed: 6 }); for (const s of both) for (const [x, r] of [[4.2, 0.4], [5.6, 0.45]]) pothos(k, s * x, pot(k, s * x, 0.7, 10.3, 0.24, 0.34), 10.3, { r, n: 70, leaf: 0.26, vines: 3, drop: 0.5, seed: 7 + x, big: 1 });
}
/** brass pipe with rounded corners, along local x */
export function pipeRack(k, len, y) { const g = gold(), a = len / 2 + 0.12; k.tube([[-a, 0, 0], [-a, y * 0.5, 0], [-a, y - 0.16, 0], [-a + 0.045, y - 0.045, 0], [-a + 0.16, y, 0], [0, y, 0], [a - 0.16, y, 0], [a - 0.045, y - 0.045, 0], [a, y - 0.16, 0], [a, y * 0.5, 0], [a, 0, 0]], 0.03, g, { seg: 120, n: 12 }); for (const s of both) k.cyl(0.075, 0.075, 0.018, s * a, 0, 0, g, { n: 24 }); }
