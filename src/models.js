// Stylised low-poly models for the world: trees, rocks, grass, flowers, breakable props and landmarks.
// Each one is a single merged geometry with baked vertex colours (see geo.js).
import * as THREE from 'three';
import { part, merge } from './geo.js';
import { hash1 } from './noise.js';

const Box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const Cyl = (t, b, h, s = 8, ...rest) => new THREE.CylinderGeometry(t, b, h, s, ...rest);
const Cone = (r, h, s = 8) => new THREE.ConeGeometry(r, h, s);
const Ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
const Sph = (r, w = 10, h = 8, ...rest) => new THREE.SphereGeometry(r, w, h, ...rest);
const Oct = r => new THREE.OctahedronGeometry(r, 0);

// ---------- Trees (hi and lo detail) ----------
function oak(d) {
  return merge([
    part(Cyl(0.26, 0.42, 2.6, d ? 6 : 4), '#7a5131', { p: [0, 1.3, 0], grad: [0.8, 1] }),
    part(Ico(1.75, d), '#4ea83a', { p: [0, 3.7, 0], grad: [0.68, 1.12] }),
    part(Ico(1.25, d), '#57b241', { p: [1.05, 3.25, 0.35], grad: [0.68, 1.1] }),
    part(Ico(1.3, d), '#479f35', { p: [-0.95, 3.45, -0.4], grad: [0.68, 1.1] }),
    part(Ico(1.1, d), '#5fbb47', { p: [0.1, 4.75, 0.2], grad: [0.8, 1.15] }),
  ]);
}
function bush(d) {
  return merge([
    part(Ico(1, d), '#4f9f3d', { s: [1.3, 0.85, 1.1], p: [0, 0.55, 0], grad: [0.7, 1.1] }),
    part(Ico(0.7, d), '#5cad45', { p: [0.7, 0.5, 0.2], grad: [0.7, 1.1] }),
  ]);
}
function birch(d, leaf) {
  const bark = (x, y, z, c) => { if (hash1(Math.round(y * 3.3) * 7.1 + Math.round(Math.atan2(z, x) * 1.5)) < 0.22) c.set('#2f2b28'); };
  return merge([
    part(Cyl(0.15, 0.22, 5.4, d ? 7 : 5), '#f2efe6', { p: [0, 2.7, 0], paint: bark }),
    part(Ico(1.25, d), leaf, { s: [1, 1.45, 1], p: [0, 5.4, 0], grad: [0.72, 1.12] }),
    part(Ico(0.95, d), leaf, { s: [1, 1.35, 1], p: [0.7, 4.4, 0.25], grad: [0.72, 1.1] }),
    part(Ico(0.85, d), leaf, { s: [1, 1.3, 1], p: [-0.6, 4.7, -0.3], grad: [0.72, 1.1] }),
  ]);
}
function pine(d, snow) {
  const cap = snow ? (x, y, z, c) => { if (y > 0.05) c.set('#f6f9fd'); } : null;
  return merge([
    part(Cyl(0.2, 0.3, 1.8, d ? 6 : 4), '#6b4528', { p: [0, 0.9, 0] }),
    part(Cone(1.9, 2.7, d ? 8 : 6), '#2f7a45', { p: [0, 2.6, 0], grad: [0.72, 1.05], paint: cap }),
    part(Cone(1.45, 2.3, d ? 8 : 6), '#348450', { p: [0, 3.95, 0], grad: [0.72, 1.05], paint: cap }),
    part(Cone(0.95, 1.9, d ? 8 : 6), '#3a8d56', { p: [0, 5.15, 0], grad: [0.75, 1.1], paint: cap }),
  ]);
}
// Tall forest spruce: a straight trunk inside seven tiers of drooping branches (about 14 m)
function fir(d, snow) {
  const cap = snow ? (x, y, z, c) => { if (y > 0.05) c.set('#f6f9fd'); } : null;
  const ps = [part(Cyl(0.16, 0.42, 13, d ? 6 : 4), '#5e3d24', { p: [0, 6.5, 0], grad: [0.7, 1] })];
  for (let i = 0; i < 7; i++) {
    const t = i / 6, r = 2.75 - t * 2.1, h = 2.7 - t * 0.9, y = 2.4 + i * 1.6;
    ps.push(part(Cone(r, h, d ? 8 : 5), i % 2 ? '#2c7040' : '#25603a', { p: [0, y + h / 2, 0], r: [0, i * 0.7, 0], grad: [0.6, 1.08], paint: cap }));
  }
  return merge(ps);
}
// A giant broadleaf: a thick, tall trunk with roots and a crown high up (about 16 m)
function giant(d) {
  const bark = (x, y, z, c) => { if (hash1(Math.round(Math.atan2(z, x) * 2.2) * 5.3 + Math.round(y * 0.8) * 1.1) < 0.3) c.multiplyScalar(0.78); };
  const ps = [part(Cyl(0.48, 0.9, 11.5, d ? 8 : 5), '#8a5434', { p: [0, 5.75, 0], grad: [0.7, 1.02], paint: d ? bark : null })];
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571 + 0.5;
    ps.push(part(Cone(0.42, 2.2, 4), '#7a482c', { p: [Math.cos(a) * 0.75, 0.55, Math.sin(a) * 0.75], r: [0, -a, 0.85], s: [1.3, 1, 0.6] }));
  }
  ps.push(part(Cyl(0.1, 0.2, 2.6, 5), '#7a482c', { p: [1.1, 10.1, 0.3], r: [0, 0, -0.95] }), part(Cyl(0.1, 0.18, 2.2, 5), '#7a482c', { p: [-0.95, 9.6, -0.4], r: [0.2, 0, 0.95] }));
  for (const [x, y, z, r, c] of [[0, 12.6, 0, 2.7, '#3d8c3a'], [2.1, 11.3, 0.6, 2.0, '#48983f'], [-1.9, 11.6, -0.7, 2.0, '#357e33'], [0.3, 14.4, -0.2, 1.7, '#52a646'], [-0.5, 10.3, 1.6, 1.6, '#3d8c3a'], [0.9, 10.8, -1.8, 1.5, '#43933c']])
    ps.push(part(Ico(r, r > 1.9 ? d : 0), c, { p: [x, y, z], s: [1, 0.82, 1], grad: [0.62, 1.12] }));
  return merge(ps);
}
// Ferns on the forest floor: flat fronds spreading out from the middle
function fern(d) {
  const ps = [], n = d ? 7 : 5;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + (i % 2) * 0.3, tilt = 1.0 + (i % 3) * 0.12;
    ps.push(part(Cone(0.3, 1.6, 4), i % 2 ? '#3f8f3a' : '#4fa346', { s: [0.28, 1, 1], p: [Math.cos(a) * 0.55, 0.5, Math.sin(a) * 0.55], r: [0, -a, -tilt], grad: [0.65, 1.15] }));
  }
  return merge(ps);
}
function cactus(d, big) {
  const s = big ? 1.6 : 1, g = '#4f9a45', seg = d ? 8 : 5;
  const ps = [
    part(Cyl(0.34 * s, 0.4 * s, 3.2 * s, seg), g, { p: [0, 1.6 * s, 0], grad: [0.8, 1.1] }),
    part(Sph(0.34 * s, seg, 5), g, { p: [0, 3.2 * s, 0] }),
    part(Cyl(0.2 * s, 0.2 * s, 0.9 * s, seg), g, { p: [0.55 * s, 1.5 * s, 0], r: [0, 0, Math.PI / 2] }),
    part(Cyl(0.2 * s, 0.2 * s, 1.2 * s, seg), g, { p: [0.95 * s, 2.0 * s, 0], grad: [0.85, 1.1] }),
    part(Sph(0.2 * s, seg, 4), g, { p: [0.95 * s, 2.6 * s, 0] }),
    part(Ico(0.13 * s, 0), '#ff6fa8', { p: [0, 3.55 * s, 0] }),
  ];
  if (big) ps.push(part(Cyl(0.2 * s, 0.2 * s, 0.7 * s, seg), g, { p: [-0.45 * s, 1.1 * s, 0], r: [0, 0, Math.PI / 2] }),
    part(Cyl(0.2 * s, 0.2 * s, 1.0 * s, seg), g, { p: [-0.75 * s, 1.55 * s, 0] }), part(Sph(0.2 * s, seg, 4), g, { p: [-0.75 * s, 2.05 * s, 0] }));
  return merge(ps);
}
// Barrel cactus: a ribbed ball with a crown of flowers
function barrelCactus(d) {
  const ribs = (x, y, z, c) => { if (Math.cos(Math.atan2(z, x) * 9) > 0.55) c.multiplyScalar(1.22); };
  const ps = [part(Sph(0.55, d ? 14 : 8, d ? 8 : 5), '#4f9a45', { s: [1, 1.15, 1], p: [0, 0.5, 0], paint: ribs, grad: [0.72, 1.12] })];
  for (let i = 0; i < 5; i++) ps.push(part(Ico(0.1, 0), i % 2 ? '#ffd23f' : '#ff7b3a', { p: [Math.cos(i * 1.26) * 0.2, 1.1, Math.sin(i * 1.26) * 0.2] }));
  return merge(ps);
}
// Prickly pear: flat paddles growing out of each other, with pink fruit
function prickly(d) {
  const pad = (x, y, z, ry, rz, k) => part(Sph(0.42 * k, d ? 9 : 6, d ? 6 : 4), '#5aa64c', { s: [1, 1.3, 0.3], p: [x, y, z], r: [0, ry, rz], grad: [0.78, 1.12] });
  const ps = [pad(0, 0.55, 0, 0, 0, 1.1), pad(0.4, 1.2, 0.06, 0.3, -0.5, 0.9), pad(-0.36, 1.15, -0.06, -0.4, 0.45, 0.85), pad(0.08, 1.62, 0.1, 1.2, 0.1, 0.75), pad(0.72, 1.75, 0, 0.2, -0.9, 0.6)];
  for (const [x, y, z] of [[0.12, 1.95, 0.12], [0.85, 2.0, 0], [-0.55, 1.62, -0.05], [0.55, 1.62, 0.12]]) ps.push(part(Ico(0.08, 0), '#d1236b', { p: [x, y, z], s: [1, 1.3, 1] }));
  return merge(ps);
}
// Organ pipe cactus: a clump of tall columns
function organ(d) {
  const ps = [];
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3, r = i ? 0.38 + (i % 3) * 0.14 : 0, h = 2.3 + hash1(i * 7.7 + 1) * 2.6;
    ps.push(part(Cyl(0.19, 0.23, h, d ? 7 : 5), i % 2 ? '#4a9142' : '#53994a', { p: [Math.cos(a) * r, h / 2, Math.sin(a) * r], grad: [0.75, 1.1] }));
    ps.push(part(Sph(0.19, d ? 7 : 5, 4), i % 2 ? '#4a9142' : '#53994a', { p: [Math.cos(a) * r, h, Math.sin(a) * r] }));
  }
  ps.push(part(Ico(0.12, 0), '#ffe8f0', { p: [0, 2.3 + hash1(1) * 2.6 + 0.2, 0] }));
  return merge(ps);
}
// Ocotillo: long thin whips leaning out from one root, red flowers at the tips
function ocotillo(d) {
  const ps = [];
  for (let i = 0; i < (d ? 10 : 7); i++) {
    const a = i * 0.7, tilt = 0.16 + hash1(i * 3.1) * 0.28, h = 3 + hash1(i * 5.3) * 1.7;
    const dx = Math.cos(a) * Math.sin(tilt), dy = Math.cos(tilt), dz = Math.sin(a) * Math.sin(tilt);
    ps.push(part(Cyl(0.035, 0.075, h, 4), '#6e7a3a', { p: [dx * h / 2, dy * h / 2, dz * h / 2], r: [0, -a, -tilt], grad: [0.8, 1.15] }));
    ps.push(part(Cone(0.09, 0.55, 4), '#e8402a', { p: [dx * (h + 0.25), dy * (h + 0.25), dz * (h + 0.25)], r: [0, -a, -tilt] }));
  }
  return merge(ps);
}
function blossom(d, leaf) {
  return merge([
    part(Cyl(0.18, 0.32, 2.4, d ? 6 : 4), '#5b3d3a', { p: [0.15, 1.2, 0], r: [0, 0, -0.12] }),
    part(Cyl(0.12, 0.16, 1.5, 5), '#5b3d3a', { p: [-0.45, 2.6, 0], r: [0, 0, 0.7] }),
    part(Ico(1.6, d), leaf, { p: [0.3, 3.6, 0], grad: [0.78, 1.12] }),
    part(Ico(1.15, d), leaf, { p: [-1.1, 3.3, 0.3], grad: [0.78, 1.1] }),
    part(Ico(1.05, d), leaf, { p: [1.25, 3.25, -0.3], grad: [0.78, 1.1] }),
    part(Ico(0.95, d), leaf, { p: [0.1, 4.6, 0.2], grad: [0.85, 1.15] }),
  ]);
}
function crystalTree(d) {
  return merge([
    part(Cyl(0.16, 0.26, 2.2, 5), '#6f5a8a', { p: [0, 1.1, 0] }),
    part(Oct(1.1), '#7af0ff', { s: [0.7, 1.6, 0.7], p: [0, 3.2, 0], glow: 0.5 }),
    part(Oct(0.7), '#c58bff', { s: [0.7, 1.5, 0.7], p: [0.8, 2.6, 0.2], r: [0, 0, -0.5], glow: 0.5 }),
    part(Oct(0.6), '#ff9be4', { s: [0.7, 1.5, 0.7], p: [-0.7, 2.7, -0.2], r: [0, 0, 0.5], glow: 0.5 }),
  ]);
}
// A clump of glowing hexagonal crystals (each a prism with a pointed tip), leaning out from a rocky base
const CRYS = { blue: ['#7af0ff', '#9fb8ff', '#c4f6ff'], pink: ['#ff9be4', '#c58bff', '#ffc4ef'], gold: ['#ffe27a', '#ffb86b', '#fff3c4'] };
// (it leans by `lean` towards the direction `yaw` in x-z; a lean near PI hangs it upside down)
const posNor = gs => {
  const pos = [], nor = [];
  for (const g0 of gs) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return o;
};
function hexCrystal(ps, x, y, z, r, h, lean, yaw, col, glow = 0.55) {
  const prism = Cyl(r, r, h, 6).translate(0, h / 2, 0), tip = Cone(r, r * 1.7, 6).translate(0, h + r * 0.85, 0);
  ps.push(part(posNor([prism, tip]), col, { r: [0, -yaw, -lean], p: [x, y, z], grad: [0.72, 1.18], glow }));
}
function crystalClump(d, pal) {
  const ps = [part(Ico(1.2, 0), '#7a6a92', { s: [1.3, 0.45, 1.1], p: [0, 0.15, 0] })], c = CRYS[pal];
  hexCrystal(ps, 0, 0, 0, 0.42, 2.6, 0.08, 0.3, c[0]);
  const n = d ? 5 : 3;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + 0.7, k = 0.45 + hash1(i * 3.1 + pal.length) * 0.5;
    hexCrystal(ps, Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55, 0.22 + k * 0.18, 0.9 + k * 1.6, 0.35 + k * 0.25, a, c[1 + (i % 2)]);
  }
  return merge(ps);
}
// trunkR / trunkH / canopy (y, r) are used for collisions; leaves is the canopy colour for falling leaves
export const TREE_DEFS = {
  oak: { make: oak, trunkR: 0.4, trunkH: 2.8, canY: 3.9, canR: 2.2, leaves: ['#4ea83a', '#7cc24a', '#a8d65a'] },
  bush: { make: bush, trunkR: 0, trunkH: 0, canY: 0.6, canR: 1.2, leaves: ['#4f9f3d', '#7cc24a'] },
  birch: { make: d => birch(d, '#a5d64a'), trunkR: 0.22, trunkH: 4.2, canY: 5.0, canR: 1.7, leaves: ['#a5d64a', '#d9e65a', '#e9c63c'] },
  birchGold: { make: d => birch(d, '#e7c13c'), trunkR: 0.22, trunkH: 4.2, canY: 5.0, canR: 1.7, leaves: ['#e7c13c', '#f2a83a', '#ffd76a'] },
  pine: { make: d => pine(d, false), trunkR: 0.3, trunkH: 1.8, canY: 3.4, canR: 1.8, leaves: null },
  pineSnow: { make: d => pine(d, true), trunkR: 0.3, trunkH: 1.8, canY: 3.4, canR: 1.8, leaves: ['#ffffff', '#eef4fb'], snow: true },
  cactus: { make: d => cactus(d, false), trunkR: 0.4, trunkH: 3.4, canY: 2, canR: 0, leaves: null },
  cactusBig: { make: d => cactus(d, true), trunkR: 0.65, trunkH: 5.4, canY: 3, canR: 0, leaves: null },
  blossom: { make: d => blossom(d, '#f6a6d2'), trunkR: 0.32, trunkH: 2.6, canY: 3.7, canR: 2.1, leaves: ['#ffb3dc', '#ffd1ec', '#f58ccc'] },
  blossomLav: { make: d => blossom(d, '#c7a8f5'), trunkR: 0.32, trunkH: 2.6, canY: 3.7, canR: 2.1, leaves: ['#d8c2ff', '#c7a8f5', '#ffffff'] },
  crystalTree: { make: crystalTree, trunkR: 0.3, trunkH: 2.4, canY: 3, canR: 1.2, leaves: null, glow: true },
  crystalBlue: { make: d => crystalClump(d, 'blue'), trunkR: 0.7, trunkH: 3, canY: 0, canR: 0, leaves: null, glow: true, rigid: true, sc: [0.8, 1.1], spread: 1.5 },
  crystalPink: { make: d => crystalClump(d, 'pink'), trunkR: 0.7, trunkH: 3, canY: 0, canR: 0, leaves: null, glow: true, rigid: true, sc: [0.8, 1.1], spread: 1.5 },
  crystalGold: { make: d => crystalClump(d, 'gold'), trunkR: 0.7, trunkH: 3, canY: 0, canR: 0, leaves: null, glow: true, rigid: true, sc: [0.7, 0.8], spread: 1.5 },
  barrelC: { make: barrelCactus, trunkR: 0.55, trunkH: 1.1, canY: 0, canR: 0, leaves: null, under: true, sc: [0.7, 0.7] },
  prickly: { make: prickly, trunkR: 0.6, trunkH: 1.6, canY: 0, canR: 0, leaves: null, under: true, sc: [0.8, 0.6] },
  organ: { make: organ, trunkR: 0.75, trunkH: 4.2, canY: 0, canR: 0, leaves: null, sc: [0.8, 0.5] },
  ocotillo: { make: ocotillo, trunkR: 0, trunkH: 0, canY: 2.2, canR: 1.3, leaves: ['#e8402a', '#6e7a3a'], sc: [0.8, 0.5] },
  firSnow: { make: d => fir(d, true), trunkR: 0.42, trunkH: 12, canY: 5.5, canR: 2.6, leaves: ['#ffffff', '#eef4fb'], sc: [0.7, 0.7], spread: 1.9, snow: true },
  fir: { make: fir, trunkR: 0.42, trunkH: 12, canY: 5.5, canR: 2.6, leaves: ['#2c7040', '#3a8d56', '#7a5a34'], sc: [0.8, 0.75], spread: 2.3 },
  giant: { make: giant, trunkR: 0.85, trunkH: 10.5, canY: 12.2, canR: 3.1, leaves: ['#3d8c3a', '#6fb84a', '#a8d65a', '#e2c447'], sc: [0.85, 0.55], spread: 2.1 },
  fern: { make: fern, trunkR: 0, trunkH: 0, canY: 0.5, canR: 0.9, leaves: ['#3f8f3a', '#4fa346'], under: true, sc: [0.7, 0.7] },
};
// sc: [smallest scale, extra random scale]; under: undergrowth, grows close to the lane; spread: how much a tree crowds
// towards the lane (higher = closer)
TREE_DEFS.bush.under = true;
TREE_DEFS.birch.sc = TREE_DEFS.birchGold.sc = [1.05, 0.65]; // the forest's birches grow tall
const treeCache = {};
export function treeGeo(type, lod) {
  if (TREE_DEFS[type].geos) return TREE_DEFS[type].geos[lod ? 1 : 0]; // a Meshy model (see meshy.js)
  const key = type + lod;
  return treeCache[key] || (treeCache[key] = TREE_DEFS[type].make(lod ? 0 : 1));
}

// ---------- Rocks ----------
export function rockGeo() {
  const g = part(Ico(1, 1), '#ffffff', { grad: [0.75, 1.08] });
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.78 + 0.4 * hash1(Math.round(x * 5) * 3.1 + Math.round(y * 5) * 7.3 + Math.round(z * 5) * 1.7);
    p.setXYZ(i, x * k * 1.15, Math.max(-0.35, y * k * 0.75), z * k);
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

// ---------- Grass and flowers (normalised height 0..1, scaled per instance) ----------
export function grassGeo() {
  const pos = [], col = [], nor = [];
  for (let b = 0; b < 5; b++) {
    const a = (b / 5) * Math.PI * 2 + hash1(b * 3.7) * 1.2, r = 0.05 + hash1(b * 9.1) * 0.2;
    const cx = Math.cos(a) * r, cz = Math.sin(a) * r, yaw = hash1(b * 5.3) * Math.PI;
    const w = 0.05 + hash1(b * 2.9) * 0.03, lx = Math.cos(yaw) * w, lz = Math.sin(yaw) * w;
    const tl = (hash1(b * 4.4) - 0.5) * 0.35, h = 0.7 + hash1(b * 6.6) * 0.3;
    pos.push(cx - lx, 0, cz - lz, cx + lx, 0, cz + lz, cx + Math.cos(a) * tl, h, cz + Math.sin(a) * tl);
    col.push(0.42, 0.5, 0.36, 0.42, 0.5, 0.36, 1, 1, 1);
    nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeBoundingSphere();
  return g;
}
export function flowerGeo() {
  const ps = [part(Box(0.035, 0.82, 0.01), '#3f8f34', { p: [0, 0.41, 0], petal: 0 }), part(Box(0.01, 0.82, 0.035), '#3f8f34', { p: [0, 0.41, 0], petal: 0 })];
  ps.push(part(Box(0.12, 0.02, 0.05), '#4f9f3d', { p: [0.06, 0.35, 0], r: [0, 0, 0.5], petal: 0 }));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ps.push(part(Sph(0.085, 5, 3), '#ffffff', { s: [1, 0.35, 0.6], p: [Math.cos(a) * 0.1, 0.86, Math.sin(a) * 0.1], r: [0, -a, 0.25], petal: 1 }));
  }
  ps.push(part(Sph(0.055, 6, 4), '#ffd23f', { p: [0, 0.88, 0], s: [1, 0.6, 1], petal: 0 }));
  const g = merge(ps);
  // normals up, so flowers light like the meadow around them
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}

// ---------- Breakable props ----------
// hx/hy/hz: half size of the collision box; breakAt: impact speed (m/s) that smashes it; retain: how much
// of the thrower's speed is kept after smashing through; bonus: cash for smashing it.
function crate() {
  const ps = [part(Box(1, 1, 1), '#c99256')];
  const dk = '#7d5530';
  for (const x of [-1, 1]) for (const z of [-1, 1]) ps.push(part(Box(0.13, 1.06, 0.13), dk, { p: [x * 0.47, 0, z * 0.47] }));
  for (const y of [-1, 1]) {
    for (const z of [-1, 1]) ps.push(part(Box(1.06, 0.13, 0.13), dk, { p: [0, y * 0.47, z * 0.47] }));
    for (const x of [-1, 1]) ps.push(part(Box(0.13, 0.13, 1.06), dk, { p: [x * 0.47, y * 0.47, 0] }));
  }
  for (const z of [-1, 1]) ps.push(part(Box(1.25, 0.12, 0.04), dk, { p: [0, 0, z * 0.51], r: [0, 0, 0.78] }));
  return merge(ps);
}
function fence() {
  const c = '#a8743f';
  return merge([
    part(Box(0.16, 1.25, 0.16), c, { p: [0, 0.62, -1.5] }), part(Box(0.16, 1.25, 0.16), c, { p: [0, 0.62, 1.5] }),
    part(Box(0.08, 0.15, 3.15), '#b88250', { p: [0, 0.5, 0] }), part(Box(0.08, 0.15, 3.15), '#b88250', { p: [0, 0.98, 0] }),
    part(Box(0.08, 0.13, 3.3), '#9d6a3a', { p: [0, 0.74, 0], r: [0.34, 0, 0] }),
  ]);
}
function rail() {
  const c = '#9a6a3c';
  return merge([part(Box(0.14, 1.0, 0.14), c, { p: [0, 0.5, -0.75] }), part(Box(0.1, 0.12, 1.62), '#b07a46', { p: [0, 0.95, 0] }), part(Box(0.08, 0.1, 1.62), '#b07a46', { p: [0, 0.5, 0] })]);
}
function hay() {
  const end = (x, y, z, c) => { if (Math.abs(y) > 0.54 && Math.hypot(x, z) < 0.74) c.set(Math.hypot(x, z) < 0.3 ? '#b88a30' : '#d4a845'); };
  return merge([part(Cyl(0.75, 0.75, 1.1, 14), '#e6c35a', { r: [0, 0, Math.PI / 2], p: [0, 0.75, 0], paint: end })]);
}
function pumpkin() {
  const ribs = (x, y, z, c) => { if (Math.sin(Math.atan2(z, x) * 8) > 0.6) c.multiplyScalar(0.8); };
  return merge([part(Sph(0.5, 14, 9), '#f28a1e', { s: [1, 0.72, 1], p: [0, 0.36, 0], paint: ribs }), part(Cyl(0.05, 0.07, 0.22, 6), '#5d7a2a', { p: [0, 0.78, 0], r: [0.2, 0, 0.2] })]);
}
function barrel() {
  return merge([
    part(Cyl(0.44, 0.44, 1.05, 12), '#9a5f32', { p: [0, 0.53, 0], paint: (x, y, z, c) => { if (Math.sin(Math.atan2(z, x) * 10) > 0.85) c.multiplyScalar(0.78); } }),
    part(Cyl(0.47, 0.47, 0.08, 12), '#4a4a50', { p: [0, 0.22, 0] }), part(Cyl(0.47, 0.47, 0.08, 12), '#4a4a50', { p: [0, 0.84, 0] }),
  ]);
}
function cactusS() {
  return merge([part(Cyl(0.24, 0.28, 1.2, 8), '#5aa64c', { p: [0, 0.6, 0] }), part(Sph(0.24, 8, 4), '#5aa64c', { p: [0, 1.2, 0] }),
    part(Cyl(0.14, 0.14, 0.5, 6), '#5aa64c', { p: [0.32, 0.7, 0], r: [0, 0, Math.PI / 2] }), part(Cyl(0.14, 0.14, 0.45, 6), '#5aa64c', { p: [0.5, 0.92, 0] }), part(Ico(0.1, 0), '#ffd23f', { p: [0, 1.45, 0] })]);
}
function pot() {
  return merge([part(Cyl(0.36, 0.24, 0.7, 10), '#c96b3c', { p: [0, 0.35, 0], grad: [0.8, 1.05] }), part(new THREE.TorusGeometry(0.33, 0.06, 5, 12), '#b85f34', { p: [0, 0.7, 0], r: [Math.PI / 2, 0, 0] }),
    part(Cyl(0.37, 0.37, 0.06, 10), '#f0d2a0', { p: [0, 0.46, 0] })]);
}
function snowman() {
  return merge([
    part(Sph(0.55, 12, 9), '#f7fbff', { p: [0, 0.5, 0] }), part(Sph(0.4, 12, 9), '#f7fbff', { p: [0, 1.25, 0] }), part(Sph(0.3, 12, 9), '#f7fbff', { p: [0, 1.85, 0] }),
    part(Cone(0.06, 0.32, 6), '#ff7b1f', { p: [0, 1.85, 0.42], r: [Math.PI / 2, 0, 0] }),
    part(Sph(0.045, 5, 4), '#1d1d1d', { p: [-0.1, 1.95, 0.26] }), part(Sph(0.045, 5, 4), '#1d1d1d', { p: [0.1, 1.95, 0.26] }),
    part(Cyl(0.22, 0.22, 0.3, 10), '#24242a', { p: [0, 2.22, 0] }), part(Cyl(0.32, 0.32, 0.04, 10), '#24242a', { p: [0, 2.08, 0] }),
    part(Cyl(0.025, 0.025, 0.8, 4), '#6b4528', { p: [0.55, 1.35, 0], r: [0, 0, 1.0] }), part(Cyl(0.025, 0.025, 0.8, 4), '#6b4528', { p: [-0.55, 1.35, 0], r: [0, 0, -1.0] }),
    part(Box(0.9, 0.12, 0.12), '#e2343a', { p: [0, 1.58, 0], s: [0.55, 1, 3.2] }),
  ]);
}
function iceblock() { return merge([part(Box(1.2, 1.2, 1.2), '#bfe9ff', { p: [0, 0.6, 0], glow: 0.25, grad: [0.85, 1.1] }), part(Box(0.6, 0.6, 0.6), '#e6f7ff', { p: [0.25, 1.35, -0.1], r: [0.3, 0.5, 0], glow: 0.3 })]); }
function crystal() {
  const ps = [part(Ico(0.45, 0), '#7a6a92', { s: [1.4, 0.4, 1.2], p: [0, 0.1, 0] })];
  hexCrystal(ps, 0, 0, 0, 0.2, 1.3, 0.05, 0, '#b98bff', 0.7);
  hexCrystal(ps, 0.22, 0, 0.05, 0.14, 0.8, 0.5, 0.2, '#7af0ff', 0.7);
  hexCrystal(ps, -0.2, 0, -0.08, 0.13, 0.7, 0.55, 3.4, '#ff9be4', 0.7);
  return merge(ps);
}
function mushroom(glow) {
  const spots = (x, y, z, c) => { if (y > 0.05 && hash1(Math.round(x * 9) * 3.3 + Math.round(z * 9) * 1.7 + Math.round(y * 9)) < 0.18) c.set('#ffffff'); };
  return merge([part(Cyl(0.13, 0.17, 0.7, 7), '#f4ead6', { p: [0, 0.35, 0] }),
    part(Sph(0.48, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), glow ? '#5ef0ff' : '#e2343a', { s: [1, 0.75, 1], p: [0, 0.62, 0], paint: glow ? null : spots, glow: glow ? 0.8 : undefined }),
    part(Cyl(0.47, 0.47, 0.04, 12), '#f4ead6', { p: [0, 0.63, 0], glow: glow ? 0.4 : undefined })]);
}
// A stack of firewood with snow on top
function woodpile() {
  const ps = [];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) ps.push(part(Cyl(0.16, 0.16, 1.4, 7), i % 2 ? '#8a5a34' : '#7a4e2c', { p: [-0.48 + r * 0.16 + i * 0.32, 0.16 + r * 0.28, 0], r: [Math.PI / 2, 0, 0] }));
  for (const x of [-0.65, 0.65]) ps.push(part(Box(0.08, 0.9, 0.08), '#5a3a20', { p: [x, 0.45, 0.5] }), part(Box(0.08, 0.9, 0.08), '#5a3a20', { p: [x, 0.45, -0.5] }));
  ps.push(part(Box(1.25, 0.14, 1.45), '#f6f9fd', { p: [0, 0.86, 0] }), part(Ico(0.35, 0), '#f6f9fd', { p: [0.1, 0.92, 0.2], s: [1.6, 0.5, 1.4] }));
  return merge(ps);
}
// An ancient painted urn
function urn() {
  return merge([part(Sph(0.42, 10, 8), '#c9773f', { s: [1, 1.15, 1], p: [0, 0.52, 0], grad: [0.8, 1.1] }),
    part(Cyl(0.43, 0.43, 0.08, 12), '#2f2520', { p: [0, 0.62, 0] }), part(Cyl(0.4, 0.4, 0.06, 12), '#e8b84a', { p: [0, 0.4, 0] }),
    part(Cyl(0.17, 0.25, 0.42, 10), '#c9773f', { p: [0, 1.07, 0] }), part(Cyl(0.26, 0.19, 0.08, 10), '#b5652f', { p: [0, 1.3, 0] }),
    part(Cyl(0.2, 0.23, 0.12, 10), '#b5652f', { p: [0, 0.06, 0] }),
    part(new THREE.TorusGeometry(0.15, 0.04, 5, 8), '#b5652f', { p: [0.34, 0.98, 0], r: [Math.PI / 2, 0, 0] }), part(new THREE.TorusGeometry(0.15, 0.04, 5, 8), '#b5652f', { p: [-0.34, 0.98, 0], r: [Math.PI / 2, 0, 0] })]);
}
function porcini() {
  return merge([part(Cyl(0.2, 0.27, 0.6, 8), '#efe3c8', { p: [0, 0.3, 0], s: [1, 1, 1], grad: [0.85, 1.05] }),
    part(Sph(0.46, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#8a5a34', { s: [1, 0.68, 1], p: [0, 0.55, 0], grad: [0.8, 1.15] }),
    part(Cyl(0.45, 0.45, 0.05, 12), '#e8d49a', { p: [0, 0.56, 0] })]);
}
// Little clusters of mushrooms for the forest floor (decoration only)
export function shroomPatchGeo(kind) {
  const cap = ['#e2343a', '#8a5a34', '#e8913a', '#5ef0ff', '#ff8be0'][kind], stem = kind === 1 ? '#efe3c8' : '#f4ead6', glow = kind >= 3 ? 0.9 : undefined;
  const spots = (x, y, z, c) => { if (kind === 0 && y > 0.02 && hash1(Math.round(x * 30) * 3.3 + Math.round(z * 30) * 1.7 + Math.round(y * 30)) < 0.2) c.set('#ffffff'); };
  const ps = [];
  for (const [x, z, h, r] of [[0, 0, 0.32, 0.17], [0.22, 0.12, 0.22, 0.12], [-0.16, 0.18, 0.17, 0.09], [0.05, -0.22, 0.13, 0.08]]) {
    const sw = kind === 1 ? 0.55 : 0.32;
    ps.push(part(Cyl(r * sw * 0.8, r * sw, h, 5), stem, { p: [x, h / 2, z] }));
    ps.push(part(Sph(r, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), cap, { s: [1, kind === 2 ? 0.45 : 0.75, 1], p: [x, h - 0.02, z], paint: spots, grad: [0.8, 1.15], glow }));
  }
  return merge(ps);
}
// The discoveries' props (used only if the Meshy models fail to load): an old two-wheeled cart lying with its
// handles up, its long side along x like the Meshy one, and a straw beehive on a stump (entrance toward -z).
// Which piece of the cart a triangle belongs to when it breaks: 0 and 1 the wheels, 2 the handles, 3 and 4 the bed.
export const cartPiece = (x, y, z) => Math.abs(z) > 0.66 && x < 0.5 ? (z < 0 ? 0 : 1) : x > 0.75 ? 2 : x < -0.2 ? 3 : 4;
function cart() {
  const w = '#a8743f', dk = '#7d5530', ps = [part(Box(1.9, 0.45, 1.15), w, { p: [-0.1, 0.85, 0] })];
  for (const z of [-1, 1]) {
    ps.push(part(Cyl(0.6, 0.6, 0.1, 14), dk, { p: [-0.25, 0.62, z * 0.75], r: [Math.PI / 2, 0, 0] }));
    ps.push(part(Box(1.3, 0.09, 0.09), dk, { p: [0.95, 1.1, z * 0.5], r: [0, 0, 0.35] }));
  }
  return merge(ps);
}
function beehive() {
  const rings = (x, y, z, c) => { if (Math.sin(y * 34) > 0.3) c.multiplyScalar(0.85); };
  return merge([part(Cyl(0.3, 0.36, 0.5, 8), '#8a5a34', { p: [0, 0.25, 0] }), part(Sph(0.5, 14, 10), '#e8b44a', { s: [1, 1.1, 1], p: [0, 0.98, 0], paint: rings }),
    part(Cyl(0.11, 0.11, 0.08, 10), '#3a2412', { p: [0, 0.8, -0.47], r: [Math.PI / 2, 0, 0] })]);
}
export const PROP_DEFS = {
  cart: { make: cart, hx: 1.38, hy: 0.72, hz: 0.94, cy: 0.72, base: 0, breakAt: 9, retain: 0.75, bonus: 25, sound: 'wood', shards: ['#a8743f', '#7d5530', '#e6c35a'], label: 'Old cart' },
  hive: { make: beehive, hx: 0.5, hy: 0.75, hz: 0.5, cy: 0.75, base: 0, soft: true, breakAt: 1e9, retain: 1, bonus: 0, sound: 'hay', shards: ['#e8b44a', '#8a5a34'], label: 'Beehive' },
  crate: { make: crate, hx: 0.55, hy: 0.55, hz: 0.55, cy: 0.5, base: 0.5, breakAt: 6, retain: 0.78, bonus: 8, sound: 'wood', shards: ['#c99256', '#7d5530'], label: 'Crate' },
  fence: { make: fence, hx: 0.14, hy: 0.62, hz: 1.55, cy: 0.62, base: 0, breakAt: 5, retain: 0.85, bonus: 4, sound: 'wood', shards: ['#a8743f', '#b88250'], label: 'Fence' },
  rail: { make: rail, hx: 0.12, hy: 0.5, hz: 0.8, cy: 0.5, base: 0, breakAt: 4.5, retain: 0.85, bonus: 4, sound: 'wood', shards: ['#9a6a3c', '#b07a46'], label: 'Railing' },
  hay: { make: hay, hx: 0.58, hy: 0.75, hz: 0.78, cy: 0.75, base: 0, soft: true, breakAt: 5, retain: 0.7, bonus: 6, sound: 'hay', shards: ['#e6c35a', '#d4a845'], label: 'Hay bale' },
  pumpkin: { make: pumpkin, hx: 0.5, hy: 0.4, hz: 0.5, cy: 0.38, base: 0, soft: true, breakAt: 4, retain: 0.85, bonus: 7, sound: 'squelch', shards: ['#f28a1e', '#ffc35a'], label: 'Pumpkin' },
  barrel: { make: barrel, hx: 0.45, hy: 0.53, hz: 0.45, cy: 0.53, base: 0, breakAt: 7, retain: 0.75, bonus: 10, sound: 'wood', shards: ['#9a5f32', '#4a4a50'], label: 'Barrel' },
  cactusS: { make: cactusS, hx: 0.35, hy: 0.7, hz: 0.3, cy: 0.7, base: 0, breakAt: 4, retain: 0.85, bonus: 6, sound: 'squelch', shards: ['#5aa64c', '#7cc66a'], label: 'Cactus' },
  pot: { make: pot, hx: 0.37, hy: 0.38, hz: 0.37, cy: 0.38, base: 0, breakAt: 3.5, retain: 0.9, bonus: 9, sound: 'pot', shards: ['#c96b3c', '#f0d2a0'], label: 'Clay pot' },
  snowman: { make: snowman, hx: 0.55, hy: 1.1, hz: 0.55, cy: 1.1, base: 0, breakAt: 4, retain: 0.85, bonus: 12, sound: 'snow', shards: ['#f7fbff', '#ff7b1f', '#24242a'], label: 'Snowman' },
  iceblock: { make: iceblock, hx: 0.62, hy: 0.62, hz: 0.62, cy: 0.62, base: 0, breakAt: 9, retain: 0.7, bonus: 14, sound: 'ice', shards: ['#bfe9ff', '#e6f7ff'], label: 'Ice block' },
  crystal: { make: crystal, hx: 0.5, hy: 0.9, hz: 0.5, cy: 0.9, base: 0, breakAt: 5, retain: 0.85, bonus: 20, sound: 'crystal', shards: ['#b98bff', '#7af0ff', '#ff9be4'], label: 'Crystal' },
  mushroom: { make: () => mushroom(false), hx: 0.5, hy: 0.45, hz: 0.5, cy: 0.45, base: 0, breakAt: 14, bouncy: true, retain: 0.9, bonus: 6, sound: 'squelch', shards: ['#e2343a', '#f4ead6'], label: 'Toadstool' },
  woodpile: { make: woodpile, hx: 0.7, hy: 0.47, hz: 0.72, cy: 0.47, base: 0, breakAt: 5, retain: 0.8, bonus: 6, sound: 'wood', shards: ['#8a5a34', '#c99a62', '#ffffff'], label: 'Woodpile' },
  urn: { make: urn, hx: 0.42, hy: 0.67, hz: 0.42, cy: 0.67, base: 0, breakAt: 3.5, retain: 0.9, bonus: 18, sound: 'pot', shards: ['#c9773f', '#2f2520', '#e8b84a'], label: 'Ancient urn' },
  porcini: { make: porcini, hx: 0.46, hy: 0.42, hz: 0.46, cy: 0.42, base: 0, breakAt: 14, bouncy: true, retain: 0.9, bonus: 6, sound: 'squelch', shards: ['#8a5a34', '#efe3c8'], label: 'Mushroom' },
  glowshroom: { make: () => mushroom(true), hx: 0.5, hy: 0.45, hz: 0.5, cy: 0.45, base: 0, breakAt: 14, bouncy: true, retain: 0.9, bonus: 12, sound: 'crystal', shards: ['#5ef0ff', '#f4ead6'], label: 'Glow shroom' },
};
const propCache = {};
export const propGeo = type => PROP_DEFS[type].geo || propCache[type] || (propCache[type] = PROP_DEFS[type].make());

// ---------- Landmarks (big set pieces off to the sides) ----------
// boxes: collision boxes [cx, cy, cz, hx, hy, hz] in the landmark's own coordinates.
function windmill() {
  const body = merge([
    part(Cyl(2.0, 3.0, 11, 8), '#f3e9d2', { p: [0, 5.5, 0], grad: [0.85, 1.05] }),
    part(Cone(2.7, 3.0, 8), '#8a3b2c', { p: [0, 12.5, 0] }),
    part(Box(1.2, 2.2, 0.3), '#6b4528', { p: [0, 1.1, -2.85] }),
    part(Box(0.7, 0.9, 0.2), '#5c9bd6', { p: [0, 6.5, -2.32] }), part(Box(0.7, 0.9, 0.2), '#5c9bd6', { p: [0, 9.2, -2.1] }),
    part(Cyl(3.4, 3.6, 0.5, 10), '#a08060', { p: [0, 0.25, 0] }),
  ]);
  const ps = [part(Cyl(0.45, 0.45, 1.0, 8), '#5a3a26', { r: [Math.PI / 2, 0, 0] })];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a);
    ps.push(part(Box(0.22, 6.6, 0.12), '#6b4a32', { p: [-s * 3.4, c * 3.4, -0.3], r: [0, 0, a] }));
    ps.push(part(Box(1.3, 5.4, 0.06), '#efe7d8', { p: [-s * 3.8 + c * 0.7, c * 3.8 + s * 0.7, -0.32], r: [0, 0, a], paint: (x, y, z, col) => { if (Math.abs((y * 2.5) % 1) < 0.12) col.set('#6b4a32'); } }));
  }
  return { geo: body, blades: merge(ps), bladePos: [0, 11.0, -3.0], boxes: [[0, 6, 0, 3, 6.5, 3]], r: 8 };
}
function barnParts(ps, ox, oz) {
  const red = '#c8432f', white = '#f4f1ea';
  ps.push(part(Box(8, 5.2, 10), red, { p: [ox, 2.6, oz], grad: [0.85, 1] }));
  ps.push(part(Box(5.1, 0.35, 10.6), '#59606a', { p: [ox - 2.35, 6.0, oz], r: [0, 0, 0.62] }), part(Box(5.1, 0.35, 10.6), '#59606a', { p: [ox + 2.35, 6.0, oz], r: [0, 0, -0.62] }));
  ps.push(part(Box(7.6, 2.4, 9.9), red, { p: [ox, 5.7, oz], s: [0.62, 1, 1] }));
  ps.push(part(Box(3.2, 3.6, 0.2), '#8f2c1f', { p: [ox, 1.8, oz - 5.05] }));
  for (const s of [-1, 1]) ps.push(part(Box(0.18, 4.8, 0.12), white, { p: [ox, 1.8, oz - 5.15], r: [0, 0, s * 0.72] }));
  ps.push(part(Box(3.5, 0.2, 0.14), white, { p: [ox, 3.65, oz - 5.15] }), part(Box(0.2, 3.8, 0.14), white, { p: [ox - 1.7, 1.8, oz - 5.15] }), part(Box(0.2, 3.8, 0.14), white, { p: [ox + 1.7, 1.8, oz - 5.15] }));
  ps.push(part(Box(1.4, 1.4, 0.15), '#f7d77a', { p: [ox, 5.3, oz - 5.1] }));
}
function farm() {
  const ps = [];
  barnParts(ps, 0, 0);
  ps.push(part(Cyl(2.2, 2.2, 12, 14), '#cfd8dc', { p: [7.2, 6, 2.5], paint: (x, y, z, c) => { if (Math.abs(y % 2.4) < 0.18) c.set('#9aa6ad'); } }));
  ps.push(part(Sph(2.25, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), '#b8c3c9', { p: [7.2, 12, 2.5] }));
  ps.push(part(Cyl(0.75, 0.75, 1.1, 12), '#e6c35a', { p: [-5.5, 0.75, -3], r: [0, 0, Math.PI / 2] }), part(Cyl(0.75, 0.75, 1.1, 12), '#e6c35a', { p: [-5.6, 0.75, -1.2], r: [0, 0.3, Math.PI / 2] }));
  ps.push(part(Cyl(0.75, 0.75, 1.1, 12), '#e1bd52', { p: [-5.5, 2.1, -2.1], r: [0, 0, Math.PI / 2] }));
  // a little fenced paddock in front
  for (let i = 0; i < 6; i++) ps.push(part(Box(0.14, 1.1, 0.14), '#a8743f', { p: [-4 + i * 1.6, 0.55, -9] }));
  ps.push(part(Box(8.2, 0.12, 0.08), '#b88250', { p: [0, 0.5, -9] }), part(Box(8.2, 0.12, 0.08), '#b88250', { p: [0, 0.95, -9] }));
  return { geo: merge(ps), boxes: [[0, 3.5, 0, 4.2, 4.5, 5.3], [7.2, 6, 2.5, 2.3, 7, 2.3]], r: 13, pasture: [-2, -16] };
}
function house() {
  const ps = [
    part(Box(6, 3.6, 5), '#f3e3c3', { p: [0, 1.8, 0], grad: [0.88, 1] }),
    part(Cyl(3.6, 3.6, 6.6, 3), '#a3412f', { p: [0, 4.3, 0], r: [-Math.PI / 2, 0, Math.PI / 2], s: [1, 1, 0.62] }),
    part(Box(0.8, 2.2, 0.8), '#8a8078', { p: [1.6, 5.4, 0.8] }),
    part(Box(1.1, 2, 0.15), '#7a4a2a', { p: [0, 1.0, -2.55] }),
  ];
  for (const x of [-1.9, 1.9]) ps.push(part(Box(1.0, 1.0, 0.15), '#7fc4ef', { p: [x, 2.1, -2.55] }), part(Box(1.25, 0.15, 0.2), '#ffffff', { p: [x, 1.55, -2.6] }));
  ps.push(part(Ico(0.8, 0), '#4f9f3d', { p: [3.6, 0.5, -2.6], s: [1, 0.7, 1] }), part(Ico(0.7, 0), '#5cad45', { p: [-3.5, 0.45, -2.7], s: [1, 0.7, 1] }));
  return { geo: merge(ps), boxes: [[0, 2.5, 0, 3.2, 3.2, 2.7]], r: 7 };
}
// A triangular gable (or any prism): w wide, h high, len deep along z (r: [PI/2, 0, -PI/2] turns it along x), its base at y0
const gable = (w, h, len, col, x, y0, z, o = {}) => part(Cyl(1, 1, len, 3, 1, false, Math.PI), col, { s: [w / 1.732, 1, h / 1.5], r: [Math.PI / 2, 0, 0], p: [x, y0 + h / 3, z], ...o });
function cabin() {
  const ps = [];
  for (let i = 0; i < 6; i++) {
    ps.push(part(Cyl(0.32, 0.32, 6.6, 7), i % 2 ? '#8a5a34' : '#7a4e2c', { p: [0, 0.32 + i * 0.6, -2.4], r: [0, 0, Math.PI / 2] }));
    ps.push(part(Cyl(0.32, 0.32, 6.6, 7), i % 2 ? '#8a5a34' : '#7a4e2c', { p: [0, 0.32 + i * 0.6, 2.4], r: [0, 0, Math.PI / 2] }));
    ps.push(part(Cyl(0.32, 0.32, 5.2, 7), i % 2 ? '#7a4e2c' : '#8a5a34', { p: [-3, 0.32 + i * 0.6, 0], r: [Math.PI / 2, 0, 0] }));
    ps.push(part(Cyl(0.32, 0.32, 5.2, 7), i % 2 ? '#7a4e2c' : '#8a5a34', { p: [3, 0.32 + i * 0.6, 0], r: [Math.PI / 2, 0, 0] }));
  }
  ps.push(part(Box(7.4, 0.3, 3.6), '#4a5b3a', { p: [0, 4.3, -1.35], r: [-0.62, 0, 0] }), part(Box(7.4, 0.3, 3.6), '#4a5b3a', { p: [0, 4.3, 1.35], r: [0.62, 0, 0] }));
  ps.push(gable(4.1, 1.35, 6.2, '#8a5a34', 0, 3.62, 0, { r: [Math.PI / 2, 0, -Math.PI / 2] }));
  ps.push(part(Box(0.9, 2.8, 0.9), '#8f8a84', { p: [2.2, 4.8, 1.2] }), part(Box(1.1, 1.9, 0.2), '#5a3a20', { p: [0, 1.0, -2.75] }));
  return { geo: merge(ps), boxes: [[0, 2.5, 0, 3.4, 3, 2.8]], r: 7 };
}
function tower() {
  const ps = [];
  for (const x of [-1.4, 1.4]) for (const z of [-1.4, 1.4]) ps.push(part(Cyl(0.16, 0.2, 9, 6), '#7a5131', { p: [x, 4.5, z] }));
  ps.push(part(Box(3.8, 0.3, 3.8), '#8a6038', { p: [0, 7.5, 0] }), part(Cone(3.2, 2.2, 4), '#5a3a26', { p: [0, 10.2, 0], r: [0, Math.PI / 4, 0] }));
  for (const s of [-1, 1]) ps.push(part(Box(3.8, 0.9, 0.12), '#9a6a3c', { p: [0, 8.1, s * 1.85] }), part(Box(0.12, 0.9, 3.8), '#9a6a3c', { p: [s * 1.85, 8.1, 0] }));
  for (let i = 0; i < 6; i++) ps.push(part(Box(3, 0.1, 0.1), '#7a5131', { p: [0, 1 + i * 1.1, -1.4], r: [0, 0, i % 2 ? 0.5 : -0.5] }));
  return { geo: merge(ps), boxes: [[0, 4.5, 0, 1.8, 5.5, 1.8]], r: 4 };
}
function bigrock() {
  const moss = (x, y, z, c) => { if (y > 0.35) c.set('#5f9a45'); };
  return { geo: merge([part(Ico(4, 1), '#8f9088', { s: [1.3, 0.8, 1], p: [0, 2, 0], paint: moss }), part(Ico(2.6, 1), '#9a9a90', { p: [4, 1.3, 1.5], paint: moss }), part(Ico(2, 1), '#868780', { p: [-3.5, 1, -2], paint: moss })]),
    boxes: [[0, 2.5, 0, 5.2, 3.2, 4]], r: 8 };
}
function mesa() {
  const ps = [];
  const bands = ['#cc7c4c', '#e09a62', '#b8643c', '#e8b07a', '#c46e42'];
  for (let i = 0; i < 6; i++) ps.push(part(Cyl(15 - i * 1.2, 16 - i * 1.2, 4.6, 9), bands[i % bands.length], { p: [0, 2.3 + i * 4.5, 0], r: [0, i * 0.4, 0] }));
  ps.push(part(Cyl(10.5, 10.8, 0.6, 9), '#a8b05a', { p: [0, 27.3, 0] }));
  return { geo: merge(ps), boxes: [[0, 13, 0, 15, 14, 15]], r: 18 };
}
function arch() {
  return { geo: merge([part(new THREE.TorusGeometry(9, 2.2, 7, 14, Math.PI), '#d4895a', { p: [0, 0, 0], paint: (x, y, z, c) => { if (Math.abs(y % 2.2) < 0.5) c.set('#b8643c'); } }),
    part(Ico(3, 0), '#c47a4c', { p: [9, 0.5, 0], s: [1, 0.5, 1] }), part(Ico(3, 0), '#c47a4c', { p: [-9, 0.5, 0], s: [1, 0.5, 1] })]),
    boxes: [[9, 4, 0, 2.6, 5, 2.4], [-9, 4, 0, 2.6, 5, 2.4]], r: 12 };
}
function adobe() {
  return { geo: merge([part(Box(6, 3.4, 5), '#d9a774', { p: [0, 1.7, 0], grad: [0.86, 1.02] }), part(Box(3.4, 2.2, 3), '#e0b182', { p: [-0.9, 4.5, 0.5] }),
    part(Box(1.1, 2, 0.15), '#5a3a20', { p: [0.8, 1, -2.55] }), part(Box(0.8, 0.8, 0.15), '#2f2a40', { p: [-1.6, 2.2, -2.55] }),
    ...[-2, -1, 0, 1, 2].map(i => part(Cyl(0.09, 0.09, 1, 5), '#7a5131', { p: [i * 1.1, 3.1, -2.8], r: [Math.PI / 2, 0, 0] }))]),
    boxes: [[0, 2.2, 0, 3.2, 3, 2.7]], r: 7 };
}
function chalet() {
  return { geo: merge([part(Box(6, 3.4, 5), '#8a5a34', { p: [0, 1.7, 0], grad: [0.8, 1] }),
    part(Box(7, 0.4, 4.2), '#f6f9fd', { p: [0, 4.6, -1.5], r: [-0.82, 0, 0] }), part(Box(7, 0.4, 4.2), '#f6f9fd', { p: [0, 4.6, 1.5], r: [0.82, 0, 0] }),
    gable(4.6, 2.35, 5.9, '#7a4e2c', 0, 3.4, 0, { r: [Math.PI / 2, 0, -Math.PI / 2] }),
    part(Box(1.1, 2, 0.15), '#5a3a20', { p: [0, 1, -2.55] }), part(Box(1, 1, 0.15), '#ffd77a', { p: [-1.8, 2.1, -2.55], glow: 0.6 }), part(Box(1, 1, 0.15), '#ffd77a', { p: [1.8, 2.1, -2.55], glow: 0.6 }),
    part(Box(0.8, 2, 0.8), '#8f8a84', { p: [2, 5.4, 0.8] })]),
    boxes: [[0, 2.5, 0, 3.2, 3.2, 2.8]], r: 7, glow: true, smoke: [2, 6.7, 0.8] };
}
// ---------- Snowy cabins ----------
// A roof slab on one side of a ridge along z (side -1 or 1), with a thick layer of snow and icicles along the eave
function snowRoof(ps, side, halfW, rise, y0, depth, over, wood) {
  const a = Math.atan2(rise, halfW), L = Math.hypot(halfW, rise) + over, cx = side * (halfW - Math.cos(a) * over) / 2, cy = y0 + (rise + Math.sin(a) * over) / 2 - 0.05;
  const nx = side * Math.sin(a), ny = Math.cos(a);
  ps.push(part(Box(L, 0.28, depth), wood, { p: [cx, cy, 0], r: [0, 0, -side * a] }));
  ps.push(part(Box(L + 0.08, 0.5, depth + 0.1), '#f6f9fd', { p: [cx + nx * 0.36, cy + ny * 0.36, 0], r: [0, 0, -side * a], grad: [0.9, 1.02] }));
  const ex = side * (halfW + Math.cos(a) * over) * 0.98, ey = y0 - Math.sin(a) * over;
  for (let z = -depth / 2 + 0.3; z < depth / 2 - 0.2; z += 0.42) {
    const h = 0.3 + hash1(z * 7.3 + side) * 0.55;
    ps.push(part(Cone(0.07, h, 4), '#d6f2ff', { p: [ex, ey - h / 2 - 0.05, z], r: [Math.PI, 0, 0], glow: 0.15 }));
  }
}
// A snowy log cabin: thick snow on the roof, icicles, warm windows, a smoking stone chimney, firewood and a lamp
function snowcabin() {
  const ps = [];
  for (let i = 0; i < 6; i++) {
    const y = 0.3 + i * 0.58, c1 = i % 2 ? '#8a5a34' : '#7a4e2c', c2 = i % 2 ? '#7a4e2c' : '#8a5a34';
    for (const z of [-2.5, 2.5]) ps.push(part(Cyl(0.3, 0.3, 7, 7), c1, { p: [0, y, z], r: [0, 0, Math.PI / 2] }));
    for (const x of [-3.2, 3.2]) ps.push(part(Cyl(0.3, 0.3, 5.6, 7), c2, { p: [x, y, 0], r: [Math.PI / 2, 0, 0] }));
  }
  ps.push(gable(6.4, 2.2, 5.0, '#8a5a34', 0, 3.48, 0));
  snowRoof(ps, 1, 3.2, 2.2, 3.5, 6.4, 0.9, '#5a3a26'); snowRoof(ps, -1, 3.2, 2.2, 3.5, 6.4, 0.9, '#5a3a26');
  ps.push(part(Cyl(0.36, 0.36, 6.5, 6), '#f6f9fd', { p: [0, 5.98, 0], r: [Math.PI / 2, 0, 0] }));
  ps.push(part(Box(1.2, 2.1, 0.15), '#5a3a20', { p: [0, 1.05, -2.84] }), part(Box(0.9, 0.8, 0.12), '#ffd77a', { p: [-1.9, 1.9, -2.84], glow: 0.85 }), part(Box(0.9, 0.8, 0.12), '#ffd77a', { p: [1.9, 1.9, -2.84], glow: 0.85 }),
    part(Box(0.12, 0.8, 0.9), '#ffd77a', { p: [3.54, 1.9, 0], glow: 0.85 }), part(Box(0.12, 0.8, 0.9), '#ffd77a', { p: [-3.54, 1.9, 0], glow: 0.85 }),
    part(Box(0.6, 0.6, 0.12), '#ffd77a', { p: [0, 4.3, -2.6], glow: 0.7 }));
  ps.push(part(Box(0.95, 3.6, 0.95), '#8f8a84', { p: [2.1, 5.2, 1.3], grad: [0.8, 1.05] }), part(Box(1.1, 0.22, 1.1), '#f6f9fd', { p: [2.1, 7.08, 1.3] }));
  for (const [x, z, k] of [[-3.8, 1.6, 1.2], [3.9, -1.6, 1], [0.8, 3.3, 1.3], [-2.4, -3.6, 0.8]]) ps.push(part(Ico(1.3 * k, 1), '#f4f8fc', { p: [x, -0.35 * k, z], s: [1.5, 0.7, 1.2], grad: [0.88, 1.02] }));
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) ps.push(part(Cyl(0.17, 0.17, 1.6, 6), i % 2 ? '#8a5a34' : '#a8743f', { p: [-4.25, 0.17 + r * 0.3, -1.6 + i * 0.34 + r * 0.17], r: [0, 0, Math.PI / 2] }));
  ps.push(part(Box(1.7, 0.16, 1.9), '#f6f9fd', { p: [-4.25, 0.98, -0.95] }));
  ps.push(part(Cyl(0.06, 0.07, 2.5, 5), '#3a3a40', { p: [2.2, 1.25, -4.2] }), part(Box(0.34, 0.42, 0.34), '#ffe08a', { p: [2.2, 2.65, -4.2], glow: 1 }), part(Cone(0.3, 0.28, 4), '#3a3a40', { p: [2.2, 3.0, -4.2], r: [0, Math.PI / 4, 0] }));
  return { geo: merge(ps), boxes: [[0, 1.8, 0, 3.5, 1.8, 2.8], [0, 4.6, 0, 3.4, 1.3, 3.1], [2.1, 5.2, 1.3, 0.5, 1.8, 0.5]], r: 7, glow: true, smoke: [2.1, 7.4, 1.3] };
}
// An A-frame lodge: a steep snowy roof down to the ground, a big glowing window and a deck
function lodge() {
  const ps = [];
  snowRoof(ps, 1, 5, 8, 0.2, 8.6, 0.5, '#5a3a26'); snowRoof(ps, -1, 5, 8, 0.2, 8.6, 0.5, '#5a3a26');
  ps.push(gable(10, 8, 8.2, '#a8743f', 0, 0.2, 0, { grad: [0.85, 1.05] }));
  ps.push(part(Box(3.2, 3.6, 0.12), '#ffd77a', { p: [0, 3.9, -4.12], glow: 0.8 }), part(Box(0.16, 3.6, 0.16), '#5a3a20', { p: [0, 3.9, -4.2] }), part(Box(3.2, 0.16, 0.16), '#5a3a20', { p: [0, 3.9, -4.2] }),
    part(Box(1.3, 2.2, 0.14), '#5a3a20', { p: [2.6, 1.3, -4.12] }), part(Box(9, 0.3, 2.6), '#8a6038', { p: [0, 0.35, -5.4] }), part(Box(9.1, 0.18, 2.7), '#f6f9fd', { p: [0, 0.56, -5.4] }));
  for (const x of [-4.3, -2.15, 2.15, 4.3]) ps.push(part(Box(0.14, 1.0, 0.14), '#7a5131', { p: [x, 1.0, -6.6] }));
  ps.push(part(Box(8.8, 0.12, 0.12), '#7a5131', { p: [0, 1.45, -6.6] }));
  ps.push(part(Box(1.0, 3, 1.0), '#8f8a84', { p: [-2.2, 6.8, 2.4] }), part(Box(1.15, 0.22, 1.15), '#f6f9fd', { p: [-2.2, 8.4, 2.4] }));
  for (const [x, z, k] of [[5.8, 2, 1.2], [-5.9, -1.2, 1], [3.5, 5.2, 1]]) ps.push(part(Ico(1.3 * k, 1), '#f4f8fc', { p: [x, -0.35 * k, z], s: [1.5, 0.7, 1.2] }));
  return { geo: merge(ps), boxes: [[0, 2.5, 0, 4.5, 2.5, 4.3], [0, 6.2, 0, 2.2, 1.8, 4.3]], r: 7, glow: true, smoke: [-2.2, 8.8, 2.4] };
}
// An ice-fishing hut for the frozen lakes
export function fishHutGeo() {
  const ps = [part(Box(2.2, 2, 2.4), '#c0392b', { p: [0, 1, 0], grad: [0.8, 1.05] }), gable(2.6, 1.0, 2.8, '#f6f9fd', 0, 2, 0),
    part(Box(0.8, 1.5, 0.1), '#5a3a20', { p: [0, 0.8, -1.22] }), part(Box(0.5, 0.4, 0.1), '#ffd77a', { p: [0.8, 1.4, 1.22], glow: 0.6 }),
    part(Cyl(0.45, 0.45, 0.04, 12), '#1f4f6e', { p: [-2.0, 0.02, -0.6] }), part(Cyl(0.03, 0.03, 1.4, 4), '#3a3a40', { p: [-2.4, 0.7, -0.9], r: [0.4, 0, 0.3] }),
    part(Box(0.4, 0.3, 0.4), '#7a5131', { p: [-1.4, 0.15, 0.4] })];
  return merge(ps);
}
function icespire() {
  return { geo: merge([part(Cone(2.2, 14, 6), '#bfe9ff', { p: [0, 7, 0], glow: 0.3, grad: [0.85, 1.1] }), part(Cone(1.4, 9, 6), '#d6f2ff', { p: [2.4, 4.5, 1], r: [0, 0, -0.25], glow: 0.3 }),
    part(Cone(1.2, 7, 6), '#a6dcf5', { p: [-2, 3.5, -0.8], r: [0.15, 0, 0.3], glow: 0.3 })]), boxes: [[0, 6, 0, 2.6, 7, 2.6]], r: 5, glow: true };
}
function bigshroom() {
  const spots = (x, y, z, c) => { if (y > 0.5 && hash1(Math.round(x * 1.2) * 3.3 + Math.round(z * 1.2) * 1.7 + Math.round(y * 1.2)) < 0.2) c.set('#fff2fb'); };
  return { geo: merge([part(Cyl(1.0, 1.5, 9, 10), '#f4ead6', { p: [0, 4.5, 0], grad: [0.85, 1.05] }),
    part(Sph(6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#e66ad0', { s: [1, 0.6, 1], p: [0, 8.6, 0], paint: spots, glow: 0.35 }),
    part(Cyl(5.9, 5.9, 0.3, 16), '#ffd6f2', { p: [0, 8.6, 0], glow: 0.5 })]), boxes: [[0, 4.5, 0, 1.6, 5, 1.6], [0, 10, 0, 6, 1.8, 6]], r: 7, glow: true };
}
function spire() {
  return { geo: merge([part(Oct(3), '#b98bff', { s: [0.7, 3.4, 0.7], p: [0, 9, 0], glow: 0.55 }), part(Oct(2), '#7af0ff', { s: [0.7, 3, 0.7], p: [3, 5, 1], r: [0, 0, -0.35], glow: 0.55 }),
    part(Oct(1.8), '#ff9be4', { s: [0.7, 3, 0.7], p: [-2.6, 4.6, -1], r: [0.2, 0, 0.4], glow: 0.55 }), part(Ico(3.5, 0), '#7a6a92', { s: [1.4, 0.45, 1.2], p: [0, 0.6, 0] })]),
    boxes: [[0, 7, 0, 3, 8, 3]], r: 6, glow: true };
}
// Giant red toadstools growing in a clump
function toadstool() {
  const ps = [];
  for (const [x, z, h, r] of [[0, 0, 5.6, 3.4], [3.7, 1.7, 3.5, 2.1], [-2.7, 2.5, 2.3, 1.45], [1.3, -3.1, 1.6, 1.0]]) {
    const spots = (sx, sy, sz, c) => { if (sy > r * 0.12 && hash1(Math.round(sx / r * 4.2) * 3.3 + Math.round(sz / r * 4.2) * 1.7 + Math.round(sy / r * 4.2) * 5.1) < 0.22) c.set('#fff6ec'); };
    ps.push(part(Cyl(r * 0.22, r * 0.32, h, 9), '#f4ead6', { p: [x, h / 2, z], grad: [0.8, 1.05] }));
    ps.push(part(Sph(r, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), '#e2343a', { s: [1, 0.62, 1], p: [x, h - 0.15, z], paint: spots, grad: [0.85, 1.1] }));
    ps.push(part(Cyl(r * 0.97, r * 0.97, 0.14, 14), '#f1dcc0', { p: [x, h - 0.13, z] }));
  }
  return { geo: merge(ps), boxes: [[0, 2.8, 0, 0.9, 2.8, 0.9], [0, 6.1, 0, 3.2, 0.9, 3.2], [3.7, 1.8, 1.7, 0.6, 1.8, 0.6], [3.7, 3.9, 1.7, 2, 0.6, 2]], r: 6 };
}
// A big mossy fallen log with shelf fungus and mushrooms on it
function log() {
  const moss = (x, y, z, c) => { if (x > 0.62) c.set('#5f9a45'); else if (x > 0.42) c.lerp(new THREE.Color('#5f9a45'), 0.5); };
  const ps = [part(Cyl(0.92, 1.05, 11, 10), '#7a5131', { r: [0, 0, Math.PI / 2], p: [0, 0.9, 0], paint: moss })];
  for (const x of [-5.52, 5.52]) ps.push(part(Cyl(0.8, 0.8, 0.06, 10), '#d2a66c', { r: [0, 0, Math.PI / 2], p: [x, 0.9, 0] }));
  ps.push(part(Cyl(0.18, 0.28, 2.2, 5), '#7a5131', { p: [1.8, 2.2, 0.2], r: [0.3, 0, -0.35] }), part(Ico(0.7, 0), '#5f9a45', { p: [2.3, 3.2, 0.5], s: [1, 0.7, 1] }));
  for (const [x, y, z, r] of [[-2.8, 1.1, -1.02, 0.42], [-2.1, 0.7, -1.04, 0.34], [3.4, 1.0, -1.0, 0.38]])
    ps.push(part(Cyl(r, r, 0.09, 9, 1, false, 0, Math.PI), '#e8913a', { p: [x, y, z], r: [0, 0, 0] }));
  for (const [x, z, h, r, col] of [[-1.2, 0.1, 0.35, 0.22, '#e2343a'], [-0.8, -0.3, 0.25, 0.15, '#e2343a'], [0.6, 0.2, 0.3, 0.2, '#8a5a34'], [3.9, -0.1, 0.28, 0.18, '#e2343a']]) {
    ps.push(part(Cyl(r * 0.3, r * 0.35, h, 5), '#f4ead6', { p: [x, 1.85 + h / 2, z] }));
    ps.push(part(Sph(r, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), col, { s: [1, 0.7, 1], p: [x, 1.85 + h, z] }));
  }
  return { geo: merge(ps), boxes: [[0, 0.9, 0, 5.5, 0.95, 1.0]], r: 6.5 };
}
// A mossy rock cliff with a waterfall pouring into a little pool. The falling water and its foam are
// added by the world (falls / foams), in this model's own space; the pool faces the model's -z.
function cascade() {
  const moss = (x, y, z, c) => { if (y > 0.25) c.set('#5f9a45'); else if (y > -0.1) c.lerp(new THREE.Color('#5f9a45'), 0.4); };
  const ps = [
    part(Ico(5.4, 1), '#8f9088', { s: [1.5, 1.5, 1.1], p: [0, 5.2, 3.2], paint: moss }),
    part(Ico(4.4, 1), '#86877f', { s: [1, 1.2, 1], p: [-6.2, 3.6, 2.4], paint: moss }),
    part(Ico(4.1, 1), '#94958c', { s: [1, 1.25, 1], p: [6.3, 3.8, 2.6], paint: moss }),
    part(Ico(3.8, 1), '#8a8b83', { s: [1.4, 1, 1.1], p: [0.6, 11.4, 4.4], paint: moss }),
    part(Ico(3.0, 1), '#909189', { p: [-3.8, 9.4, 4.4], paint: moss }),
    part(Ico(2.6, 1), '#909189', { p: [4.2, 9.2, 4.6], paint: moss }),
    part(Box(4.2, 0.9, 3.4), '#7f8079', { p: [0, 13.3, -1.2], r: [-0.08, 0, 0] }),
    part(Box(2.6, 0.2, 4.4), '#5ab8e8', { p: [0, 13.82, 0.2], glow: 0.12 }),
    part(Cyl(5.75, 5.95, 2.7, 18, 1, true), '#8a8b83', { p: [0, -1.2, -7.4], paint: (x, y, z, c) => { if (y > 1.1) c.set('#5f9a45'); } }), // stone basin wall
    part(Cyl(5.4, 5.6, 0.1, 18), '#2f8fd0', { p: [0, 0.14, -7.4], glow: 0.12 }),
    part(Cyl(4.0, 4.0, 0.11, 18), '#1f6fae', { p: [0, 0.15, -7.2] }),
  ];
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 6.283 + 0.3, rr = 5.6 + hash1(i * 3.7) * 0.6;
    if (Math.sin(a) > 0.55) continue; // the cliff side has no stones
    ps.push(part(Ico(0.55 + hash1(i) * 0.5, 0), '#9a9a92', { p: [Math.cos(a) * rr, 0.25, -7.4 + Math.sin(a) * rr], s: [1.3, 0.7, 1], r: [0, i, 0], paint: moss }));
  }
  for (const [x, z, s] of [[-7.5, -4.5, 1.1], [7.8, -5.2, 0.95], [-5.6, -10.6, 0.8]]) ps.push(part(Ico(0.9, 0), '#4f9f3d', { p: [x, 0.5 * s, z], s: [s * 1.3, s * 0.8, s * 1.1] }));
  return { geo: merge(ps), boxes: [[0, 6.5, 3.2, 8.5, 6.5, 4.5]], r: 11, glow: true,
    falls: [[0, 13.7, -2.95, 3.0, 13.6]], foams: [[0, 0.22, -5.2, 3.2]], mist: [0, 0.6, -5.4], pool: [0, -7.4, 5.8] };
}
// ---------- Ancient ruins in the desert canyon ----------
const SAND = ['#dcb57e', '#cfa56c', '#e6c48e', '#d4ab72'];
const ss = i => SAND[((Math.round(i) % SAND.length) + SAND.length) % SAND.length];
const drift = (x, z, s) => part(Ico(s, 1), '#e9cf98', { p: [x, -s * 0.55, z], s: [1.4, 0.75, 1.2], grad: [0.85, 1.05] }); // a sand drift
// A temple platform with two rows of columns (some broken), a beam or two still in place, and fallen drums
function temple() {
  const flute = (x, y, z, c) => { if (Math.cos(Math.atan2(z, x) * 10) > 0.45) c.multiplyScalar(0.88); };
  const ps = [part(Box(15, 1.0, 10), '#cfa56c', { p: [0, 0.5, 0], grad: [0.78, 1] }), part(Box(13.4, 0.8, 8.4), '#dcb57e', { p: [0, 1.4, 0], grad: [0.85, 1] }),
    part(Box(5, 0.5, 1.4), '#d4ab72', { p: [0, 0.25, -5.6] }), drift(-6.5, -4.5, 2.2), drift(7, 4.5, 2.6)];
  const H = [6.5, 6.5, 3.1, 6.5, 1.6, 0.9, 6.5, 4.2, 6.5, 6.5], boxes = [[0, 0.9, 0, 7.5, 0.9, 5]];
  H.forEach((h, i) => {
    const x = -5.4 + (i % 5) * 2.7, z = i < 5 ? -2.8 : 2.8;
    ps.push(part(Box(1.3, 0.3, 1.3), '#cfa56c', { p: [x, 1.95, z] }), part(Cyl(0.5, 0.56, h, 10), ss(i), { p: [x, 1.8 + h / 2, z], paint: flute, grad: [0.85, 1.05] }));
    if (h > 6) ps.push(part(Box(1.45, 0.45, 1.45), '#e6c48e', { p: [x, 1.8 + h + 0.22, z] }));
    boxes.push([x, 1.8 + h / 2, z, 0.55, h / 2, 0.55]);
  });
  ps.push(part(Box(4.3, 0.8, 1.35), '#d8b07a', { p: [-4.05, 9.2, -2.8] }), part(Box(4.3, 0.8, 1.35), '#d8b07a', { p: [4.05, 9.2, 2.8] }));
  for (const [x, z, a] of [[8.8, -1.2, 0.4], [10.1, 1.4, -0.3], [-9.2, 2.6, 1.2], [3.2, -6.6, 1.5]]) ps.push(part(Cyl(0.5, 0.5, 1.35, 10), '#d4ab72', { p: [x, 0.42, z], r: [0, a, Math.PI / 2], paint: flute }));
  return { geo: merge(ps), boxes, r: 10 };
}
// A tall obelisk with carved bands, and its broken tip lying beside it
function obelisk() {
  const ps = [part(Box(3.4, 1, 3.4), '#cfa56c', { p: [0, 0.5, 0] }), part(Box(2.5, 0.6, 2.5), '#d4ab72', { p: [0, 1.3, 0] }),
    part(Cyl(0.78, 1.22, 11, 4), '#dcb57e', { p: [0, 7.1, 0], r: [0, Math.PI / 4, 0], grad: [0.82, 1.08] })];
  for (let i = 0; i < 5; i++) { const y = 3.2 + i * 1.9, k = 1.22 - ((y - 1.6) / 11) * 0.44; ps.push(part(Cyl(k + 0.03, k + 0.03, 0.22, 4), '#b78a55', { p: [0, y, 0], r: [0, Math.PI / 4, 0] })); }
  ps.push(part(Cone(0.6, 1.2, 4), '#e8b84a', { p: [3.6, 0.55, 1.4], r: [0.3, 0.6, Math.PI / 2 - 0.15], glow: 0.15 }), drift(1.2, 2.6, 1.6), drift(-1.8, -1.6, 1.3));
  return { geo: merge(ps), boxes: [[0, 6.5, 0, 1.2, 6.5, 1.2]], r: 5, glow: true };
}
// A crumbling stepped pyramid with a stairway up the front and a little shrine on top
function pyramid() {
  const ps = [], boxes = [];
  for (let i = 0; i < 6; i++) {
    const w = 22 - i * 3.6;
    ps.push(part(Box(w, 2.2, w), ss(i), { p: [0, 1.1 + i * 2.2, 0], grad: [0.82, 1.04] }));
    boxes.push([0, 1.1 + i * 2.2, 0, w / 2, 1.1, w / 2]);
  }
  const L = Math.hypot(9, 13.2), stair = (x, y, z, c) => { if (((Math.floor(z * 2.5) % 2) + 2) % 2) c.multiplyScalar(0.84); };
  ps.push(part(Box(4.4, 0.5, L), '#e6c48e', { p: [0, 6.6, -6.5], r: [-Math.atan2(13.2, 9), 0, 0], paint: stair }));
  ps.push(part(Box(4.2, 3, 4.2), '#cfa56c', { p: [0, 14.7, 0] }), part(Box(1.3, 2, 0.2), '#3a2a1e', { p: [0, 14.2, -2.12] }), part(Box(5, 0.5, 5), '#dcb57e', { p: [0, 16.45, 0] }));
  for (const [x, z, k] of [[10.5, -9.5, 1.2], [9, -11.2, 0.8], [11.8, -7.5, 0.9], [-10.8, 10.4, 1]]) ps.push(part(Box(1.6 * k, 1.1 * k, 1.3 * k), '#d4ab72', { p: [x, 0.4 * k, z], r: [0.2, x, 0.1] }));
  ps.push(drift(-9, -10, 3), drift(10.5, 9, 3.4));
  return { geo: merge(ps), boxes, r: 13 };
}
// A giant weathered stone head, half buried in the sand
function stonehead() {
  const stripes = (x, y, z, c) => { if (((Math.floor(y * 1.6) % 2) + 2) % 2) c.set('#c8995e'); };
  return { geo: merge([part(Box(5.8, 4.6, 4.2), '#dcb57e', { p: [0, 3.3, 1.0], paint: stripes }), part(Ico(3.1, 1), '#d8b07a', { s: [0.86, 1.12, 0.95], p: [0, 2.6, -0.5], grad: [0.85, 1.05] }),
    part(Box(3.6, 0.55, 1.1), '#cfa56c', { p: [0, 4.0, -2.75] }), part(Box(0.75, 1.5, 1.2), '#d4ab72', { p: [0, 2.75, -3.35], r: [-0.12, 0, 0] }),
    part(Box(0.95, 0.35, 0.3), '#5a4630', { p: [-0.95, 3.45, -3.3] }), part(Box(0.95, 0.35, 0.3), '#5a4630', { p: [0.95, 3.45, -3.3] }),
    part(Box(1.6, 0.25, 0.3), '#8a6a44', { p: [0, 1.75, -3.28] }), part(Box(0.15, 2.4, 0.2), '#a8794a', { p: [1.6, 3.4, -2.6], r: [0, 0, 0.35] }),
    drift(0, -1.5, 4.6), drift(3.5, 2, 3)]), boxes: [[0, 3, 0, 3, 3, 3]], r: 6 };
}
// A crumbling stone wall with an archway, built of blocks
function ruinwall() {
  const ps = [], boxes = [];
  const col = (x0, n, top) => { for (let r = 0; r < top; r++) for (let i = 0; i < n; i++) { if (r === top - 1 && hash1(x0 * 7 + i * 3.1 + r) < 0.4) continue; ps.push(part(Box(1.18, 0.62, 1.2), ss(i + r * 3 + x0), { p: [x0 + i * 1.2 + (r % 2 ? 0.3 : 0), 0.31 + r * 0.62, 0] })); } };
  col(-9, 5, 8); col(3.6, 4, 5); col(-3.3, 1, 7); col(2.3, 1, 7);
  ps.push(part(new THREE.TorusGeometry(2.2, 0.62, 6, 10, Math.PI), '#d4ab72', { p: [-0.5, 4.4, 0] }));
  for (const [x, z, a] of [[6.5, -2.2, 0.5], [7.6, -1.4, 1.2], [-6, -2.6, 0.2], [0.8, -2.4, 2]]) ps.push(part(Box(1.18, 0.62, 1.2), '#d4ab72', { p: [x, 0.3, z], r: [0.1, a, 0.15] }));
  ps.push(drift(-6, 1.6, 2), drift(6, 1.5, 1.6));
  boxes.push([-6.3, 2.5, 0, 3.2, 2.5, 0.7], [5.6, 1.6, 0, 2.6, 1.6, 0.7], [-2.7, 2.2, 0, 0.7, 2.2, 0.7], [1.7, 2.2, 0, 0.7, 2.2, 0.7]);
  return { geo: merge(ps), boxes, r: 9 };
}
// Hoodoos: tall pillars of banded rock, each with a dark cap stone
function hoodoos() {
  const bands = ['#c4683e', '#e09a62', '#b5552f', '#e8b07a', '#cf7a48'], ps = [], boxes = [];
  for (const [x, z, h, r] of [[0, 0, 11, 1.5], [3.6, 1.8, 8, 1.2], [-3.2, 2.4, 6.5, 1.1], [1.2, 4.6, 9.5, 1.3]]) {
    const n = Math.round(h / 1.4);
    for (let i = 0; i < n; i++) { const k = 1 - 0.18 * Math.sin(i * 1.7 + x); ps.push(part(Cyl(r * k * 0.9, r * k, h / n + 0.02, 7), bands[(((i + Math.round(x)) % bands.length) + bands.length) % bands.length], { p: [x, (i + 0.5) * (h / n), z], r: [0, i, 0] })); }
    ps.push(part(Ico(r * 1.35, 0), '#7a4a32', { s: [1.2, 0.55, 1.1], p: [x, h + r * 0.3, z] }));
    boxes.push([x, h / 2, z, r * 0.8, h / 2, r * 0.8]);
  }
  return { geo: merge(ps), boxes, r: 7 };
}
// A huge ancient gateway standing over the throwing lane (pillars outside the lane, the lintel high above it)
function gate() {
  const ps = [], boxes = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) ps.push(part(Box(3.4 - (i % 2) * 0.2, 3.2, 3.4 - (i % 2) * 0.2), ss(i + (s > 0 ? 1 : 0)), { p: [s * 24 + (i % 3 - 1) * 0.08, 1.6 + i * 3.2, 0], grad: [0.88, 1.04] }));
    ps.push(part(Box(4.6, 1, 4.6), '#e6c48e', { p: [s * 24, 22.9, 0] }), part(Box(4.6, 1.2, 4.6), '#cfa56c', { p: [s * 24, 0.4, 0] }), drift(s * 24, -2.6, 3), drift(s * 25.5, 2.4, 2.4));
    boxes.push([s * 24, 11.7, 0, 2.2, 11.7, 2.2]);
  }
  for (let i = 0; i < 9; i++) { if (i === 0) continue; ps.push(part(Box(5.96, 2.8, 3.6), ss(i * 2), { p: [-24 + i * 6, 24.8, 0], grad: [0.86, 1.04] })); }
  ps.push(part(Box(2.6, 1.4, 3.6), ss(3), { p: [-25.4, 24.0, 0], r: [0, 0, 0.12] }), part(Box(4, 2.4, 3.2), '#d4ab72', { p: [-29.5, 1.1, -3], r: [0.2, 0.6, 0.15] }));
  ps.push(part(Box(51, 0.45, 3.9), '#b78a55', { p: [0.6, 23.3, 0] }), part(Cyl(2.1, 2.1, 0.35, 16), '#e8b84a', { p: [0, 24.8, -1.95], r: [Math.PI / 2, 0, 0], glow: 0.25 }),
    part(Cyl(1.3, 1.3, 0.4, 16), '#c98f2e', { p: [0, 24.8, -2.05], r: [Math.PI / 2, 0, 0], glow: 0.2 }));
  boxes.push([1.5, 24.8, 0, 26, 1.5, 1.85]);
  return { geo: merge(ps), boxes, r: 3, glow: true, noAO: true };
}
// ---------- Fantasy World ----------
const ISLE_ROCK = ['#9c88c4', '#8a76b4', '#b49ad6', '#7f6da8', '#a892cf'];
// A floating island: a grassy top on a jagged rocky underside, with roots and glowing crystals hanging below it.
// Its top is at y0; it is R across and about depth deep.
function isleBody(ps, R, depth, seed, x0 = 0, y0 = 0, z0 = 0, crystals = 4) {
  const H = i => hash1(seed * 13.7 + i * 7.3);
  ps.push(part(Cyl(R, R * 0.96, 0.8, 13), '#86dca0', { p: [x0, y0 - 0.4, z0], r: [0, H(1) * 3, 0], grad: [0.88, 1.05] }));
  const sh = Math.min(1.6, R * 0.32), sb = 0.8 + sh; // soil thickness, and how far down the rock starts
  ps.push(part(Cyl(R * 0.96, R * 0.86, sh, 13), '#b08a9a', { p: [x0, y0 - 0.8 - sh / 2, z0], r: [0, H(2) * 3, 0], grad: [0.8, 1.0] }));
  for (let i = 0; i < 6; i++) { // the jagged rock underneath: overlapping upside-down cones in layered colours
    const a = H(i + 3) * 6.28, off = i ? R * 0.32 * H(i + 9) : 0, r = R * (0.92 - i * 0.11) * (0.85 + H(i + 15) * 0.3), h = depth * (i ? 0.45 + 0.4 * H(i + 21) : 1);
    ps.push(part(Cone(r, h, 7), ISLE_ROCK[(i + Math.round(seed)) % 5], { p: [x0 + Math.cos(a) * off, y0 - sb + 0.1 - h / 2, z0 + Math.sin(a) * off], r: [Math.PI, a, 0], grad: [1.12, 0.62] }));
  }
  for (let i = 0; i < 7; i++) { // roots dangling from the soil
    const a = H(i + 30) * 6.28, rr = R * (0.7 + H(i + 37) * 0.22), l = R * (0.16 + H(i + 44) * 0.36);
    ps.push(part(Cyl(0.06, 0.12, l, 4), '#6b4a4e', { p: [x0 + Math.cos(a) * rr, y0 - sb + 0.2 - l / 2, z0 + Math.sin(a) * rr], r: [(H(i + 51) - 0.5) * 0.5, 0, (H(i + 58) - 0.5) * 0.5] }));
  }
  for (let i = 0; i < crystals; i++) { // glowing crystals pointing down from the rock
    const a = H(i + 60) * 6.28, rr = R * (0.25 + H(i + 67) * 0.4), l = 1.4 + H(i + 74) * 2.6, col = ['#7af0ff', '#ff9be4', '#c58bff', '#9fb8ff'][i % 4];
    hexCrystal(ps, x0 + Math.cos(a) * rr, y0 - sb - depth * (0.25 + H(i + 81) * 0.25), z0 + Math.sin(a) * rr, 0.25 + l * 0.06, l, Math.PI - 0.3 + H(i + 88) * 0.6, a, col, 0.65);
  }
  for (let i = 0; i < 6; i++) { // grass tufts and little flowers on the rim
    const a = H(i + 90) * 6.28, rr = R * (0.55 + H(i + 95) * 0.35);
    ps.push(part(Ico(0.35 + H(i + 99) * 0.3, 0), i % 3 ? '#6fcf8e' : '#ff9be4', { p: [x0 + Math.cos(a) * rr, y0 + 0.05, z0 + Math.sin(a) * rr], s: [1, 0.6, 1] }));
  }
}
// A blossom tree built from parts (so it can sit on an island)
function blossomOn(ps, x, y, z, s, leaf) {
  ps.push(part(Cyl(0.18 * s, 0.32 * s, 2.4 * s, 6), '#5b3d3a', { p: [x + 0.15 * s, y + 1.2 * s, z], r: [0, 0, -0.12] }));
  ps.push(part(Cyl(0.12 * s, 0.16 * s, 1.5 * s, 5), '#5b3d3a', { p: [x - 0.45 * s, y + 2.6 * s, z], r: [0, 0, 0.7] }));
  for (const [dx, dy, dz, r] of [[0.3, 3.6, 0, 1.6], [-1.1, 3.3, 0.3, 1.15], [1.25, 3.25, -0.3, 1.05], [0.1, 4.6, 0.2, 0.95]])
    ps.push(part(Ico(r * s, 1), leaf, { p: [x + dx * s, y + dy * s, z + dz * s], grad: [0.78, 1.12] }));
}
// A spring on top of an island that pours over the edge (the water itself is added by the world: falls, fading into mist)
function spring(ps, x, y, z, w) {
  ps.push(part(Cyl(w * 0.9, w * 0.9, 0.12, 10), '#6fd2f2', { p: [x, y + 0.02, z], s: [1, 1, 0.8], glow: 0.25 }));
  ps.push(part(Box(w, 0.14, 1.6), '#8fe2f8', { p: [x, y + 0.03, z - 1.1], glow: 0.25 }));
}
function island() {
  const ps = [], R = 8.5, leaf = ['#f6a6d2', '#c7a8f5'];
  isleBody(ps, R, 11, 1);
  blossomOn(ps, 1.6, 0, 1.8, 1.25, leaf[0]); blossomOn(ps, -3.2, 0, 2.6, 0.9, leaf[1]);
  hexCrystal(ps, 4.6, 0, -1, 0.35, 2.2, 0.25, 0.5, '#7af0ff'); hexCrystal(ps, 5.1, 0, -0.2, 0.25, 1.3, 0.5, 1.4, '#ff9be4');
  spring(ps, -2.2, 0, -5.6, 1.5);
  return { geo: merge(ps), boxes: [[0, -1.2, 0, 6.2, 1.2, 6.2], [0, -6, 0, 4, 3.6, 4]], r: 9, glow: true, float: true, fly: [15, 14],
    falls: [[-2.2, 0.05, -R * 0.97, 2.4, 15]], foams: [], mist: [-2.2, -12, -R - 1.5], fallFade: true };
}
// A little group of floating rocks, each with a grassy top
function isles() {
  const ps = [];
  for (const [x, y, z, R, seed] of [[0, 0, 0, 4.2, 3], [6.5, 2.8, 3, 2.4, 5], [-5.8, -2.2, 2.4, 2.8, 7], [2.4, -4.5, -4.2, 1.7, 9], [-2.5, 4.2, 5.2, 1.4, 11]]) {
    isleBody(ps, R, R * 1.5, seed, x, y, z, R > 2 ? 2 : 1);
  }
  blossomOn(ps, 0.6, 0, 0.8, 0.8, '#f6a6d2');
  hexCrystal(ps, 6.2, 2.8, 3.2, 0.3, 1.8, 0.2, 0.4, '#7af0ff'); hexCrystal(ps, -5.6, -2.2, 2.2, 0.28, 1.5, 0.3, 2, '#ffe27a');
  return { geo: merge(ps), boxes: [[0, -1.2, 0, 3, 1.2, 3]], r: 8, glow: true, float: true, fly: [10, 20] };
}
// A big floating island with a fairy-tale castle on it, and a waterfall pouring off its edge
function skycastle() {
  const ps = [], R = 15, stone = '#fff6fc', stone2 = '#f4e4f6';
  isleBody(ps, R, 18, 4, 0, 0, 0, 7);
  const roof = (x, z, r, h, y, col) => ps.push(part(Cone(r, h, 10), col, { p: [x, y + h / 2, z], grad: [0.85, 1.1] }), part(Box(0.06, 1.6, 0.06), '#5a4a6a', { p: [x, y + h + 0.8, z] }),
    part(Box(0.9, 0.5, 0.05), '#ff7ad9', { p: [x + 0.45, y + h + 1.3, z] }));
  const win = (x, y, z, ry) => ps.push(part(Box(0.5, 0.9, 0.12), '#ffe9a8', { p: [x, y, z], r: [0, ry, 0], glow: 0.9 }));
  // the keep
  ps.push(part(Cyl(3, 3.3, 10, 12), stone, { p: [0, 5, 1], grad: [0.86, 1.04], glow: 0.12 }));
  roof(0, 1, 3.8, 6.5, 10, '#7a63d6');
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.5; win(Math.sin(a) * 3.1, 7.2, 1 + Math.cos(a) * 3.1, a); }
  // four towers joined by walls with battlements
  const T4 = [[-6, -4], [6, -4], [6, 6], [-6, 6]];
  T4.forEach(([x, z], i) => {
    ps.push(part(Cyl(1.5, 1.7, 7.5, 10), i % 2 ? stone : stone2, { p: [x, 3.75, z], grad: [0.86, 1.04], glow: 0.12 }));
    roof(x, z, 2.0, 4.2, 7.5, i % 2 ? '#e66ad0' : '#6fa8f2');
    win(x, 5.5, z - 1.55, 0);
  });
  for (let i = 0; i < 4; i++) {
    const [x1, z1] = T4[i], [x2, z2] = T4[(i + 1) % 4], len = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1);
    ps.push(part(Box(0.9, 3.6, len - 2.6), stone2, { p: [(x1 + x2) / 2, 1.8, (z1 + z2) / 2], r: [0, a, 0], grad: [0.88, 1.02], glow: 0.1 }));
    for (let k = 1; k < 5; k++) { const t = k / 5; ps.push(part(Box(0.95, 0.6, 0.6), stone2, { p: [x1 + (x2 - x1) * t, 3.9, z1 + (z2 - z1) * t], r: [0, a, 0], glow: 0.1 })); }
  }
  ps.push(part(Box(2.2, 2.6, 0.3), '#5a3f66', { p: [0, 1.3, -4.5] }), part(Cyl(1.1, 1.1, 0.3, 10, 1, false, -Math.PI / 2, Math.PI), '#5a3f66', { p: [0, 2.6, -4.5], r: [-Math.PI / 2, 0, 0] }));
  blossomOn(ps, -10, 0, 3, 1.1, '#f6a6d2'); blossomOn(ps, 9.5, 0, -7, 0.9, '#c7a8f5'); blossomOn(ps, -9, 0, -8, 0.8, '#f6a6d2');
  spring(ps, 7.5, 0, -11.5, 1.8);
  return { geo: merge(ps), boxes: [[0, -1.2, 0, 11, 1.2, 11], [0, 5, 1, 3, 5, 3], [0, -8, 0, 7, 5, 7]], r: 16, glow: true, float: true, fly: [28, 16],
    falls: [[7.5, 0.05, -R * 0.97, 3, 22]], foams: [], mist: [7.5, -18, -R - 2], fallFade: true };
}
// A long floating island hovering right over the lane (a throw can hit it), with waterfalls off both ends
function archisle() {
  const ps = [];
  isleBody(ps, 10, 10, 6, -15, 0, 0, 4); isleBody(ps, 11, 12, 8, 0, 1.2, 1, 5); isleBody(ps, 9.5, 9, 10, 15, -0.4, -0.5, 4);
  blossomOn(ps, -16, 0, 2, 1.2, '#f6a6d2'); blossomOn(ps, 3, 1.2, 3, 1.4, '#c7a8f5'); blossomOn(ps, 16, -0.4, 1, 1.0, '#f6a6d2');
  hexCrystal(ps, -3, 1.2, -4, 0.4, 2.6, 0.2, 0.3, '#7af0ff'); hexCrystal(ps, 8, -0.4, -3, 0.35, 2, 0.3, 2.2, '#ff9be4');
  spring(ps, -20, 0, -8, 1.4); spring(ps, 20, -0.4, -7.6, 1.4);
  return { geo: merge(ps), boxes: [[-15, -1.4, 0, 7.5, 1.6, 7.5], [0, -0.4, 1, 8.5, 1.8, 8.5], [15, -1.6, -0.5, 7, 1.6, 7], [0, -6, 1, 5, 4, 5]],
    r: 24, glow: true, hover: 27, noAO: true,
    falls: [[-20, 0.05, -9.7, 2.2, 16], [20, -0.35, -9.2, 2.2, 16]], foams: [], mist: [-20, -13, -11], fallFade: true };
}
// A giant clump of glowing crystals growing out of the rock, sparkling
function crystals() {
  const ps = [part(Ico(5, 1), '#7a6a92', { s: [1.3, 0.38, 1.1], p: [0, 0.2, 0], grad: [0.8, 1] })], sp = [];
  const cols = ['#b98bff', '#7af0ff', '#ff9be4', '#9fb8ff', '#ffe27a'];
  hexCrystal(ps, 0, 0, 0, 1.5, 13, 0.05, 0.4, cols[0]); sp.push([0, 16, 0]);
  for (let i = 0; i < 10; i++) {
    const a = i * 2.39 + 0.3, d = 1.6 + hash1(i * 1.7) * 2.6, h = 4 + hash1(i * 2.3 + 1) * 7, lean = 0.25 + d * 0.08;
    hexCrystal(ps, Math.cos(a) * d, 0, Math.sin(a) * d, 0.5 + h * 0.06, h, lean, a, cols[(i + 1) % 5]);
    if (i % 3 === 0) sp.push([Math.cos(a) * (d + h * Math.sin(lean)), h * Math.cos(lean), Math.sin(a) * (d + h * Math.sin(lean))]);
  }
  return { geo: merge(ps), boxes: [[0, 6.5, 0, 1.6, 6.5, 1.6], [0, 2, 0, 3.5, 2, 3.5]], r: 7, glow: true, sparkle: sp };
}
// An old stone ring with glowing runes and a swirling magic portal inside (the swirl is added by the world)
function portal() {
  const ps = [], R = 4.4, N = 14;
  ps.push(part(Box(10.5, 0.7, 3.4), '#8e85a8', { p: [0, 0.35, 0], grad: [0.8, 1] }), part(Box(8, 0.45, 2.6), '#a39abd', { p: [0, 0.9, 0] }));
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, x = Math.sin(a) * R, y = 5.6 + Math.cos(a) * R;
    ps.push(part(Box(1.95, 1.25, 1.3), i % 2 ? '#8e85a8' : '#9d94b6', { p: [x, y, 0], r: [0, 0, -a], grad: [0.85, 1.05] }));
    ps.push(part(Box(0.5, 0.18, 0.08), '#7af0ff', { p: [x * 1.0, y, -0.68], r: [0, 0, -a + Math.PI / 2], glow: 1.0 }));
  }
  for (const x of [-4.6, 4.6]) ps.push(part(Box(1.6, 2.2, 1.6), '#8e85a8', { p: [x, 1.8, 0] }), part(Ico(0.45, 0), '#ff9be4', { p: [x, 3.2, 0], glow: 0.9 }));
  return { geo: merge(ps), boxes: [[-4.5, 5.6, 0, 0.8, 5, 0.7], [4.5, 5.6, 0, 0.8, 5, 0.7], [0, 10, 0, 3, 0.7, 0.7], [0, 0.6, 0, 5, 0.6, 1.6]],
    r: 6.5, glow: true, portal: [0, 5.6, 0, 3.75], sparkle: [[0, 5.6, -0.4]] };
}
// Far-off floating islands for the sky (one geometry, many copies)
export function skyIsleGeo() {
  const ps = [];
  isleBody(ps, 10, 16, 2, 0, 0, 0, 0);
  blossomOn(ps, 2, 0, 1, 1.6, '#f6a6d2');
  return merge(ps);
}
const LM_MAKERS = { windmill, farm, house, cabin, tower, bigrock, mesa, arch, adobe, chalet, icespire, bigshroom, island, spire, toadstool, log, cascade,
  temple, obelisk, pyramid, stonehead, ruinwall, hoodoos, gate, snowcabin, lodge, isles, skycastle, archisle, crystals, portal };
const lmCache = {};
export const landmark = type => lmCache[type] || (lmCache[type] = LM_MAKERS[type]());
// Swaps in a ready-made landmark (the Meshy models, see meshy.js)
export function setLandmark(type, L) { lmCache[type] = L; }

// ---------- River pieces ----------
// A wooden bridge deck that follows the arch y(z). planks: false leaves out the planks and side beams
// (when a Meshy deck is laid instead) and keeps the posts in the water.
export function bridgeGeo(halfW, span, deckFn, z0, water, planks = true) {
  const ps = [];
  if (planks) for (let z = -span; z < span; z += 0.5) {
    const y0 = deckFn(z0 + z), y1 = deckFn(z0 + z + 0.5), a = Math.atan2(y1 - y0, 0.5);
    ps.push(part(Box(halfW * 2 + 0.3, 0.12, 0.44), (Math.round(z * 2) % 3) ? '#b88250' : '#a8743f', { p: [0, (y0 + y1) / 2 - 0.06, z + 0.25], r: [-a, 0, 0] }));
  }
  if (planks) for (const s of [-1, 1]) for (let z = -span; z < span; z += 1.6) {
    const y = deckFn(z0 + z + 0.8);
    ps.push(part(Box(0.2, 0.26, 1.62), '#7a5131', { p: [s * (halfW - 0.1), y - 0.22, z + 0.8], r: [-Math.atan2(deckFn(z0 + z + 1.6) - deckFn(z0 + z), 1.6), 0, 0] }));
  }
  for (const zz of [-0.55, 0, 0.55]) for (const s of [-1, 1]) {
    const z = zz * span, top = deckFn(z0 + z) - 0.1;
    ps.push(part(Cyl(0.16, 0.16, top - water + 1.6, 6), '#6b4528', { p: [s * (halfW - 0.3), (top + water - 1.6) / 2, z] }));
  }
  return merge(ps);
}
// Forest bridges: a timber arch frame on each side of the deck, and lanterns on the end posts.
export function bridgeFrameGeo(halfW, span, deckFn, z0, rise = 2.4) {
  const ps = [], n = 10, x0 = halfW + 0.12;
  const arc = u => deckFn(z0 + u * span) + 0.55 + rise * (1 - u * u);
  for (const s of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const u0 = -1 + (2 * i) / n, u1 = u0 + 2 / n, y0 = arc(u0), y1 = arc(u1), dz = (u1 - u0) * span;
      ps.push(part(Box(0.24, 0.3, Math.hypot(dz, y1 - y0) + 0.05), '#7a5131', { p: [s * x0, (y0 + y1) / 2, ((u0 + u1) / 2) * span], r: [-Math.atan2(y1 - y0, dz), 0, 0] }));
    }
    for (let i = 1; i < 8; i++) {
      const u = -1 + i / 4, z = u * span, yb = deckFn(z0 + z) - 0.1, yt = arc(u);
      ps.push(part(Box(0.16, yt - yb, 0.16), '#8a6038', { p: [s * x0, (yt + yb) / 2, z] }));
      if (i < 7) { // diagonal braces
        const u2 = u + 0.25, z2 = u2 * span, yt2 = arc(u2), yb2 = deckFn(z0 + z2) - 0.1;
        const ya = (yb + yt) / 2, yc = (yb2 + yt2) / 2;
        ps.push(part(Box(0.1, 0.1, Math.hypot(z2 - z, yc - ya) * 1.15), '#9a6a3c', { p: [s * x0, (ya + yc) / 2, (z + z2) / 2], r: [-Math.atan2(yc - ya, z2 - z) + (i % 2 ? 0.5 : -0.5), 0, 0] }));
      }
    }
    for (const e of [-1, 1]) {
      const z = e * (span + 0.15), y = deckFn(z0 + e * span * 0.98);
      ps.push(part(Box(0.34, 2.1, 0.34), '#6b4528', { p: [s * (x0 + 0.05), y + 0.95, z] }));
      ps.push(part(Box(0.42, 0.42, 0.42), '#ffd77a', { p: [s * (x0 + 0.05), y + 2.2, z], glow: 0.9 }));
      ps.push(part(Cone(0.38, 0.35, 4), '#4a3020', { p: [s * (x0 + 0.05), y + 2.58, z], r: [0, Math.PI / 4, 0] }));
    }
  }
  return merge(ps);
}
