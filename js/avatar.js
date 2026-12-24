// Characters: one skinned mesh each, posed in code. The model faces +z, so its right hand is at -x.
import * as THREE from './vendor/three.module.min.js';
import { Geo, rbox, sph, cyl, ico, cone, torus, box } from './geo.js';
import { clamp, damp, dampAng, lerp, TAU, smooth } from './util.js';
import { itemGeo, itemMat, WEAPONS } from './items.js';

export const SKINS = [
  { id: 'juno', name: 'Juno Quill', level: 1, skin: '#d99a6c', hair: '#6d2f1d', top: '#e8dcc4', pants: '#4b5a68', boots: '#6b3f26', glove: '#8a5230', accent: '#1f9a92', hat: 'brim', hatC: '#c79a5e', hairS: 'braid', shawl: ['#1f9a92', '#f0c23c'], back: 'quiver' },
  { id: 'vane', name: 'Dusty Vane', level: 1, skin: '#a86b45', hair: '#2a1c16', top: '#7a4b34', pants: '#3b3330', boots: '#2e2624', glove: '#2e2624', accent: '#e07b2c', hat: 'hood', hatC: '#8f5a3c', scarf: '#e07b2c', goggles: true, coat: '#8f5a3c', back: 'bedroll' },
  { id: 'flint', name: 'Old Flint', level: 2, skin: '#e2a987', hair: '#dcd7cf', top: '#b8452e', pants: '#4a5f7c', boots: '#5a3a24', glove: '#c79a5e', accent: '#f0c23c', hat: 'miner', hatC: '#e0b13a', beard: true, straps: '#6b3f26', back: 'pack', wide: 1.14 },
  { id: 'goldie', name: 'Marigold', level: 3, skin: '#7c4a30', hair: '#1f1512', top: '#f0b429', pants: '#f0b429', boots: '#f4ead8', glove: '#f4ead8', accent: '#d8433b', hairS: 'puff', band: '#d8433b', scarf: '#d8433b', back: 'pack' },
  { id: 'prickle', name: 'Prickle', level: 4, skin: '#4f9a55', hair: '#f06a8a', top: '#4f9a55', pants: '#c9533a', boots: '#e8d9c0', glove: '#3f8246', accent: '#f06a8a', cactus: true, shades: true, back: 'quiver', wide: 1.08 },
  { id: 'tinker', name: 'Tinker-9', level: 6, skin: '#c07a4a', hair: '#c07a4a', top: '#3f8f96', pants: '#5a6468', boots: '#b8733f', glove: '#b8733f', accent: '#8ff0e0', robot: true, back: 'boiler', wide: 1.05 },
  { id: 'kestrel', name: 'The Kestrel', level: 8, skin: '#caa07c', hair: '#ffffff', top: '#2f5fa8', pants: '#f1ede4', boots: '#d8902c', glove: '#d8902c', accent: '#f6b93b', bird: true, shawl: ['#2f5fa8', '#f1ede4'], back: 'wings' },
  { id: 'dusk', name: 'Madame Dusk', level: 10, skin: '#ecc9b0', hair: '#e6e2f0', top: '#4a2b63', pants: '#2b1c3a', boots: '#1d1428', glove: '#1d1428', accent: '#f29cc0', hat: 'top', hatC: '#3a2150', hairS: 'long', coat: '#5a3478', scarf: '#f29cc0', back: 'quiver' },
];
export const skinById = (id) => SKINS.find((s) => s.id === id) || SKINS[0];

const B = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, armL: 5, foreL: 6, handL: 7, armR: 8, foreR: 9, handR: 10, thighL: 11, shinL: 12, footL: 13, thighR: 14, shinR: 15, footR: 16 };
const REST = [[0, 0.95, 0], [0, 1.08, 0], [0, 1.26, 0], [0, 1.5, 0], [0, 1.57, 0], [0.215, 1.43, 0], [0.225, 1.15, 0], [0.23, 0.9, 0], [-0.215, 1.43, 0], [-0.225, 1.15, 0], [-0.23, 0.9, 0], [0.1, 0.92, 0], [0.105, 0.51, 0], [0.108, 0.11, 0], [-0.1, 0.92, 0], [-0.105, 0.51, 0], [-0.108, 0.11, 0]];
const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15];
const UPARM = 0.28, FORE = 0.25;

function body(s) {
  const g = new Geo(true), w = s.wide || 1, H = B.head;
  const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
  const dark = (c, k = 0.72) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
  // Legs
  for (const [sg, T, S, F] of [[1, B.thighL, B.shinL, B.footL], [-1, B.thighR, B.shinR, B.footR]]) {
    const x = (v) => sg * v, p = s.pants, b = s.boots;
    g.loft([[0.95, 0.1, 0.098, 0.108, p, [[B.hips, 0.6], [T, 0.4]]], [0.86, 0.103, 0.1, 0.112, p, [[T, 0.85], [B.hips, 0.15]]], [0.7, 0.105, 0.086, 0.096, p, [[T, 1]]], [0.56, 0.106, 0.07, 0.078, p, [[T, 0.8], [S, 0.2]]], [0.5, 0.107, 0.068, 0.076, p, [[T, 0.45], [S, 0.55]]],
      [0.42, 0.107, 0.071, 0.08, p, [[S, 1]]], [0.34, 0.107, 0.082, 0.092, b, [[S, 1]]], [0.32, 0.107, 0.086, 0.096, dark(b, 1.2), [[S, 1]]], [0.29, 0.107, 0.076, 0.086, b, [[S, 1]]], [0.17, 0.108, 0.062, 0.072, b, [[S, 0.9], [F, 0.1]]], [0.09, 0.108, 0.066, 0.08, b, [[F, 1]]]]
      .map(([y, X, rx, rz, c, bb]) => ({ y, x: x(X), z: 0, rx: rx * (y > 0.4 ? w : 1), rz, c, b: bb })), 9);
    g.add(rbox(0.125, 0.1, 0.27, 0.045), b, { p: [x(0.11), 0.06, 0.05], bone: F }).add(rbox(0.135, 0.032, 0.285, 0.014), dark(b, 0.55), { p: [x(0.11), 0.016, 0.05], bone: F });
    if (!s.cactus) g.add(rbox(0.1, 0.11, 0.05, 0.02), dark(s.pants, 0.8), { p: [x(0.108), 0.52, 0.062], bone: S });
  }
  // Torso
  const t = s.top;
  g.loft([[0.85, 0.13, 0.105, s.pants, [[0, 1]]], [0.93, 0.178, 0.128, s.pants, [[0, 1]]], [1.0, 0.166, 0.12, s.pants, [[0, 0.8], [1, 0.2]]], [1.04, 0.152, 0.112, t, [[0, 0.4], [1, 0.6]]], [1.12, 0.15, 0.11, t, [[1, 1]]], [1.22, 0.172, 0.122, t, [[1, 0.4], [2, 0.6]]], [1.33, 0.196, 0.136, t, [[2, 1]]], [1.42, 0.198, 0.124, t, [[2, 1]]], [1.475, 0.14, 0.1, t, [[2, 1]]], [1.51, 0.075, 0.075, s.robot ? '#5a6468' : s.skin, [[2, 0.5], [3, 0.5]]], [1.58, 0.062, 0.066, s.robot ? '#5a6468' : s.skin, [[3, 0.5], [4, 0.5]]]]
    .map(([y, rx, rz, c, b]) => ({ y, x: 0, z: 0, rx: rx * w, rz: rz * (1 + (w - 1) * 1.4), c, b })), 12);
  g.add(rbox(0.36 * w, 0.055, 0.27 * w, 0.02), dark(s.boots), { p: [0, 1.0, 0], bone: 0 }).add(rbox(0.075, 0.07, 0.03, 0.012), s.accent, { p: [0, 1.0, 0.135 * w], bone: 0 });
  for (const x of [-0.15, 0.15]) g.add(rbox(0.07, 0.11, 0.07, 0.018), dark(s.boots, 0.9), { p: [x * w, 0.95, 0.09], bone: 0 });
  // Arms
  for (const [sg, U, F, Hd] of [[1, B.armL, B.foreL, B.handL], [-1, B.armR, B.foreR, B.handR]]) {
    const sl = s.sleeve || t, gl = s.glove, X = (v) => sg * v;
    g.loft([[1.475, 0.2, 0.05, 0.058, sl, [[2, 0.6], [U, 0.4]]], [1.44, 0.215, 0.076, 0.082, sl, [[U, 0.75], [2, 0.25]]], [1.36, 0.221, 0.073, 0.078, sl, [[U, 1]]], [1.22, 0.223, 0.06, 0.064, sl, [[U, 1]]], [1.15, 0.225, 0.056, 0.06, sl, [[U, 0.5], [F, 0.5]]], [1.08, 0.226, 0.057, 0.061, sl, [[F, 1]]], [1.03, 0.227, 0.052, 0.056, s.robot ? '#5a6468' : s.skin, [[F, 1]]], [1.01, 0.228, 0.06, 0.064, gl, [[F, 1]]], [0.94, 0.229, 0.052, 0.054, gl, [[F, 1]]], [0.9, 0.23, 0.04, 0.045, gl, [[F, 0.5], [Hd, 0.5]]]]
      .map(([y, x, rx, rz, c, b]) => ({ y, x: X(x * (y > 1.2 ? 1 + (w - 1) * 0.7 : 1)), z: 0, rx, rz, c, b })), 9);
    g.add(rbox(0.062, 0.1, 0.088, 0.026), gl, { p: [X(0.23), 0.845, 0.005], bone: Hd }).add(rbox(0.03, 0.06, 0.032, 0.012), gl, { p: [X(0.197), 0.855, 0.045], r: [0.4, 0, 0], bone: Hd });
    if (s.robot || s.id === 'juno' || s.id === 'vane') g.add(sph(0.098, 12, 8), s.robot ? '#b8733f' : s.id === 'juno' ? '#8a5230' : '#6b4a3a', { p: [X(0.228), 1.435, 0], s: [1, 0.72, 1], bone: U });
  }
  // Head
  if (s.robot) {
    g.add(rbox(0.27, 0.25, 0.25, 0.06), '#c98650', { p: [0, 1.72, 0], bone: H }).add(rbox(0.23, 0.1, 0.04, 0.02), '#22343a', { p: [0, 1.745, 0.12], bone: H });
    for (const x of [-0.055, 0.055]) g.add(sph(0.026, 10, 8), '#b8fff4', { p: [x, 1.745, 0.137], bone: H });
    for (let i = -2; i <= 2; i++) g.add(box(0.018, 0.045, 0.02), '#7a4a2c', { p: [i * 0.032, 1.645, 0.122], bone: H });
    g.add(cyl(0.012, 0.012, 0.14, 6), '#5a6468', { p: [0.06, 1.9, 0], bone: H }).add(sph(0.03, 8, 6), '#ff7a4a', { p: [0.06, 1.98, 0], bone: H }); for (const x of [-0.145, 0.145]) g.add(cyl(0.05, 0.05, 0.035, 10), '#3f8f96', { p: [x, 1.72, 0], r: [0, 0, Math.PI / 2], bone: H });
  } else {
    const c = s.skin;
    g.loft([[1.575, 0.05, 0.055, 0.03], [1.6, 0.088, 0.09, 0.03], [1.645, 0.116, 0.12, 0.016], [1.7, 0.13, 0.136, 0.005], [1.76, 0.134, 0.142, 0], [1.82, 0.122, 0.132, -0.004], [1.865, 0.088, 0.098, -0.008], [1.888, 0.04, 0.046, -0.01]].map(([y, rx, rz, z]) => ({ y, x: 0, z, rx, rz, c, b: [[H, 1]] })), 14);
    if (!s.bird) {
      const ey = 1.725, ez = 0.128;
      for (const x of [-0.05, 0.05]) {
        if (!s.shades && !s.goggles) g.add(sph(0.027, 10, 8), '#ffffff', { p: [x, ey, ez], s: [1, 1.15, 0.45], bone: H }).add(sph(0.0165, 8, 6), s.cactus ? '#1c2a1c' : '#3a2418', { p: [x * 0.95, ey - 0.002, ez + 0.009], s: [1, 1.15, 0.5], bone: H });
        g.add(rbox(0.05, 0.012, 0.016, 0.005), s.hairS === 'long' ? '#a49cb4' : s.hair, { p: [x * 1.04, ey + 0.045, ez + 0.006], r: [0, 0, x > 0 ? 0.12 : -0.12], bone: H });
      }
      g.add(rbox(0.03, 0.04, 0.036, 0.013), mix(c, '#ff9a80', 0.12), { p: [0, 1.685, 0.142], r: [-0.2, 0, 0], bone: H });
      g.add(rbox(0.052, 0.011, 0.014, 0.005), dark(c, 0.5), { p: [0, 1.645, 0.132], bone: H });
      if (!s.cactus) for (const x of [-0.134, 0.134]) g.add(sph(0.03, 8, 6), c, { p: [x, 1.71, -0.005], s: [0.5, 1, 0.8], bone: H });
    }
  }
  const hc = s.hair;
  if (s.hairS || s.beard || s.hat === 'brim') {
    if (s.hat !== 'hood') g.add(sph(0.152, 14, 9), hc, { p: [0, 1.775, -0.018], s: [0.98, 0.92, 1], bone: H, fn: (x, y, z, c) => (z > 0.075 && y < 1.82 ? new THREE.Color(s.skin) : c) });
    g.add(sph(0.128, 12, 9), hc, { p: [0, 1.69, -0.045], s: [1, 0.95, 0.92], bone: H });
  }
  if (s.hairS === 'braid') for (let i = 0; i < 5; i++) g.add(ico(0.046 - i * 0.004, 1), hc, { p: [0.03, 1.62 - i * 0.062, -0.155 - Math.sin(i) * 0.012], bone: i < 2 ? H : B.chest });
  if (s.hairS === 'puff') { for (const x of [-0.12, 0.12]) g.add(ico(0.115, 2), hc, { p: [x, 1.89, -0.03], jag: 0.1, bone: H }); g.add(torus(0.146, 0.018, 6, 20), s.band, { p: [0, 1.81, -0.004], r: [Math.PI / 2 - 0.16, 0, 0], bone: H }); }
  if (s.hairS === 'long') g.loft([[1.8, 0.14, 0.09, H], [1.65, 0.15, 0.075, H], [1.5, 0.155, 0.06, H], [1.32, 0.12, 0.045, B.chest], [1.2, 0.05, 0.03, B.chest]].map(([y, rx, rz, b]) => ({ y, x: 0, z: -0.1, rx, rz, c: hc, b: [[b, 1]] })), 10);
  if (s.beard) { g.loft([[1.68, 0.118, 0.06], [1.62, 0.115, 0.075], [1.54, 0.09, 0.06], [1.46, 0.05, 0.035], [1.43, 0.015, 0.012]].map(([y, rx, rz]) => ({ y, x: 0, z: 0.085, rx, rz, c: hc, b: [[H, 1]] })), 10); g.add(rbox(0.13, 0.032, 0.05, 0.015), hc, { p: [0, 1.665, 0.145], bone: H }); }
  if (s.hat === 'brim') { g.add(cyl(0.3, 0.31, 0.022, 22), s.hatC, { p: [0, 1.845, -0.01], r: [-0.08, 0, 0], bone: H, fn: (x, y, z, c, n) => c }); g.add(torus(0.3, 0.017, 6, 24), dark(s.hatC, 0.85), { p: [0, 1.848, -0.01], r: [Math.PI / 2 - 0.08, 0, 0], bone: H }); g.loft([[1.85, 0.158, 0.165], [1.93, 0.145, 0.15], [1.985, 0.12, 0.13], [1.99, 0.07, 0.09]].map(([y, rx, rz]) => ({ y, x: 0, z: -0.012, rx, rz, c: s.hatC, b: [[H, 1]] })), 14); g.add(cyl(0.16, 0.163, 0.036, 16), s.accent, { p: [0, 1.875, -0.012], bone: H }).add(cone(0.026, 0.2, 5), '#f7efe0', { p: [0.155, 1.95, -0.05], r: [-0.4, 0, -0.25], bone: H }); }
  if (s.hat === 'top') { g.add(cyl(0.225, 0.225, 0.02, 20), s.hatC, { p: [0, 1.85, -0.01], bone: H }).add(cyl(0.158, 0.146, 0.25, 18), s.hatC, { p: [0, 1.975, -0.01], bone: H }).add(cyl(0.152, 0.15, 0.045, 18), s.accent, { p: [0, 1.885, -0.01], bone: H }); g.add(sph(0.032, 8, 6), '#fff2c0', { p: [0.12, 1.89, 0.09], bone: H }); }
  if (s.hat === 'miner') { g.add(new THREE.SphereGeometry(0.172, 16, 8, 0, TAU, 0, Math.PI / 2), s.hatC, { p: [0, 1.8, -0.008], s: [1, 0.86, 1.04], bone: H }).add(cyl(0.2, 0.2, 0.018, 18), s.hatC, { p: [0, 1.805, 0.012], s: [1, 1, 1.1], bone: H }).add(cyl(0.042, 0.042, 0.05, 12), '#5a6468', { p: [0, 1.875, 0.155], r: [Math.PI / 2, 0, 0], bone: H }).add(cyl(0.034, 0.034, 0.055, 12), '#fff6c8', { p: [0, 1.875, 0.158], r: [Math.PI / 2, 0, 0], bone: H }); g.add(rbox(0.035, 0.05, 0.3, 0.015), dark(s.hatC, 0.85), { p: [0, 1.935, -0.01], bone: H }); }
  if (s.hat === 'hood') { g.add(new THREE.SphereGeometry(0.185, 16, 11), s.hatC, { p: [0, 1.745, -0.03], s: [0.97, 1.08, 1.02], bone: H, fn: (x, y, z, c) => c.multiplyScalar(z > 0.09 ? 0.45 : 1) }); g.add(torus(0.142, 0.026, 6, 20), dark(s.hatC, 0.85), { p: [0, 1.725, 0.085], r: [-0.1, 0, 0], s: [0.95, 1.14, 1], bone: H }); g.loft([[1.565, 0.05, 0.055, 0.03], [1.6, 0.088, 0.09, 0.05], [1.645, 0.112, 0.12, 0.04], [1.7, 0.122, 0.13, 0.03], [1.78, 0.115, 0.125, 0.03], [1.83, 0.08, 0.09, 0.03]].map(([y, rx, rz, z]) => ({ y, x: 0, z, rx, rz, c: y < 1.67 ? s.scarf : s.skin, b: [[H, 1]] })), 12); }
  if (s.goggles) { g.add(rbox(0.25, 0.034, 0.03, 0.01), '#3b2a20', { p: [0, 1.735, 0.128], bone: H }); for (const x of [-0.052, 0.052]) g.add(cyl(0.043, 0.043, 0.04, 14), '#c08a4a', { p: [x, 1.735, 0.152], r: [Math.PI / 2, 0, 0], bone: H }).add(cyl(0.033, 0.033, 0.046, 14), '#8ff0e0', { p: [x, 1.735, 0.152], r: [Math.PI / 2, 0, 0], bone: H }); }
  if (s.shades) { for (const x of [-0.052, 0.052]) g.add(rbox(0.085, 0.052, 0.022, 0.012), '#1c1822', { p: [x, 1.73, 0.142], bone: H }); g.add(rbox(0.26, 0.016, 0.02, 0.006), '#1c1822', { p: [0, 1.752, 0.136], bone: H }); }
  if (s.cactus) {
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; g.add(rbox(0.022, 0.24, 0.022, 0.008), '#79c06a', { p: [Math.sin(a) * 0.133, 1.76, Math.cos(a) * 0.14 - 0.002], bone: H, ...(Math.cos(a) > 0.7 ? { s: 0.01 } : {}) }); g.add(rbox(0.024, 0.34, 0.02, 0.008), '#79c06a', { p: [Math.sin(a) * 0.185, 1.27, Math.cos(a) * 0.128], bone: B.chest }); }
    for (let i = 0; i < 6; i++) { const a = i * 1.047; g.add(sph(0.05, 8, 6), '#f06a8a', { p: [Math.cos(a) * 0.055 + 0.04, 1.91, Math.sin(a) * 0.055], s: [1, 0.5, 1], bone: H }); } g.add(sph(0.034, 8, 6), '#ffd24f', { p: [0.04, 1.93, 0], bone: H });
  }
  if (s.bird) {
    g.add(sph(0.168, 16, 11), '#2f5fa8', { p: [0, 1.745, -0.012], s: [0.95, 1.05, 1.03], bone: H, fn: (x, y, z, c) => (z > 0.03 && y < 1.77 ? c.set('#f1ede4') : c) });
    g.add(cone(0.05, 0.16, 6), '#f6b93b', { p: [0, 1.7, 0.2], r: [Math.PI / 2 + 0.35, 0, 0], bone: H }); for (const x of [-0.072, 0.072]) g.add(sph(0.034, 10, 8), '#ffd24f', { p: [x, 1.765, 0.128], s: [1, 1, 0.5], bone: H }).add(sph(0.02, 8, 6), '#17202c', { p: [x, 1.765, 0.143], s: [1, 1, 0.5], bone: H });
    for (let i = 0; i < 4; i++) g.add(cone(0.032, 0.24, 5), i % 2 ? '#f1ede4' : '#2f5fa8', { p: [0, 1.94 - i * 0.035, -0.04 - i * 0.045], r: [-0.65 - i * 0.3, 0, 0], bone: H });
  }
  // Clothing
  if (s.shawl) g.loft([[1.53, 0.09, 0.095, 0], [1.48, 0.17, 0.13, 0], [1.43, 0.25, 0.158, 0], [1.37, 0.275, 0.178, 1], [1.345, 0.281, 0.185, 1], [1.29, 0.288, 0.195, 0], [1.24, 0.292, 0.202, 0], [1.235, 0.27, 0.185, 0]].map(([y, rx, rz, a]) => ({ y, x: 0, z: -0.005, rx: rx * w, rz, c: s.shawl[a], b: [[B.chest, 1]] })), 14, false, false);
  if (s.scarf) { g.add(torus(0.098, 0.044, 7, 16), s.scarf, { p: [0, 1.525, 0.008], r: [Math.PI / 2 + 0.12, 0, 0], bone: B.chest }); g.add(rbox(0.085, 0.3, 0.028, 0.012), s.scarf, { p: [0.09, 1.38, -0.15], r: [0.12, 0, 0.12], bone: B.chest }).add(rbox(0.075, 0.24, 0.028, 0.012), dark(s.scarf, 0.85), { p: [0.02, 1.4, -0.158], r: [0.16, 0, -0.08], bone: B.chest }); }
  if (s.coat) { const G = (y, rx, rz, b) => ({ y, x: 0, z: -0.012, rx: rx * w, rz, c: y < 0.6 ? dark(s.coat, 0.85) : s.coat, b }); g.loft([G(1.1, 0.158, 0.122, [[1, 1]]), G(1.0, 0.186, 0.142, [[0, 1]]), G(0.85, 0.215, 0.165, [[0, 1]]), G(0.68, 0.235, 0.19, [[0, 1]]), G(0.55, 0.246, 0.2, [[0, 1]])], 14, false, false); g.add(rbox(0.05, 0.4, 0.02, 0.008), s.accent, { p: [0, 1.25, 0.138], r: [-0.05, 0, 0], bone: B.chest }); }
  if (s.straps) for (const x of [-0.09, 0.09]) g.add(rbox(0.036, 0.44, 0.02, 0.008), s.straps, { p: [x, 1.25, 0.146], r: [-0.05, 0, 0], bone: B.chest }).add(rbox(0.036, 0.44, 0.02, 0.008), s.straps, { p: [x, 1.25, -0.15], bone: B.chest });
  // Back gear is what the player sees most.
  const c = B.chest, bk = -0.2 * (1 + (w - 1));
  if (s.back === 'quiver') {
    g.add(cyl(0.075, 0.058, 0.44, 12), '#7a4526', { p: [-0.05, 1.28, bk], r: [0.08, 0, 0.42], bone: c }).add(cyl(0.08, 0.08, 0.035, 12), s.accent, { p: [0.036, 1.475, bk + 0.016], r: [0.08, 0, 0.42], bone: c }).add(cyl(0.072, 0.072, 0.03, 12), s.accent, { p: [-0.09, 1.2, bk], r: [0.08, 0, 0.42], bone: c });
    for (const [x, z, h] of [[0, 0, 0], [0.035, 0.02, 0.02], [-0.03, 0.025, -0.01], [0.012, -0.03, 0.035]]) { const px = 0.085 + x, py = 1.58 + h, pz = bk + 0.03 + z; g.add(cyl(0.007, 0.007, 0.2, 5), '#e8d9c0', { p: [px - 0.02, py - 0.05, pz], r: [0.08, 0, -0.42 * -1], bone: c }); for (const r of [0, 1.57]) g.add(box(0.05, 0.085, 0.006), h > 0 ? '#f7efe0' : s.accent, { p: [px - 0.0, py + 0.02 * 1, pz], r: [0.08, r, -0.42 * -1], bone: c }); }
    g.add(rbox(0.045, 0.52, 0.02, 0.008), '#5c3620', { p: [0.0, 1.27, 0.14], r: [-0.04, 0, -0.66], bone: c });
  } else if (s.back === 'pack' || s.back === 'bedroll') {
    const pc = s.back === 'pack' ? '#7f6a4a' : '#5f4634';
    g.add(rbox(0.3, 0.34, 0.15, 0.05), pc, { p: [0, 1.27, bk - 0.01], bone: c }).add(rbox(0.31, 0.12, 0.165, 0.04), dark(pc, 0.82), { p: [0, 1.4, bk - 0.01], bone: c }).add(rbox(0.2, 0.13, 0.05, 0.02), dark(pc, 1.18), { p: [0, 1.2, bk - 0.1], bone: c }).add(rbox(0.05, 0.06, 0.02, 0.008), s.accent, { p: [0, 1.34, bk - 0.095], bone: c });
    g.add(cyl(0.065, 0.065, 0.42, 12), s.accent, { p: [0, 1.5, bk - 0.02], r: [0, 0, Math.PI / 2], bone: c }); for (const x of [-0.12, 0.12]) g.add(cyl(0.069, 0.069, 0.03, 12), '#3b2a20', { p: [x, 1.5, bk - 0.02], r: [0, 0, Math.PI / 2], bone: c });
  } else if (s.back === 'boiler') { for (const x of [-0.08, 0.08]) g.add(cyl(0.07, 0.07, 0.34, 12), '#b8733f', { p: [x, 1.28, bk], bone: c }).add(sph(0.07, 12, 8), '#d89a5c', { p: [x, 1.45, bk], bone: c }).add(cyl(0.073, 0.073, 0.03, 12), '#5a6468', { p: [x, 1.2, bk], bone: c }); g.add(sph(0.045, 10, 8), '#8ff0e0', { p: [0, 1.35, bk - 0.05], bone: c }); g.add(rbox(0.16, 0.12, 0.03, 0.02), '#2c6a70', { p: [0, 1.32, 0.135], bone: c }).add(sph(0.034, 10, 8), '#8ff0e0', { p: [0, 1.32, 0.15], bone: c }); }
  else if (s.back === 'wings') for (const x of [-1, 1]) for (let i = 0; i < 5; i++) g.add(rbox(0.085, 0.5 - i * 0.055, 0.024, 0.02), i % 2 ? '#f1ede4' : '#2f5fa8', { p: [x * (0.05 + i * 0.052), 1.2 + i * 0.022, bk + 0.035 - i * 0.004], r: [0.06, 0, x * (0.05 + i * 0.09)], bone: c });
  const out = g.build();
  out.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 2.6);
  return out;
}
const geos = {};
export const bodyGeo = (s) => geos[s.id] || (geos[s.id] = body(s));

function skinMat() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.userData.flash = { value: new THREE.Color(0, 0, 0) }; m.userData.fade = { value: 0 };
  m.onBeforeCompile = (s) => {
    s.uniforms.uFlash = m.userData.flash; s.uniforms.uFade = m.userData.fade;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvY = position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uFlash; uniform float uFade; varying float vY;')
      .replace('#include <opaque_fragment>', `
        float rim = pow( 1.0 - max( dot( normal, normalize( vViewPosition ) ), 0.0 ), 3.0 );
        outgoingLight += vec3( 1.0, 0.84, 0.62 ) * rim * 0.32 * ( 0.4 + 0.6 * smoothstep( 0.3, 1.6, vY ) ) + uFlash;
        if ( uFade > 0.0 ) { float e = vY * 0.52 - ( 1.0 - uFade ) * 1.08 + 0.05 * sin( vY * 60.0 + vViewPosition.x * 40.0 ); if ( e > 0.0 ) discard; outgoingLight += vec3( 0.5, 1.6, 1.5 ) * smoothstep( -0.16, 0.0, e ); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'cc-skin';
  return m;
}
let gliderGeo;
function makeGlider() {
  if (!gliderGeo) {
    const g = new Geo(), P = [], N = 14;
    for (let i = 0; i < N; i++) { const t = (i / (N - 1)) * 2 - 1, x = t * 1.9, sweep = Math.abs(t) * 0.85, y = 0.42 - t * t * 0.42; P.push([x, y, 0.75 - sweep], [x, y - 0.03 + 0.1 * (1 - Math.abs(t)), -0.55 - sweep * 0.55]); }
    const bg = new THREE.BufferGeometry(), pos = [], idx = [];
    for (const o of [0, -0.03]) for (const p of P) pos.push(p[0], p[1] + o, p[2]);
    const n = N * 2; for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, n + a, n + a + 2, n + a + 1, n + a + 1, n + a + 2, n + a + 3); }
    bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); const f = bg.toNonIndexed(); f.computeVertexNormals();
    g.add(f, '#ffffff', { p: [0, 2.35, 0], fn: (x, y, z, c) => { const s = Math.floor((x + 1.9) / 0.4225); return c.set(['#d8433b', '#f7efe0', '#1f9a92'][s % 3]); } });
    for (const x of [-0.5, 0.5]) g.add(cyl(0.018, 0.018, 0.86, 6), '#7c4c28', { p: [x * 0.8, 2.33, 0.1], r: [0, 0, x * -0.4] }); g.add(cyl(0.022, 0.022, 0.9, 6), '#5c3620', { p: [0, 1.95, 0.1], r: [0, 0, Math.PI / 2] }).add(cyl(0.025, 0.025, 1.7, 6), '#7c4c28', { p: [0, 2.74, 0.05], r: [Math.PI / 2 - 0.05, 0, 0] });
    gliderGeo = g.build();
  }
  const m = new THREE.Mesh(gliderGeo, itemMat); m.castShadow = true; return m;
}

const S = new THREE.Vector3(), Tg = new THREE.Vector3(), D = new THREE.Vector3(), Pl = new THREE.Vector3(), E = new THREE.Vector3(), DN = new THREE.Vector3(0, -1, 0), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), V1 = new THREE.Vector3();

export class Avatar {
  constructor(skin) {
    this.group = new THREE.Group(); this.pivot = new THREE.Group(); this.pivot.position.y = 1; this.group.add(this.pivot);
    this.bones = REST.map((r, i) => { const b = new THREE.Bone(); const p = PARENT[i] < 0 ? [0, 1, 0] : REST[PARENT[i]]; b.position.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]); b.userData.y0 = b.position.y; return b; });
    this.bones.forEach((b, i) => { if (PARENT[i] >= 0) this.bones[PARENT[i]].add(b); }); this.bones[B.head].scale.setScalar(1.13);
    this.mat = skinMat(); this.gun = new THREE.Mesh(itemGeo('pick'), itemMat); this.gun.castShadow = true; this.pivot.add(this.gun);
    this.setSkin(skin);
    this.ph = Math.random() * 6; this.t = Math.random() * 9; this.held = null; this.hip = 0; this.lean = 0; this.roll = 0; this.aimW = 0; this.land = 0; this.airT = 0; this.tilt = 0; this.gp = new THREE.Vector3(-0.15, 1.1, 0.25); this.gr = new THREE.Euler(); this.glider = null;
  }
  setSkin(skin) {
    this.skin = skin;
    if (this.mesh) { this.pivot.remove(this.mesh); this.mesh.skeleton.dispose(); }
    // Bones are bound in model space with the pivot removed.
    const m = new THREE.SkinnedMesh(bodyGeo(skin), this.mat); m.castShadow = true; m.receiveShadow = true;
    const inv = REST.map((r) => new THREE.Matrix4().makeTranslation(-r[0], -r[1], -r[2]));
    this.pivot.add(this.bones[0]);
    m.bind(new THREE.Skeleton(this.bones, inv), new THREE.Matrix4());
    m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 2.6); m.computeBoundingSphere = () => {};
    this.mesh = m; this.pivot.add(m);
  }
  hold(id, rarity = 0) { const k = id + rarity; if (this.held === k) return; this.held = k; this.heldId = id; this.gun.geometry = itemGeo(id, rarity); }
  ik(up, fore, hand, target, pole, handQ) {
    const u = this.bones[up], f = this.bones[fore], h = this.bones[hand];
    u.parent.updateWorldMatrix(false, false); S.setFromMatrixPosition(u.matrixWorld.multiplyMatrices(u.parent.matrixWorld, Q2M.makeTranslation(u.position.x, u.position.y, u.position.z)));
    D.subVectors(target, S); const L = clamp(D.length(), 0.12, UPARM + FORE - 0.004); D.normalize();
    const a = (UPARM * UPARM + L * L - FORE * FORE) / (2 * L), k = Math.sqrt(Math.max(0, UPARM * UPARM - a * a));
    Pl.copy(pole).addScaledVector(D, -pole.dot(D)).normalize(); E.copy(S).addScaledVector(D, a).addScaledVector(Pl, k); Tg.copy(S).addScaledVector(D, L);
    u.parent.getWorldQuaternion(Q1); const inv = Q1.invert();
    Q2.setFromUnitVectors(DN, V1.subVectors(E, S).normalize()); u.quaternion.copy(inv).multiply(Q2);
    const wq = Q2.clone().invert(); Q2.setFromUnitVectors(DN, V1.subVectors(Tg, E).normalize()); const fq = Q2.clone(); f.quaternion.copy(wq).multiply(Q2);
    if (handQ) h.quaternion.copy(fq.invert()).multiply(handQ); else h.quaternion.identity();
  }
  // s: mx,mz local move, speed, grounded, crouch, sprint, pitch, aim, fireT, swing, reload, air, swim, use, dance, down
  update(dt, s) {
    const b = this.bones, t = (this.t += dt); for (const x of b) x.rotation.set(0, 0, 0);
    const sp = s.speed || 0, mv = clamp(sp / 6.5, 0, 1.35), moving = sp > 0.4;
    let a = moving ? Math.atan2(s.mx || 0, s.mz ?? 1) : 0, dir = 1; if (Math.abs(a) > 1.75) { a -= Math.sign(a) * Math.PI; dir = -1; }
    this.hip = dampAng(this.hip, a * 0.85, 12, dt); this.ph += dt * dir * (2.2 + sp * 1.42) * (moving ? 1 : 0); this.run = damp(this.run || 0, moving && s.grounded ? mv : 0, 12, dt);
    this.crouchW = damp(this.crouchW || 0, s.crouch ? 1 : 0, 12, dt); this.airW = damp(this.airW || 0, s.grounded || s.air || s.swim ? 0 : 1, 10, dt);
    if (s.grounded && !this.wasG) this.land = Math.min(1, (s.landV || 5) / 14); this.wasG = s.grounded; this.land = damp(this.land, 0, 9, dt);
    const R = this.run, C = this.crouchW, A = this.airW, ph = this.ph, sprint = s.sprint && R > 0.5 ? 1 : 0; this.spr = damp(this.spr || 0, sprint, 8, dt);
    const weaponish = WEAPONS[this.heldId]; this.aimW = damp(this.aimW, s.aim && weaponish ? 1 : 0, 16, dt);
    const drop = 0.3 * C + 0.16 * this.land + 0.02; b[0].position.y = b[0].userData.y0 - drop - Math.abs(Math.sin(ph)) * -0.05 * R + Math.sin(t * 2) * 0.004;
    b[0].rotation.set(0.1 * R + 0.12 * this.spr, this.hip, Math.sin(ph) * 0.05 * R);
    const bend = Math.acos(clamp(1 - drop / 0.82, -1, 1));
    for (const [T, sg] of [[B.thighL, 1], [B.thighR, -1]]) {
      const p = sg > 0 ? ph : ph + Math.PI, sw = Math.sin(p), amp = 0.75 + 0.22 * this.spr;
      let th = -sw * amp * R - bend - 0.16 * R, sh = bend * 1.9 + R * (0.22 + (1.15 + 0.35 * this.spr) * Math.max(0, Math.cos(p)) + 0.25 * Math.max(0, -Math.cos(p)));
      let side = 0.05 * sg * (1 - R) + 0.07 * C * sg;
      if (A > 0.01) { th = lerp(th, sg > 0 ? -0.95 : -0.1, A); sh = lerp(sh, sg > 0 ? 1.35 : 0.75, A); side = lerp(side, 0.08 * sg, A); }
      b[T].rotation.set(th, 0, side); b[T + 1].rotation.x = sh; b[T + 2].rotation.x = -(th + sh) * lerp(0.95, 0.5, R) * (1 - A * 0.5) + 0.1 * A;
    }
    const pitch = s.pitch || 0, tw = weaponish ? lerp(-0.12, -0.42, this.aimW) : 0;
    const breathe = Math.sin(t * 2.1) * 0.014;
    b[1].rotation.set(0.05 + 0.16 * C + 0.08 * R + breathe - pitch * 0.25 * this.aimW, -this.hip * 0.5 + tw * 0.4 + Math.sin(ph) * 0.07 * R, 0);
    b[2].rotation.set(0.03 - breathe - pitch * 0.35 * this.aimW, -this.hip * 0.5 + tw * 0.6 + Math.sin(ph) * 0.07 * R, 0);
    b[4].rotation.set(clamp(-pitch * 0.5, -0.6, 0.6) - 0.1 * R - 0.18 * C - 0.2 * this.spr, -tw + Math.sin(t * 0.7) * 0.05 * (1 - R), 0);

    // Whole-body lean for flying, swimming and falling over.
    const ta = s.air === 'sky' ? 1.35 + (s.dive || 0) * 0.35 : s.air === 'glide' ? 0.18 : s.swim ? 0.95 : 0; this.tilt = damp(this.tilt, ta, 6, dt); this.roll = damp(this.roll, s.bank || 0, 6, dt);
    this.pivot.rotation.set(this.tilt, 0, this.roll, 'YXZ'); this.pivot.position.y = 1 - (s.swim ? 0.25 : 0);
    const free = s.air || s.swim || s.dance || s.hide;
    this.gun.visible = !free && !!this.heldId && !s.hide;
    if (s.air === 'glide' && !this.glider) { this.glider = makeGlider(); this.glider.position.y = -1; this.glider.scale.setScalar(0.01); this.pivot.add(this.glider); }
    if (this.glider) { const k = damp(this.glider.scale.x, s.air === 'glide' ? 1 : 0, 11, dt); this.glider.scale.setScalar(k); this.glider.position.y = -1 + 2.0 * (1 - k); this.glider.visible = k > 0.03; }
    if (free) {
      const L = b[B.armL], Rr = b[B.armR], l2 = b[B.foreL], r2 = b[B.foreR], w = Math.sin(t * 9) * 0.05;
      if (s.air === 'sky') { L.rotation.set(-0.25, 0, 1.25 + w); Rr.rotation.set(-0.25, 0, -1.25 + w); l2.rotation.set(-0.5, 0, 0.25); r2.rotation.set(-0.5, 0, -0.25); const d = s.dive || 0; L.rotation.z -= d * 0.85; Rr.rotation.z += d * 0.85; for (const [T, sg] of [[B.thighL, 1], [B.thighR, -1]]) { b[T].rotation.set(0.12 + w * sg, 0, 0.28 * sg * (1 - d)); b[T + 1].rotation.x = 0.7 * (1 - d) + 0.1; b[T + 2].rotation.x = 0.7; } b[4].rotation.x = -0.75; }
      else if (s.air === 'glide') { L.rotation.set(-0.35, 0, 2.86); Rr.rotation.set(-0.35, 0, -2.86); l2.rotation.set(-0.25, 0, 0.1); r2.rotation.set(-0.25, 0, -0.1); for (const [T, sg] of [[B.thighL, 1], [B.thighR, -1]]) { const k = Math.sin(t * 2.2 + sg) * 0.14; b[T].rotation.set(-0.2 + k, 0, 0.05 * sg); b[T + 1].rotation.x = 0.5 + k; b[T + 2].rotation.x = 0.55; } }
      else if (s.swim) { const p = t * 5; L.rotation.set(-1.7 + Math.sin(p) * 0.7, 0, 0.7 + Math.cos(p) * 0.5); Rr.rotation.set(-1.7 + Math.sin(p) * 0.7, 0, -0.7 - Math.cos(p) * 0.5); for (const [T, sg] of [[B.thighL, 1], [B.thighR, -1]]) { b[T].rotation.set(Math.sin(t * 9 + sg * 1.57) * 0.35, 0, 0); b[T + 1].rotation.x = 0.35; b[T + 2].rotation.x = 0.8; } b[4].rotation.x = -0.85; }
      else if (s.dance) dance(b, t, s.dance);
      else { L.rotation.set(Math.sin(ph) * 0.8 * R, 0, 0.16); Rr.rotation.set(-Math.sin(ph) * 0.8 * R, 0, -0.16); l2.rotation.x = -0.25 - R; r2.rotation.x = -0.25 - R; }
      return;
    }
    // Weapon pose, then both arms reach for it.
    const gp = V2.set(0, 0, 0), id = this.heldId, W = WEAPONS[id]; let rx = 0, ry = 0, rz = 0, left = true, kk = 14; const rec = clamp(s.recoil || 0, 0, 1);
    if (W) {
      const bob = Math.sin(ph * 2) * 0.014 * R, sway = Math.sin(ph) * 0.03 * R;
      const px = lerp(-0.15, W.small ? -0.1 : -0.115, this.aimW), py = lerp(1.17, 1.425, this.aimW) - 0.05 * R * (1 - this.aimW) - drop * 0.92 + bob, pz = lerp(0.2, W.small ? 0.4 : 0.2, this.aimW);
      gp.set(px + sway * (1 - this.aimW), py, pz - rec * 0.075); rx = lerp(0.42 - 0.3 * R, -pitch, this.aimW) - rec * 0.13; ry = lerp(0.72 + 0.2 * R, 0, this.aimW);
      if (this.aimW > 0.01) { const o = V1.set(0, 1.4 - drop * 0.92, 0), dy = gp.y - o.y, dz = gp.z; const c = Math.cos(pitch * this.aimW), n = Math.sin(pitch * this.aimW); gp.y = o.y + dy * c + dz * n; gp.z = dz * c - dy * n; }
      if (s.reload > 0) { const u = Math.sin(clamp(s.reload, 0, 1) * Math.PI); rx -= 0.35 * u; rz = 0.55 * u; gp.y -= 0.08 * u; }
      if (this.spr > 0.05 && this.aimW < 0.5) { ry += 0.35 * this.spr; rx += 0.2 * this.spr; }
    } else if (id === 'pick') {
      left = false; const u = s.swing || 0;
      if (u > 0) { const k = u < 0.32 ? lerp(-0.35, -0.95, u / 0.32) : u < 0.55 ? lerp(-0.95, 2.05, smooth(0.32, 0.55, u)) : lerp(2.05, 0.4, smooth(0.55, 1, u)); rx = k; gp.set(-0.14, 1.36 - drop + 0.1 * Math.sin(u * Math.PI) - 0.12 * smooth(0.4, 0.6, u) , 0.22 + 0.2 * smooth(0.3, 0.55, u) * (1 - smooth(0.7, 1, u))); rz = 0.3; left = true; kk = 60; b[1].rotation.x += 0.28 * smooth(0.3, 0.55, u) * (1 - smooth(0.6, 1, u)); b[2].rotation.y += lerp(0.35, -0.3, smooth(0.25, 0.55, u)) * (1 - smooth(0.7, 1, u)); }
      else { gp.set(-0.29, 1.02 - drop + Math.sin(ph * 2) * 0.02 * R, 0.1 - Math.sin(ph) * 0.2 * R); rx = 0.55 + 0.25 * R; rz = 0.35; }
    } else { // something to drink, wrap or throw
      left = false; const u = s.use > 0 ? 1 : 0; gp.set(-0.13 + 0.05 * u, 1.18 + 0.27 * u - drop + Math.sin(t * 7) * 0.012 * u, 0.3 - 0.06 * u); rx = -0.75 * u; ry = 0.3; if (s.use > 0 && (id === 'bandage' || id === 'medkit')) { gp.set(-0.02, 1.12, 0.3); rx = 0; left = true; }
      if (s.swing > 0) { gp.set(-0.24, 1.5, lerp(-0.2, 0.5, smooth(0.2, 0.6, s.swing))); kk = 60; }
    }
    this.gp.lerp(gp, 1 - Math.exp(-kk * dt)); const e = this.gr, k = 1 - Math.exp(-kk * 1.2 * dt); e.x += (rx - e.x) * k; e.y += (ry - e.y) * k; e.z += (rz - e.z) * k;
    this.gun.position.set(this.gp.x, this.gp.y - 1, this.gp.z); this.gun.rotation.set(e.x, e.y, e.z, 'YXZ');
    this.group.updateWorldMatrix(true, false); this.pivot.updateWorldMatrix(false, false); this.gun.updateWorldMatrix(false, false); b[0].updateWorldMatrix(false, true);
    const mw = this.gun.matrixWorld, yaw = this.group.rotation.y, cy = Math.cos(yaw), sy = Math.sin(yaw), pole = (x, y, z) => V3.set(x * cy + z * sy, y, z * cy - x * sy);
    this.gun.getWorldQuaternion(Qg);
    const grip = W ? V4.set(0, -0.05, -0.05) : id === 'pick' ? V4.set(0, -0.02, 0) : V4.set(-0.05, 0.02, -0.05);
    this.ik(B.armR, B.foreR, B.handR, V5.copy(grip).applyMatrix4(mw), pole(-0.75, -1, -0.35), null);
    if (left || !W) {
      if (left) { const u = s.reload > 0 ? Math.sin(clamp(s.reload * 2 % 1, 0, 1) * Math.PI) : 0; const f = W ? V4.set(0.025, -0.05 - 0.22 * u, W.fore * (1 - 0.45 * u)) : id === 'pick' ? V4.set(0, 0.24, 0) : V4.set(0.1, 0.05, 0); this.ik(B.armL, B.foreL, B.handL, V5.copy(f).applyMatrix4(mw), pole(0.7, -1, 0.05), null); }
      else { b[B.armL].rotation.set(Math.sin(ph) * 0.75 * R + 0.05, 0, 0.17); b[B.foreL].rotation.x = -0.3 - 0.95 * R; }
    }
  }
  muzzle(out) { const w = WEAPONS[this.heldId]; return out.set(0, 0.05, w ? w.muzzle : 0.3).applyMatrix4(this.gun.matrixWorld); }
  dispose() { this.mesh.skeleton.dispose(); this.mat.dispose(); }
}
const V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), V4 = new THREE.Vector3(), V5 = new THREE.Vector3(), Qg = new THREE.Quaternion(), Q2M = new THREE.Matrix4();
function dance(b, t, kind) {
  const k = t * 7.2, L = b[B.armL], R = b[B.armR], l = b[B.foreL], r = b[B.foreR];
  if (kind === 'idle') { // hands on belt, weight shifting
    const w = Math.sin(t * 0.9); b[0].position.x = w * 0.018; b[0].rotation.z = w * 0.035; b[1].rotation.z = -w * 0.03; b[2].rotation.z = -w * 0.02; b[4].rotation.y = Math.sin(t * 0.5) * 0.22; b[4].rotation.x = Math.sin(t * 0.8) * 0.04;
    L.rotation.set(0.42, 0.2, 0.62); l.rotation.set(-0.5, 0, -1.55); R.rotation.set(0.42, -0.2, -0.62); r.rotation.set(-0.5, 0, 1.55); b[B.thighL].rotation.z = 0.11 - w * 0.03; b[B.thighR].rotation.z = -0.11 - w * 0.03; b[B.footL].rotation.y = 0.25; b[B.footR].rotation.y = -0.25; return;
  }
  const s = Math.sin(k), c = Math.cos(k), h = Math.abs(Math.sin(k)); // a stomping jig
  b[0].position.y = b[0].userData.y0 - 0.05 + h * 0.07; b[0].rotation.set(0, s * 0.35, s * 0.07); b[2].rotation.set(0.05, -s * 0.4, 0); b[4].rotation.set(0.1 * c, 0, s * 0.14);
  L.rotation.set(-0.5, 0, 2.0 + s * 0.5); l.rotation.set(-0.6 - 0.5 * h, 0, 0.6); R.rotation.set(-0.5, 0, -2.0 + s * 0.5); r.rotation.set(-0.6 - 0.5 * h, 0, -0.6);
  b[B.thighL].rotation.set(-0.7 * Math.max(0, s) - 0.1, 0, 0.12); b[B.shinL].rotation.x = 1.2 * Math.max(0, s) + 0.15; b[B.thighR].rotation.set(-0.7 * Math.max(0, -s) - 0.1, 0, -0.12); b[B.shinR].rotation.x = 1.2 * Math.max(0, -s) + 0.15;
}
