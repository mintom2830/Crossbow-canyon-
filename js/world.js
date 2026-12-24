// Everything solid: build pieces, props, collision, ray casts, and the towns that use them.
import * as THREE from './vendor/three.module.min.js';
import { Geo, box, rbox, cyl, ico, cone, sph, detail } from './geo.js';
import { clamp, makeRng, noise2, smooth, TAU, rand } from './util.js';
import { heightAt, normalAt, POIS, ROADS, BRIDGES, HALF, SIZE, riverDist, roadAt, grassAt, clearGrass, uTime } from './terrain.js';

export const TILE = 4, LAYER = 3, Q = 0.5;     // build tile width, storey height, height step
const REGION = 90;

// ---------- instanced drawing, split by region so off-screen parts are skipped ----------
export const worldMat = new THREE.MeshLambertMaterial({ vertexColors: true });
export const leafMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
leafMat.onBeforeCompile = (s) => {
  s.uniforms.uTime = uTime;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float ph = instanceMatrix[3][0] * 0.31 + instanceMatrix[3][2] * 0.17, sw = max( 0.0, transformed.y - 0.6 ) * 0.014;
        transformed.x += sin( uTime * 1.6 + ph ) * sw + sin( uTime * 3.7 + ph + position.z * 2.0 ) * sw * 0.4;
        transformed.z += cos( uTime * 1.3 + ph ) * sw;
      #endif`);
};
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
let scene = null;
const batches = new Map(), farGeo = new Map(); // geometry -> cheaper version, or null to hide it far away
const twice = (make) => { const a = make(); detail.low = true; farGeo.set(a, make()); detail.low = false; return a; };
// Swaps whole map squares between near and far models as the camera moves.
export function stepDetail(cam, range) { for (const b of batches.values()) { const c = b.sphere.center, d = Math.hypot(c.x - cam.x, c.z - cam.z), f = d > range ? farGeo.get(b.geo) : undefined; b.mesh.visible = !(f === null && d > range * 1.9); b.mesh.geometry = f || b.geo; } }
class Batch {
  constructor(geo, mat, rx, rz, cast, cap = 16) {
    this.geo = geo; this.mat = mat; this.cast = cast; this.n = 0; this.items = [];
    this.sphere = new THREE.Sphere(new THREE.Vector3((rx + 0.5) * REGION, 14, (rz + 0.5) * REGION), REGION * 0.78 + 8);
    this.make(cap);
  }
  make(cap) {
    const m = new THREE.InstancedMesh(this.geo, this.mat, cap), old = this.mesh;
    m.setColorAt(0, new THREE.Color(1, 1, 1));
    if (old) {
      m.instanceMatrix.array.set(old.instanceMatrix.array); m.instanceColor.array.set(old.instanceColor.array);
      scene.remove(old); old.dispose();
    }
    m.count = this.n; m.boundingSphere = this.sphere; m.castShadow = this.cast; m.receiveShadow = true; m.matrixAutoUpdate = false;
    this.cap = cap; this.mesh = m; scene.add(m);
  }
  add(matrix, color) {
    if (this.n === this.cap) this.make(this.cap * 2);
    const h = { b: this, i: this.n++ };
    this.items.push(h); this.mesh.count = this.n;
    this.mesh.setMatrixAt(h.i, matrix); this.mesh.setColorAt(h.i, color || WHITE);
    this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true;
    return h;
  }
  remove(h) {
    const last = this.items.pop(); this.n--;
    if (last !== h) {
      const a = this.mesh.instanceMatrix.array, c = this.mesh.instanceColor.array;
      a.copyWithin(h.i * 16, last.i * 16, last.i * 16 + 16); c.copyWithin(h.i * 3, last.i * 3, last.i * 3 + 3);
      last.i = h.i; this.items[h.i] = last;
    }
    this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true;
  }
  set(h, m) { this.mesh.setMatrixAt(h.i, m); this.mesh.instanceMatrix.needsUpdate = true; }
  tint(h, c) { this.mesh.setColorAt(h.i, c); this.mesh.instanceColor.needsUpdate = true; }
}
const WHITE = new THREE.Color(1, 1, 1);
export function instance(geo, mat, x, z, matrix, color, cast = true) {
  const rx = Math.floor(x / REGION), rz = Math.floor(z / REGION), key = `${geo.uuid}|${rx}|${rz}`;
  let b = batches.get(key);
  if (!b) batches.set(key, (b = new Batch(geo, mat, rx, rz, cast)));
  return b.add(matrix, color);
}

// ---------- spatial hash of colliders ----------
const cells = new Map();
const ck = (i, k) => (i + 512) * 1024 + (k + 512);
function eachCell(c, fn) {
  for (let i = Math.floor(c.x0 / TILE); i <= Math.floor(c.x1 / TILE); i++)
    for (let k = Math.floor(c.z0 / TILE); k <= Math.floor(c.z1 / TILE); k++) fn(ck(i, k));
}
export function addCol(c) { eachCell(c, (k) => { const a = cells.get(k); if (a) a.push(c); else cells.set(k, [c]); }); return c; }
export function delCol(c) { eachCell(c, (k) => { const a = cells.get(k); if (a) { const i = a.indexOf(c); if (i >= 0) a.splice(i, 1); } }); }
// t: 'b' box, 'c' upright cylinder, 'r' sloped surface
export const boxCol = (x0, y0, z0, x1, y1, z1, ref) => ({ t: 'b', x0, y0, z0, x1, y1, z1, ref });
export const cylCol = (x, z, r, y0, y1, ref) => ({ t: 'c', x, z, r, x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0, y1, ref });

// ---------- build pieces ----------
export const STYLES = {
  wood: { hp: 150, start: 80, mat: 'wood' }, stone: { hp: 260, start: 70, mat: 'stone' }, metal: { hp: 380, start: 60, mat: 'metal' },
  plaster: { hp: 200, mat: 'wood' }, plank: { hp: 170, mat: 'wood' }, castle: { hp: 420, mat: 'stone' }, sheet: { hp: 360, mat: 'metal' },
};
const C = { oak: '#a8703f', oakD: '#7c4c28', oakL: '#c48d55', beam: '#5c3620', stone: '#a39a92', stoneD: '#7f7670', stoneL: '#bdb3a8', steel: '#8fa3ad', steelD: '#5d707b', steelL: '#b9c9cf', glass: '#8fd6dc' };
const pieceGeo = {};
const vary = (hex, a, seed) => { const c = new THREE.Color(hex), k = 1 + (((Math.sin(seed * 127.1) * 43758.5) % 1 + 1) % 1 - 0.5) * a; return c.multiplyScalar(k); };

// Fill a panel (x,y in wall space) with the material's pattern.
function panel(g, style, x0, y0, x1, y1, th = 0.16) {
  const w = x1 - x0, h = y1 - y0;
  if (w < 0.02 || h < 0.02) return;
  if (style === 'wood' || style === 'plank') {
    const n = Math.max(1, Math.round(h / 0.5));
    for (let i = 0; i < n; i++) {
      const y = y0 + ((i + 0.5) * h) / n;
      g.add(box(w, h / n - 0.035, th * (0.75 + 0.35 * ((i * 7) % 3) / 2)), vary(style === 'wood' ? C.oak : '#e2ddd2', 0.24, i + x0 * 3 + y0), { p: [(x0 + x1) / 2, y, 0] });
    }
    g.add(box(w, h, th * 0.5), style === 'wood' ? C.oakD : '#9a938a', { p: [(x0 + x1) / 2, (y0 + y1) / 2, 0] });
  } else if (style === 'stone' || style === 'castle') {
    const n = Math.max(1, Math.round(h / 0.5)), m = Math.max(1, Math.round(w / 0.95));
    g.add(box(w, h, th * 0.86), style === 'castle' ? '#8d7a6c' : C.stoneD, { p: [(x0 + x1) / 2, (y0 + y1) / 2, 0] });
    for (let i = 0; i < n; i++) for (let j = 0; j <= m; j++) {
      const bw = w / m, a = Math.max(x0, x0 + (j - (i % 2) * 0.5) * bw), b = Math.min(x1, x0 + (j + 1 - (i % 2) * 0.5) * bw);
      if (b - a < 0.1) continue;
      g.add(box(b - a - 0.05, h / n - 0.05, th * (1.05 + 0.12 * ((i * 5 + j * 3) % 3))), vary(style === 'castle' ? '#c9ad92' : C.stone, 0.3, i * 9.3 + j * 3.7 + x0 + y0), { p: [(a + b) / 2, y0 + ((i + 0.5) * h) / n, 0] });
    }
  } else if (style === 'metal' || style === 'sheet') {
    const n = Math.max(1, Math.round(w / 0.4)), c = style === 'metal' ? C.steel : '#d8dcd6';
    g.add(box(w, h, th * 0.55), style === 'metal' ? C.steelD : '#98a09c', { p: [(x0 + x1) / 2, (y0 + y1) / 2, 0] });
    for (let i = 0; i < n; i++) g.add(box((w / n) * 0.62, h - 0.02, th), vary(c, 0.1, i + x0), { p: [x0 + ((i + 0.5) * w) / n, (y0 + y1) / 2, 0] });
  } else {
    g.add(box(w, h, th), '#ffffff', { p: [(x0 + x1) / 2, (y0 + y1) / 2, 0] });
  }
}
function frame(g, style, open) {
  const pc = { wood: C.beam, plank: '#6f6a64', plaster: C.beam, stone: C.stoneL, castle: '#a08a78', metal: C.steelL, sheet: '#6d7a7c' }[style], t = 0.24;
  if (style === 'castle' && !open) return;
  g.add(box(0.22, 3, t), pc, { p: [-1.9, 1.5, 0] }).add(box(0.22, 3, t), pc, { p: [1.9, 1.5, 0] });
  g.add(box(3.6, 0.2, t), pc, { p: [0, 2.9, 0] });
  if (open !== 'door') g.add(box(3.6, 0.2, t), pc, { p: [0, 0.1, 0] });
  if (!open && style === 'wood') g.add(box(4.3, 0.18, t * 0.9), C.oakL, { p: [0, 1.5, 0], r: [0, 0, 0.58] });
  if (!open && style === 'plaster') g.add(box(0.16, 2.7, t * 0.96), pc, { p: [0, 1.5, 0] });
}
function trim(g, x0, y0, x1, y1, style) {
  const c = { plaster: C.beam, wood: C.oakL, plank: '#6f6a64', castle: '#8d7a6c', stone: C.stoneL }[style] || C.steelD, t = 0.3;
  g.add(box(0.14, y1 - y0 + 0.14, t), c, { p: [x0, (y0 + y1) / 2, 0] }).add(box(0.14, y1 - y0 + 0.14, t), c, { p: [x1, (y0 + y1) / 2, 0] });
  g.add(box(x1 - x0 + 0.28, 0.14, t), c, { p: [(x0 + x1) / 2, y1, 0] });
  if (y0 > 0.1) g.add(box(x1 - x0 + 0.4, 0.14, t + 0.12), c, { p: [(x0 + x1) / 2, y0, 0] });
}
const WIN = [-0.85, 0.95, 0.85, 2.2], DOOR = [-0.85, 0, 0.85, 2.35];
function makePiece(kind, style) {
  const g = new Geo();
  if (kind === 'wall') { panel(g, style, -2, 0, 2, 3); frame(g, style); }
  if (kind === 'window' || kind === 'door') {
    const [a, b, c, d] = kind === 'window' ? WIN : DOOR;
    panel(g, style, -2, 0, a, 3); panel(g, style, c, 0, 2, 3); panel(g, style, a, d, c, 3); if (b > 0) panel(g, style, a, 0, c, b);
    frame(g, style, kind); trim(g, a, b, c, d, style);
    if (kind === 'window') { g.add(box(0.07, d - b, 0.08), C.beam, { p: [0, (b + d) / 2, 0] }).add(box(c - a, 0.07, 0.08), C.beam, { p: [0, (b + d) / 2, 0] }); }
  }
  if (kind === 'low') { // parapet with merlons
    panel(g, style, -2, 0, 2, 0.8, 0.3);
    for (const x of [-1.45, 0, 1.45]) panel(g, style, x - 0.42, 0.8, x + 0.42, 1.35, 0.3);
  }
  if (kind === 'fence') {
    for (const x of [-1.9, 0]) g.add(rbox(0.16, 1.2, 0.16, 0.03), C.beam, { p: [x, 0.6, 0] });
    for (const y of [0.45, 0.9]) g.add(box(4, 0.13, 0.07), vary(C.oak, 0.2, y), { p: [0, y, 0.06], r: [0, 0, 0.012] });
  }
  if (kind === 'floor') {
    const f = new Geo(); // drawn flat, then turned
    panel(f, style === 'plaster' || style === 'plank' ? 'wood' : style, -2, -2, 2, 2, 0.16);
    const c = { stone: C.stoneL, castle: '#a08a78', metal: C.steelL, sheet: '#6d7a7c' }[style] || C.beam;
    f.add(box(0.16, 4, 0.22), c, { p: [-1.92, 0, 0] }).add(box(0.16, 4, 0.22), c, { p: [1.92, 0, 0] });
    g.add(f.build(), '#fff', { r: [-Math.PI / 2, 0, 0], p: [0, -0.05, 0] }); copyColors(g, f);
  }
  if (kind === 'ramp') {
    const f = new Geo(), L = 5;
    panel(f, style === 'plaster' || style === 'plank' ? 'wood' : style, -2.5, -2, 2.5, 2, 0.14);
    const c = { stone: C.stoneL, castle: '#a08a78', metal: C.steelL, sheet: '#6d7a7c' }[style] || C.beam;
    for (const y of [-1.92, 1.92]) f.add(box(L, 0.16, 0.26), c, { p: [0, y, 0] });
    for (let i = 0; i < 9; i++) f.add(box(0.1, 3.7, 0.1), c, { p: [-2.2 + i * 0.55, 0, 0.09] });
    g.add(f.build(), '#fff', { r: [-Math.PI / 2, -Math.asin(3 / 5) * 0, 0] }); copyColors(g, f);
    const ang = Math.atan2(3, 4), cs = Math.cos(ang), sn = Math.sin(ang);
    for (let i = 0; i < g.pos.length; i += 3) {
      const x = g.pos[i], y = g.pos[i + 1] - 0.08; g.pos[i] = x * cs - y * sn; g.pos[i + 1] = x * sn + y * cs + 1.5;
      const nx = g.nor[i], ny = g.nor[i + 1]; g.nor[i] = nx * cs - ny * sn; g.nor[i + 1] = nx * sn + ny * cs;
    }
  }
  if (kind === 'roof') { // tiled slope, same surface as a ramp
    const cs = 0.8, sn = 0.6;
    for (let i = 0; i < 9; i++) {
      const s = -2.5 + (i + 0.5) * (5 / 9);
      g.add(box(0.62, 0.1, 4.12), vary('#ffffff', 0.16, i), { p: [s * cs, s * sn + 1.5 - 0.05, 0], r: [0, 0, Math.atan2(3, 4) - 0.1] });
    }
    g.add(box(5, 0.08, 3.9), C.beam, { p: [0, 1.36, 0], r: [0, 0, Math.atan2(3, 4)] });
  }
  if (kind === 'gable') { // triangle closing a roof end
    const s = new THREE.Shape(); s.moveTo(-2, 0); s.lineTo(2, 0); s.lineTo(2, 3); s.closePath();
    g.add(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }), style === 'castle' ? '#c9ad92' : '#ffffff', { p: [0, 0, -0.08] });
    g.add(box(4.9, 0.18, 0.26), C.beam, { p: [0, 1.42, 0], r: [0, 0, Math.atan2(3, 4)] });
  }
  if (kind === 'cone') {
    const cc = { wood: C.oak, stone: C.stone, metal: C.steel }[style] || C.oak;
    const cg = new THREE.ConeGeometry(2.83, 1.7, 4, 5).rotateY(Math.PI / 4).toNonIndexed(); cg.computeVertexNormals();
    let i = 0; g.add(cg, cc, { p: [0, 0.85, 0], fn: (x, y, z, c) => c.multiplyScalar(0.82 + 0.13 * (Math.floor(i++ / 6) % 3)) });
    for (let a = 0; a < 4; a++) g.add(box(0.16, 0.16, 3.25), C.beam, { p: [Math.sin(a * Math.PI / 2 + Math.PI / 4) * 1.4, 0.86, Math.cos(a * Math.PI / 2 + Math.PI / 4) * 1.4], r: [Math.atan2(1.7, 2.83), a * Math.PI / 2 + Math.PI / 4, 0, 'YXZ'] });
  }
  return g.build();
}
function copyColors(g, f) { g.col.length = 0; for (const c of f.col) g.col.push(c); }
export function pieceGeometry(kind, style) { const k = kind + style; return pieceGeo[k] || (pieceGeo[k] = twice(() => makePiece(kind, style))); }

export const pieces = new Set();
const slots = new Map(), edges = new Map();
const GROUP = { wall: 'w', window: 'w', door: 'w', low: 'w', fence: 'w', gable: 'w', floor: 'f', ramp: 'r', cone: 'r', roof: 'r' };
// Height quarter-steps q (0.5 m); a storey is six steps.
function edgeKeys(p) {
  const { i, k, q, dir } = p, E = [], X = (a, b, c) => E.push(`x${a},${b},${c}`), Z = (a, b, c) => E.push(`z${a},${b},${c}`), Y = (a, b, c) => E.push(`y${a},${b},${c}`);
  const g = GROUP[p.kind];
  if (g === 'w') {
    if (dir % 2 === 0) { X(i, q, k); X(i, q + 6, k); Y(i, q, k); Y(i + 1, q, k); }
    else { Z(i, q, k); Z(i, q + 6, k); Y(i, q, k); Y(i, q, k + 1); }
  } else {
    X(i, q, k); X(i, q, k + 1); Z(i, q, k); Z(i + 1, q, k);
    if (p.kind === 'ramp' || p.kind === 'roof') {
      if (dir === 0) Z(i + 1, q + 6, k); if (dir === 2) Z(i, q + 6, k); if (dir === 1) X(i, q + 6, k + 1); if (dir === 3) X(i, q + 6, k);
    }
  }
  return E;
}
const slotKey = (kind, i, k, dir) => GROUP[kind] + (GROUP[kind] === 'w' ? dir % 2 : '') + i + ',' + k;
function slotHit(kind, i, q, k, dir) {
  const a = slots.get(slotKey(kind, i, k, dir));
  return a && a.find((p) => Math.abs(p.q - q) < (GROUP[kind] === 'f' ? 2 : 6));
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), _c = new THREE.Color();
export function pieceMatrix(p, out = _m, s = 1) {
  const y = p.q * Q, wall = GROUP[p.kind] === 'w';
  if (wall && p.dir % 2 === 0) _v.set(p.i * 4 + 2, y, p.k * 4);
  else if (wall) _v.set(p.i * 4, y, p.k * 4 + 2);
  else _v.set(p.i * 4 + 2, y, p.k * 4 + 2);
  // Walls run along x or z; slopes climb toward +x, +z, -x, -z.
  const a = wall ? (p.dir % 2 ? -Math.PI / 2 : 0) + (p.dir > 1 ? Math.PI : 0) : -p.dir * (Math.PI / 2);
  return out.compose(_v, _q.setFromAxisAngle(UP, a), _s.set(s, s, s));
}
const slopeT = (dir, x, z, i, k) => (dir === 0 ? x / 4 - i : dir === 2 ? i + 1 - x / 4 : dir === 1 ? z / 4 - k : k + 1 - z / 4);
export function surf(c, x, z) {
  const p = c.ref;
  if (p.kind === 'cone') return c.y0 + 1.7 * (1 - Math.max(Math.abs(x - p.i * 4 - 2), Math.abs(z - p.k * 4 - 2)) / 2);
  return c.y0 + 3 * clamp(slopeT(p.dir, x, z, p.i, p.k), 0, 1);
}
function pieceCols(p) {
  const y = p.q * Q, t = 0.13, x = p.i * 4, z = p.k * 4, out = [];
  const seg = (a, b, y0, y1, th = t) => out.push(p.dir % 2 === 0
    ? boxCol(x + 2 + a, y + y0, z - th, x + 2 + b, y + y1, z + th, p) : boxCol(x - th, y + y0, z + 2 + a, x + th, y + y1, z + 2 + b, p));
  if (p.kind === 'wall') seg(-2, 2, 0, 3);
  else if (p.kind === 'low') seg(-2, 2, 0, 1.1, 0.18);
  else if (p.kind === 'fence') seg(-2, 2, 0, 1.1, 0.08);
  else if (p.kind === 'gable') { seg(-2, 2, 0, 1.4); }
  else if (p.kind === 'window') { seg(-2, WIN[0], 0, 3); seg(WIN[2], 2, 0, 3); seg(WIN[0], WIN[2], 0, WIN[1]); seg(WIN[0], WIN[2], WIN[3], 3); }
  else if (p.kind === 'door') { seg(-2, DOOR[0], 0, 3); seg(DOOR[2], 2, 0, 3); seg(DOOR[0], DOOR[2], DOOR[3], 3); }
  else if (p.kind === 'floor') out.push(boxCol(x, y - 0.13, z, x + 4, y + 0.05, z + 4, p));
  else out.push({ t: 'r', x0: x, z0: z, x1: x + 4, z1: z + 4, y0: y, y1: y + 3, ref: p });
  return out;
}
function touchesGround(p) {
  const y = p.q * Q, x = p.i * 4, z = p.k * 4, g = GROUP[p.kind];
  const pts = g === 'w' ? (p.dir % 2 === 0 ? [[x + 0.4, z], [x + 2, z], [x + 3.6, z]] : [[x, z + 0.4], [x, z + 2], [x, z + 3.6]]) : [[x + 0.3, z + 0.3], [x + 3.7, z + 0.3], [x + 0.3, z + 3.7], [x + 3.7, z + 3.7], [x + 2, z + 2]];
  return pts.some(([a, b]) => heightAt(a, b) > y - 0.65);
}
export function canPlace(kind, i, q, k, dir) {
  if (slotHit(kind, i, q, k, dir)) return false;
  const p = { kind, i, q, k, dir };
  if (Math.abs(i * 4) > HALF || Math.abs(k * 4) > HALF) return false;
  return touchesGround(p) || edgeKeys(p).some((e) => edges.get(e)?.size);
}
export function placePiece(kind, style, i, q, k, dir, { tint = null, owner = null, built = false } = {}) {
  if (slotHit(kind, i, q, k, dir)) return null;
  const S = STYLES[style], p = { piece: true, kind, style, i, q, k, dir, hp: S.hp, max: S.hp, tint: tint ? new THREE.Color(tint) : null, owner, mat: S.mat, x: i * 4 + 2, y: q * Q + 1.5, z: k * 4 + 2 };
  if (GROUP[kind] === 'w') { if (dir % 2 === 0) p.z = k * 4; else p.x = i * 4; }
  if (built) { p.hp = S.start; p.grow = 1; growing.add(p); }
  p.geo = pieceGeometry(kind, style);
  p.h = instance(p.geo, worldMat, p.x, p.z, pieceMatrix(p, _m, built ? 0.6 : 1), p.tint || WHITE);
  p.cols = pieceCols(p); p.cols.forEach(addCol);
  p.edges = edgeKeys(p);
  for (const e of p.edges) { let s = edges.get(e); if (!s) edges.set(e, (s = new Set())); s.add(p); }
  const sk = slotKey(kind, i, k, dir); p.slot = sk;
  const a = slots.get(sk); if (a) a.push(p); else slots.set(sk, [p]);
  p.ground = touchesGround(p);
  pieces.add(p);
  return p;
}
export const growing = new Set(), wobble = new Set();
export const hooks = { pieceGone() {}, propGone() {} };
function dropPiece(p) {
  if (!pieces.delete(p)) return;
  growing.delete(p); wobble.delete(p);
  p.h.b.remove(p.h); p.cols.forEach(delCol); p.dead = true;
  for (const e of p.edges) edges.get(e).delete(p);
  const a = slots.get(p.slot); a.splice(a.indexOf(p), 1);
  hooks.pieceGone(p);
}
export const removePieceQuiet = (p) => { p.swap = true; dropPiece(p); };
export const falling = [];
export function removePiece(p) {
  if (p.dead) return;
  const nb = new Set(); for (const e of p.edges) for (const o of edges.get(e)) if (o !== p) nb.add(o);
  dropPiece(p);
  // Anything that no longer reaches the ground comes down, piece by piece.
  const safe = new Set();
  for (const start of nb) {
    if (start.dead || safe.has(start)) continue;
    const seen = new Set([start]), list = [start]; let ok = false;
    for (let n = 0; n < list.length && !ok; n++) {
      if (list[n].ground || safe.has(list[n]) || n > 900) { ok = true; break; }
      for (const e of list[n].edges) for (const o of edges.get(e)) if (!seen.has(o)) { seen.add(o); list.push(o); }
    }
    if (ok) for (const o of list) safe.add(o);
    else list.forEach((o, n) => { if (!o.doomed) { o.doomed = true; falling.push({ p: o, t: 0.12 + n * 0.055 }); } });
  }
}
export function shade(p) {
  const k = 0.5 + 0.5 * clamp(p.hp / p.max, 0, 1);
  _c.copy(p.tint || WHITE).multiplyScalar(k);
  p.h.b.tint(p.h, _c);
}
export function hurtPiece(p, dmg) {
  if (p.dead) return false;
  p.hp -= dmg; p.wob = 1; wobble.add(p);
  if (p.hp <= 0) { removePiece(p); return true; }
  shade(p); return false;
}

// ---------- props ----------
const P = {};
function defProps() {
  const trunk = (g, h, r0, r1, c, bend = 0.15) => g.loft([0, 0.25, 0.5, 0.75, 1].map((t) => ({ y: t * h, x: Math.sin(t * 3) * bend, z: Math.cos(t * 2.2) * bend - bend, rx: (r0 + (r1 - r0) * t) * (t === 0 ? 1.5 : 1), rz: (r0 + (r1 - r0) * t) * (t === 0 ? 1.4 : 1), c })), 7);
  const lit = (lo, hi, y0, y1) => { const a = new THREE.Color(lo), b = new THREE.Color(hi); return (x, y, z, c, n) => c.copy(a).lerp(b, clamp((y - y0) / (y1 - y0) * 0.75 + n.y * 0.3 - (Math.abs(Math.sin(x * 7 + z * 9)) * 0.12), 0, 1)); };
  const def = (name, geo, o) => { const b = geo.build(); if (detail.low) { farGeo.set(P[name].geo, P[name].r || P[name].box ? b : null); return; } P[name] = { name, geo: b, hp: 100, mat: 'wood', give: 8, r: 0.4, h: 3, cast: true, leaf: false, ...o }; };
  let g = new Geo(); trunk(g, 2.4, 0.3, 0.16, '#6b4329');
  [[2.0, 1.7, 1.9], [3.1, 1.4, 1.8], [4.2, 1.05, 1.7], [5.2, 0.66, 1.5]].forEach(([y, r, h], n) => g.add(new THREE.ConeGeometry(r, h, 9, 2), '#fff', { p: [0.05 * n, y + h * 0.35, 0], r: [0.05, n * 1.3, 0.04], jag: 0.22, fn: lit('#1c4a30', '#5f9a4a', 1.4, 6.6) }));
  def('pine', g, { leaf: true, r: 0.42, h: 6.5, hp: 150, give: 12 });
  g = new Geo(); trunk(g, 3.4, 0.2, 0.1, '#e8dcc8', 0.12);
  [[0, 4.3, 0, 1.25], [0.75, 3.6, 0.3, 0.85], [-0.7, 3.75, -0.25, 0.9], [0.1, 3.4, -0.75, 0.75], [-0.1, 5.1, 0.15, 0.85]].forEach(([x, y, z, r]) => g.add(ico(r, 1), '#fff', { p: [x, y, z], s: [1, 0.9, 1], jag: 0.3, fn: lit('#b8641c', '#ffd24f', 2.6, 5.6) }));
  def('aspen', g, { leaf: true, r: 0.32, h: 5, hp: 120, give: 10 });
  g = new Geo(); trunk(g, 2.2, 0.36, 0.2, '#7a4b2e', 0.3);
  [[0.2, 3.0, 0, 1.4], [1.15, 2.65, 0.4, 1.0], [-1.05, 2.8, -0.3, 1.1], [0.2, 2.7, -1.05, 0.95], [-0.2, 2.75, 1.05, 0.95]].forEach(([x, y, z, r]) => g.add(ico(r, 1), '#fff', { p: [x, y, z], s: [1, 0.68, 1], jag: 0.3, fn: lit('#2e5526', '#a4b84a', 1.9, 3.8) }));
  def('juniper', g, { leaf: true, r: 0.5, h: 4, hp: 170, give: 14 });
  g = new Geo();
  const limb = (pts, r) => { for (let i = 0; i < pts.length - 1; i++) { const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]), d = b.clone().sub(a), q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize())); const L = d.length(); g.add(new THREE.CapsuleGeometry(r, L, detail.low ? 1 : 4, detail.low ? 5 : 11), '#fff', { p: a.add(b).multiplyScalar(0.5).toArray(), r: [q.x, q.y, q.z], fn: (x, y, z, c, n) => c.set('#2f6b3f').lerp(_c2.set('#8dbb5c'), clamp(0.35 + 0.4 * Math.sin(Math.atan2(n.z, n.x) * 11) + n.y * 0.4, 0, 1)) }); } };
  limb([[0, 0, 0], [0, 3.6, 0]], 0.3); limb([[0, 1.5, 0], [0.85, 1.7, 0], [0.9, 2.9, 0]], 0.19); limb([[0, 2.0, 0], [-0.72, 2.15, 0.1], [-0.75, 3.1, 0.1]], 0.17);
  for (const [x, y, z] of [[0, 3.95, 0], [0.9, 3.12, 0], [-0.75, 3.3, 0.1]]) g.add(ico(0.13, 0), '#f06a8a', { p: [x, y, z] });
  def('saguaro', g, { r: 0.42, h: 3.9, hp: 90, give: 7 });
  const rockFn = (x, y, z, c, n) => c.set('#8f3f24').lerp(_c2.set('#e0905a'), clamp(0.3 + n.y * 0.45 + 0.28 * Math.sin(y * 5 + x), 0, 1));
  const rock = (name, parts, o) => { const G = new Geo(); for (const [x, y, z, r, sx, sy, sz] of parts) { const q = ico(r, 1); jagged(q, 0.34, x * 3 + r); G.add(q, '#fff', { p: [x, y, z], s: [sx, sy, sz], fn: rockFn }); } def(name, G, { mat: 'stone', give: 12, hp: 200, ...o }); };
  rock('boulder', [[0, 0.55, 0, 1.15, 1.15, 0.85, 1]], { r: 1.1, h: 1.25 });
  rock('stack', [[0, 0.8, 0, 1.3, 1.2, 0.9, 1.1], [0.15, 2.0, 0.1, 1.0, 1.1, 0.7, 1], [-0.05, 2.95, 0, 0.75, 1.2, 0.65, 1]], { r: 1.2, h: 3.2, hp: 300, give: 16 });
  rock('spire', [[0, 1.2, 0, 1.6, 1.1, 1.2, 1], [0.1, 3.4, 0, 1.3, 1, 1.4, 0.9], [0, 5.6, 0.1, 0.95, 1, 1.4, 1], [0.1, 7.3, 0, 1.05, 1.3, 0.6, 1.2]], { r: 1.45, h: 7.4, hp: 420, give: 20 });
  rock('pebbles', [[0, 0.1, 0, 0.35, 1, 0.7, 1], [0.6, 0.06, 0.2, 0.22, 1, 0.8, 1], [-0.4, 0.05, 0.5, 0.2, 1.2, 0.7, 1]], { r: 0, h: 0, hp: 0 });
  g = new Geo(); for (let i = 0; i < 6; i++) g.add(ico(0.42 + (i % 3) * 0.1, 1), '#fff', { p: [Math.cos(i) * 0.45, 0.32 + (i % 2) * 0.2, Math.sin(i * 1.7) * 0.42], s: [1, 0.8, 1], jag: 0.35, fn: lit('#465c26', '#b9b55a', 0, 1) });
  def('bush', g, { leaf: true, r: 0, h: 0, hp: 0 });
  g = new Geo(); for (let i = 0; i < 9; i++) { const a = i * 2.4; g.add(new THREE.ConeGeometry(0.075, 1, 4), '#fff', { p: [Math.cos(a) * 0.24, 0.36, Math.sin(a) * 0.24], r: [Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75], fn: lit('#3f7a63', '#a9d49a', 0, 0.8) }); }
  def('agave', g, { r: 0, h: 0, hp: 0 });
  g = new Geo(); trunk(g, 2.6, 0.22, 0.09, '#a08a76', 0.3); g.add(cyl(0.03, 0.09, 1.5, 5), '#a08a76', { p: [0.5, 2.0, 0.1], r: [0.2, 0, -0.9] }).add(cyl(0.03, 0.08, 1.3, 5), '#8d7866', { p: [-0.45, 2.3, -0.1], r: [-0.3, 0, 0.8] });
  def('snag', g, { r: 0.3, h: 2.6, hp: 80, give: 7 });
  // Made things
  g = new Geo(); g.add(rbox(1.15, 1.15, 1.15, 0.05), '#a9743f', { p: [0, 0.58, 0] }); for (const y of [0.1, 1.06]) for (const r of [0, Math.PI / 2]) g.add(box(1.22, 0.16, 1.22), '#7a4a26', { p: [0, y, 0], r: [0, r, 0] }); for (const a of [0, 1, 2, 3]) g.add(box(0.14, 1.45, 0.05), '#c48d55', { p: [Math.sin(a * Math.PI / 2) * 0.59, 0.58, Math.cos(a * Math.PI / 2) * 0.59], r: [0, a * Math.PI / 2, 0.76, 'YXZ'] });
  def('crate', g, { box: [0.6, 0.6], h: 1.16, hp: 70, give: 9 });
  g = new Geo(); g.loft([[0, 0.36], [0.12, 0.4], [0.5, 0.44], [0.9, 0.4], [1.02, 0.36]].map(([y, r]) => ({ y, rx: r, rz: r, c: '#b0673a' })), 12); for (const y of [0.18, 0.84]) g.add(cyl(0.42, 0.42, 0.08, 12), '#5d5a58', { p: [0, y, 0] });
  def('barrel', g, { r: 0.44, h: 1.05, hp: 60, give: 7 });
  g = new Geo(); g.add(cyl(0.4, 0.4, 1.1, 12), '#c2452d', { p: [0, 0.55, 0] }); for (const y of [0.02, 0.38, 0.74, 1.08]) g.add(cyl(0.43, 0.43, 0.05, 12), '#e8d9c0', { p: [0, y, 0] });
  def('drum', g, { r: 0.43, h: 1.1, hp: 90, give: 9, mat: 'metal' });
  g = new Geo(); g.add(new THREE.CylinderGeometry(0.75, 0.75, 1.3, 14), '#dba93f', { p: [0, 0.72, 0], r: [0, 0, Math.PI / 2], fn: (x, y, z, c) => c.multiplyScalar(0.84 + 0.26 * Math.abs(Math.sin(Math.atan2(y - 0.72, z) * 6))) }); for (const x of [-0.35, 0.35]) g.add(new THREE.CylinderGeometry(0.77, 0.77, 0.06, 14), '#8a5a2a', { p: [x, 0.72, 0], r: [0, 0, Math.PI / 2] });
  def('hay', g, { box: [0.68, 0.76], h: 1.45, hp: 60, give: 6 });
  g = new Geo(); // wagon
  g.add(rbox(3.2, 0.7, 1.5, 0.05), '#9a5c34', { p: [0, 1.05, 0] }).add(rbox(3.0, 0.2, 1.3, 0.03), '#5c3620', { p: [0, 1.36, 0] });
  for (const x of [-1.05, 1.05]) for (const z of [-0.85, 0.85]) { g.add(new THREE.TorusGeometry(0.52, 0.07, 6, 16), '#4a2c1a', { p: [x, 0.58, z] }); for (let a = 0; a < 3; a++) g.add(box(1, 0.06, 0.06), '#c48d55', { p: [x, 0.58, z], r: [0, 0, a * 1.047] }); }
  for (const x of [-1.2, 0, 1.2]) g.add(new THREE.TorusGeometry(0.78, 0.05, 5, 12, Math.PI), '#e8d9c0', { p: [x, 1.4, 0], r: [0, Math.PI / 2, 0] });
  g.add(new THREE.CylinderGeometry(0.8, 0.8, 2.6, 14, 1, true, Math.PI / 2 * 0, Math.PI), '#f2e6cf', { p: [0, 1.4, 0], r: [0, 0, Math.PI / 2] });
  def('wagon', g, { box: [1.65, 0.9], h: 2.1, hp: 160, give: 14 });
  g = new Geo(); // truck
  g.add(rbox(4.0, 0.55, 1.75, 0.14), '#2f8f8a', { p: [0, 0.75, 0] }).add(rbox(1.35, 0.85, 1.6, 0.2), '#2f8f8a', { p: [0.35, 1.38, 0] }).add(rbox(1.38, 0.5, 1.42, 0.12), '#23343c', { p: [0.36, 1.48, 0] }).add(rbox(0.9, 0.5, 1.64, 0.02), '#23343c', { p: [0.36, 1.48, 0], s: [0.9, 1, 1.0] }).add(rbox(1.1, 0.3, 1.6, 0.12), '#3aa8a2', { p: [1.42, 1.02, 0] });
  g.add(box(1.7, 0.36, 0.08), '#287a76', { p: [-1.15, 1.16, 0.82] }).add(box(1.7, 0.36, 0.08), '#287a76', { p: [-1.15, 1.16, -0.82] }).add(box(0.08, 0.36, 1.7), '#287a76', { p: [-1.98, 1.16, 0] }).add(rbox(0.12, 0.2, 1.8, 0.04), '#e8d9c0', { p: [2.02, 0.62, 0] });
  for (const z of [-0.55, 0.55]) g.add(cyl(0.13, 0.13, 0.08, 10), '#fff2c0', { p: [2.0, 0.92, z], r: [0, 0, Math.PI / 2] });
  for (const x of [-1.25, 1.25]) for (const z of [-0.82, 0.82]) g.add(cyl(0.4, 0.4, 0.26, 14), '#2a2422', { p: [x, 0.4, z], r: [Math.PI / 2, 0, 0] }).add(cyl(0.2, 0.2, 0.28, 10), '#d8cdb8', { p: [x, 0.4, z], r: [Math.PI / 2, 0, 0] });
  def('truck', g, { box: [2.05, 0.95], h: 1.7, hp: 260, give: 18, mat: 'metal' });
  g = new Geo(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; g.add(cyl(0.08, 0.1, 5.3, 6), '#6b4329', { p: [Math.cos(a) * 1.1, 2.6, Math.sin(a) * 1.1], r: [Math.sin(a) * 0.08, 0, -Math.cos(a) * -0.08] }); }
  g.add(cyl(1.5, 1.5, 2.2, 16), '#a8653a', { p: [0, 6.2, 0], fn: (x, y, z, c) => c.multiplyScalar(0.8 + 0.3 * (Math.floor(Math.atan2(z, x) * 4) & 1)) }).add(cone(1.8, 1.1, 16), '#3f7f86', { p: [0, 7.85, 0] }); for (const y of [5.4, 7.0]) g.add(cyl(1.54, 1.54, 0.1, 16), '#4a4644', { p: [0, y, 0] }); for (const r of [0.75, -0.75]) for (const a of [0, Math.PI / 2]) g.add(box(0.07, 3, 0.07), '#6b4329', { p: [a ? 1.08 : 0, 2.4, a ? 0 : 1.08], r: a ? [r, 0, 0] : [0, 0, r] });
  def('tower', g, { r: 1.2, h: 8, hp: 340, give: 22 });
  g = new Geo(); g.add(cyl(0.1, 0.12, 3.4, 7), '#5d5a58', { p: [0, 1.7, 0] }).add(rbox(0.9, 0.1, 0.16, 0.03), '#5d5a58', { p: [0.4, 3.35, 0] }).add(rbox(0.3, 0.4, 0.3, 0.05), '#ffdf94', { p: [0.8, 3.08, 0] }).add(cone(0.28, 0.2, 6), '#3b3836', { p: [0.8, 3.36, 0] });
  def('lamp', g, { r: 0.14, h: 3.4, hp: 90, give: 8, mat: 'metal' });
  g = new Geo(); g.add(box(1.8, 0.1, 0.9), '#a8703f', { p: [0, 0.85, 0] }); for (const x of [-0.8, 0.8]) for (const z of [-0.36, 0.36]) g.add(box(0.1, 0.85, 0.1), '#7c4c28', { p: [x, 0.42, z] }); g.add(cyl(0.12, 0.09, 0.24, 8), '#3f9a92', { p: [0.4, 1.02, 0.1] }).add(cyl(0.16, 0.2, 0.05, 9), '#e8d9c0', { p: [-0.35, 0.92, -0.1] });
  def('table', g, { box: [0.9, 0.45], h: 0.92, hp: 40, give: 5 });
  g = new Geo(); g.add(rbox(1.5, 0.45, 2.3, 0.06), '#7c4c28', { p: [0, 0.3, 0] }).add(rbox(1.44, 0.26, 2.2, 0.1), '#c9533a', { p: [0, 0.6, 0.02] }).add(rbox(1.2, 0.18, 0.5, 0.08), '#f7efe0', { p: [0, 0.78, -0.8] }).add(rbox(1.5, 1.0, 0.14, 0.05), '#7c4c28', { p: [0, 0.6, -1.15] });
  def('bed', g, { box: [0.75, 1.15], h: 0.75, hp: 50, give: 6 });
  g = new Geo(); g.add(box(1.5, 2, 0.45), '#7c4c28', { p: [0, 1, 0] }); for (const y of [0.35, 0.95, 1.55]) { g.add(box(1.36, 0.5, 0.42), '#4a2c1a', { p: [0, y, 0.04] }); for (let i = 0; i < 7; i++) g.add(box(0.13, 0.34 + (i % 3) * 0.04, 0.26), ['#c9533a', '#2f8f8a', '#e0a73a', '#e8d9c0', '#6c4a7c'][(i * 3 + (y * 10 | 0)) % 5], { p: [-0.55 + i * 0.18, y - 0.06, 0.13] }); }
  def('shelf', g, { box: [0.75, 0.24], h: 2, hp: 50, give: 6 });
  g = new Geo(); // market stall
  for (const x of [-1.6, 1.6]) for (const z of [-1, 1]) g.add(box(0.12, 2.5, 0.12), '#7c4c28', { p: [x, 1.25, z] }); g.add(box(3.2, 0.9, 0.8), '#a8703f', { p: [0, 0.45, 0.7] });
  for (let i = 0; i < 8; i++) g.add(box(0.46, 0.07, 2.6), i % 2 ? '#fff3dc' : '#ffffff', { p: [-1.62 + i * 0.46, 2.6, 0], r: [0.16, 0, 0], fn: i % 2 ? null : (x, y, z, c) => c.set('#d2503a') });
  for (let i = 0; i < 9; i++) g.add(ico(0.13, 1), ['#e0702c', '#d23b3b', '#8bb04a', '#f0c23c'][i % 4], { p: [-1.2 + (i % 5) * 0.55, 0.98, 0.5 + (i > 4 ? 0.3 : 0)] });
  def('stall', g, { box: [1.7, 1.1], h: 2.6, hp: 110, give: 10, soft: true });
  g = new Geo(); g.add(new THREE.ConeGeometry(2.1, 2.6, 4, 1, true).rotateY(Math.PI / 4), '#e0c08a', { p: [0, 1.3, 0], s: [1.1, 1, 0.85], fn: (x, y, z, c) => c.multiplyScalar(0.75 + 0.14 * y) }); g.add(cyl(0.05, 0.05, 3, 5), '#6b4329', { p: [0, 1.5, 0] });
  def('tent', g, { r: 1.35, h: 2.2, hp: 60, give: 6 });
  g = new Geo(); for (let i = 0; i < 8; i++) g.add(ico(0.2, 0), '#8d857d', { p: [Math.cos(i * 0.785) * 0.62, 0.1, Math.sin(i * 0.785) * 0.62] }); for (let i = 0; i < 4; i++) g.add(cyl(0.07, 0.07, 0.9, 6), '#5c3620', { p: [0, 0.2, 0], r: [1.25, i * 0.8, 0] }); g.add(ico(0.26, 0), '#ff9a3c', { p: [0, 0.32, 0], s: [1, 1.5, 1] }).add(ico(0.15, 0), '#fff0a0', { p: [0.03, 0.42, 0.06], s: [1, 1.6, 1] });
  def('fire', g, { r: 0, h: 0, hp: 0 });
  g = new Geo(); // water wheel
  for (const z of [-0.6, 0.6]) { g.add(new THREE.TorusGeometry(3, 0.14, 6, 24), '#7c4c28', { p: [0, 0, z] }); for (let a = 0; a < 4; a++) g.add(box(6, 0.18, 0.12), '#a8703f', { p: [0, 0, z], r: [0, 0, a * Math.PI / 4] }); }
  for (let a = 0; a < 12; a++) g.add(box(0.7, 0.08, 1.3), '#c48d55', { p: [Math.cos(a * TAU / 12) * 3, Math.sin(a * TAU / 12) * 3, 0], r: [0, 0, a * TAU / 12] }); g.add(cyl(0.2, 0.2, 2.6, 8), '#5d5a58', { r: [Math.PI / 2, 0, 0] });
  def('wheel', g, { r: 0, h: 0, hp: 0 });
  g = new Geo(); g.add(cyl(0.1, 0.14, 9, 6), '#8d857d', { p: [0, 4.5, 0] }); for (let a = 0; a < 3; a++) g.add(box(0.08, 9, 0.08), '#6d665f', { p: [Math.cos(a * 2.09) * 0.5, 4.5, Math.sin(a * 2.09) * 0.5], r: [-Math.sin(a * 2.09) * 0.06, 0, Math.cos(a * 2.09) * 0.06] }); for (let i = 0; i < 10; i++) g.add(box(0.44, 1.7, 0.05), i % 2 ? '#e8d9c0' : '#c9533a', { p: [Math.sin(i * TAU / 10) * 1.2, 9 + Math.cos(i * TAU / 10) * 1.2, 0.35], r: [0, 0.3, -i * TAU / 10] }); g.add(box(0.05, 0.7, 1.5), '#c9533a', { p: [0, 9, -1.2] });
  def('windpump', g, { r: 0.6, h: 9, hp: 200, give: 14, mat: 'metal' });
  g = new Geo(); g.add(box(4, 0.12, 0.12), '#6d665f', { p: [0, 0.1, -0.7] }).add(box(4, 0.12, 0.12), '#6d665f', { p: [0, 0.1, 0.7] }); for (let i = 0; i < 5; i++) g.add(box(0.3, 0.1, 2.1), '#5c3620', { p: [-1.6 + i * 0.8, 0.03, 0] });
  def('rail', g, { r: 0, h: 0, hp: 0 });
  g = new Geo(); g.add(rbox(7.6, 2.4, 2.6, 0.14), '#b8452e', { p: [0, 2.0, 0] }).add(box(7.3, 0.24, 2.3), '#3b3836', { p: [0, 0.75, 0] }).add(rbox(7.7, 0.2, 2.7, 0.08), '#e8d9c0', { p: [0, 3.2, 0] }).add(box(2, 2, 2.7), '#8a2f20', { p: [0, 1.95, 0] }); for (const x of [-2.6, -1.6, 1.6, 2.6]) for (const z of [-0.8, 0.8]) g.add(cyl(0.42, 0.42, 0.16, 12), '#4a4644', { p: [x, 0.44, z], r: [Math.PI / 2, 0, 0] });
  def('boxcar', g, { box: [3.8, 1.3], h: 3.25, hp: 420, give: 24, mat: 'metal' });
  g = new Geo(); g.add(box(3.6, 0.9, 0.12), '#7c4c28', { p: [0, 3.5, 0] }).add(box(3.4, 0.7, 0.14), '#f2e6cf', { p: [0, 3.5, 0.01] }); for (const x of [-1.5, 1.5]) g.add(cyl(0.1, 0.12, 4, 7), '#5c3620', { p: [x, 2, 0] });
  def('sign', g, { r: 0, h: 0, hp: 0 });
}
const _c2 = new THREE.Color();
function jagged(q, amt, seed) {
  const p = q.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const h = Math.sin(Math.round(v.x * 50) * 0.917 + Math.round(v.y * 50) * 0.473 + Math.round(v.z * 50) * 0.731 + seed) * 43758.5; v.multiplyScalar(1 + (h - Math.floor(h) - 0.5) * amt); p.setXYZ(i, v.x, v.y, v.z); }
  q.computeVertexNormals();
}
export const props = new Set();
export function placeProp(name, x, z, { y = null, ry = 0, s = 1, tint = null } = {}) {
  const d = P[name];
  if (y === null) y = heightAt(x, z) - (d.r > 0.9 && !d.box ? 0.25 : 0.06);
  const p = { prop: true, name, d, x, y, z, ry, s, hp: d.hp * (0.7 + 0.3 * s), mat: d.mat, tint: tint ? new THREE.Color(tint) : null, cols: [] };
  p.max = p.hp;
  p.h = instance(d.geo, d.leaf ? leafMat : worldMat, x, z, propMatrix(p), p.tint || WHITE, d.cast);
  if (d.box) {
    const sw = Math.abs(Math.round(ry / (Math.PI / 2))) % 2, a = d.box[sw] * s, b = d.box[1 - sw] * s;
    if (d.soft) { // open stall: posts and counter only
      p.cols.push(boxCol(x - a, y, z - b, x + a, y + 0.95, z + b, p));
    } else p.cols.push(boxCol(x - a, y, z - b, x + a, y + d.h * s, z + b, p));
  } else if (d.r) p.cols.push(cylCol(x, z, d.r * s, y - 1, y + d.h * s, p));
  p.cols.forEach(addCol);
  if (d.hp) props.add(p);
  return p;
}
export function propMatrix(p, out = _m, tilt = 0) {
  _q.setFromEuler(new THREE.Euler(tilt * 0.7, p.ry, tilt));
  return out.compose(_v.set(p.x, p.y, p.z), _q, _s.set(p.s, p.s, p.s));
}
export function hurtProp(p, dmg) {
  if (p.dead) return false;
  p.hp -= dmg; p.wob = 1; wobble.add(p);
  if (p.hp > 0) return false;
  p.dead = true; props.delete(p); wobble.delete(p);
  p.h.b.remove(p.h); p.cols.forEach(delCol); hooks.propGone(p);
  return true;
}
export function stepWorld(dt) {
  for (const p of growing) {
    p.grow = Math.max(0, p.grow - dt * 3.2);
    const t = 1 - p.grow, s = 1 + 0.35 * Math.sin(t * Math.PI) * (1 - t) - 0.4 * (1 - t) ** 3;
    p.h.b.set(p.h, pieceMatrix(p, _m, s));
    p.hp = Math.min(p.max, p.hp + (p.max * 0.75) * dt * 0.55);
    if (!p.grow && p.hp >= p.max) { growing.delete(p); }
    if (!p.dead) shade(p);
  }
  for (const p of wobble) {
    p.wob = Math.max(0, p.wob - dt * 3.4);
    const a = p.wob * p.wob;
    if (p.prop) p.h.b.set(p.h, propMatrix(p, _m, Math.sin(p.wob * 24) * a * 0.05 / Math.max(1, p.d.h * 0.4)));
    else if (!p.grow) p.h.b.set(p.h, pieceMatrix(p, _m, 1 + Math.sin(p.wob * 26) * a * 0.03));
    if (!p.wob) wobble.delete(p);
  }
  for (let i = falling.length - 1; i >= 0; i--) if ((falling[i].t -= dt) <= 0) { const { p } = falling[i]; falling.splice(i, 1); dropPiece(p); }
}

// ---------- movement against the world ----------
const near = [], seenC = new Set();
function gather(x, z, r) {
  near.length = 0; seenC.clear();
  for (let i = Math.floor((x - r) / TILE); i <= Math.floor((x + r) / TILE); i++) for (let k = Math.floor((z - r) / TILE); k <= Math.floor((z + r) / TILE); k++) {
    const a = cells.get(ck(i, k)); if (a) for (const c of a) if (!seenC.has(c)) { seenC.add(c); near.push(c); }
  }
  return near;
}
export const STEP = 0.62;
export function supportAt(x, z, feet, r = 0.28) {
  let y = heightAt(x, z), ref = null;
  for (const c of gather(x, z, r)) {
    if (c.t === 'r') {
      if (x < c.x0 || x > c.x1 || z < c.z0 || z > c.z1) continue;
      const s = surf(c, x, z); if (s <= feet + STEP && s > y) { y = s; ref = c.ref; }
    } else if (c.y1 <= feet + STEP && c.y1 > y) {
      const px = clamp(x, c.x0, c.x1) - x, pz = clamp(z, c.z0, c.z1) - z;
      if (c.t === 'b' ? px * px + pz * pz < r * r : Math.hypot(x - c.x, z - c.z) < c.r + r * 0.5) { y = c.y1; ref = c.ref; }
    }
  }
  return [y, ref];
}
// Moves an upright body by its velocity. Reports what it bumped into.
export function moveBody(e, dt, H = 1.8, R = 0.4) {
  const p = e.pos, v = e.vel; e.bump = null; e.steep = false;
  let dx = v.x * dt, dz = v.z * dt; const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.24)); dx /= n; dz /= n;
  for (let s = 0; s < n; s++) {
    const ox = p.x, oz = p.z; let nx = ox + dx, nz = oz + dz; const L = Math.hypot(dx, dz);
    const h1 = heightAt(nx, nz);
    if (L > 1e-5 && h1 > p.y + 0.04) {
      const h0 = heightAt(ox, oz);
      if ((h1 - h0) / L > 1.3 || h1 > p.y + STEP) { // too steep: slide along it
        const g = normalAt(nx, nz), gl = Math.hypot(g[0], g[2]) || 1, gx = g[0] / gl, gz = g[2] / gl, d = dx * gx + dz * gz;
        e.steep = true;
        nx = ox + dx - gx * d; nz = oz + dz - gz * d;
        const h2 = heightAt(nx, nz);
        if (h2 > p.y + 0.12 && (h2 - h0) / L > 1.3) { nx = ox; nz = oz; }
      }
    }
    for (let pass = 0; pass < 2; pass++) for (const c of gather(nx, nz, R)) {
      if (c.t === 'r') {
        if (nx < c.x0 || nx > c.x1 || nz < c.z0 || nz > c.z1) continue;
        const sy = surf(c, nx, nz);
        if (sy > p.y + STEP && sy - 0.25 < p.y + H) { // under the low side
          if (nx !== ox || nz !== oz) { const a = surf(c, clamp(nx, c.x0, c.x1), clamp(oz, c.z0, c.z1)), b = surf(c, clamp(ox, c.x0, c.x1), clamp(nz, c.z0, c.z1)); if (a - 0.25 >= p.y + H) nz = oz; else if (b - 0.25 >= p.y + H) nx = ox; else { nx = ox; nz = oz; } e.bump = c.ref; }
        }
        continue;
      }
      if (c.y1 <= p.y + STEP || c.y0 >= p.y + H) continue;
      if (c.t === 'c') {
        const ax = nx - c.x, az = nz - c.z, d = Math.hypot(ax, az), m = c.r + R;
        if (d < m) { e.bump = c.ref; if (d > 1e-4) { nx = c.x + (ax / d) * m; nz = c.z + (az / d) * m; } else nx = c.x + m; }
      } else {
        const qx = clamp(nx, c.x0, c.x1), qz = clamp(nz, c.z0, c.z1), ax = nx - qx, az = nz - qz, d = Math.hypot(ax, az);
        if (d < R) {
          e.bump = c.ref;
          if (d > 1e-4) { nx = qx + (ax / d) * R; nz = qz + (az / d) * R; }
          else { const l = nx - c.x0, r = c.x1 - nx, u = nz - c.z0, w = c.z1 - nz, mm = Math.min(l, r, u, w); if (mm === l) nx = c.x0 - R; else if (mm === r) nx = c.x1 + R; else if (mm === u) nz = c.z0 - R; else nz = c.z1 + R; }
        }
      }
    }
    p.x = clamp(nx, -HALF + 4, HALF - 4); p.z = clamp(nz, -HALF + 4, HALF - 4);
  }
  // Vertical
  const [sup, ref] = supportAt(p.x, p.z, p.y); let ny = p.y + v.y * dt;
  if (v.y > 0) for (const c of gather(p.x, p.z, R * 0.7)) {
    const lo = c.t === 'r' ? (p.x >= c.x0 && p.x <= c.x1 && p.z >= c.z0 && p.z <= c.z1 ? surf(c, p.x, p.z) - 0.25 : 1e9) : c.y0;
    if (lo > p.y + H - 0.35 && lo < ny + H) { if (c.t === 'c') continue; if (c.t === 'b' && (p.x < c.x0 - R * 0.7 || p.x > c.x1 + R * 0.7 || p.z < c.z0 - R * 0.7 || p.z > c.z1 + R * 0.7)) continue; ny = Math.max(p.y, lo - H); v.y = 0; }
  }
  const was = e.grounded; e.grounded = false; e.on = null;
  if (ny <= sup || (was && v.y <= 0 && ny - sup < 0.5)) { ny = sup; if (v.y < 0) { e.landV = -v.y; v.y = 0; } e.grounded = true; e.on = ref; }
  p.y = ny;
}

// ---------- ray casts ----------
const N0 = new THREE.Vector3();
export function castWorld(o, d, max, skip = null) {
  let best = max, kind = null, ref = null; const nrm = N0.set(0, 1, 0);
  // Ground
  let t = 0, py = o.y - heightAt(o.x, o.z), pt = 0;
  if (py > -0.5) while (t < best) {
    t = Math.min(best, t + Math.max(0.6, Math.min(6, py * 0.55)));
    const y = o.y + d.y * t - heightAt(o.x + d.x * t, o.z + d.z * t);
    if (y < 0) {
      let a = pt, b = t; for (let i = 0; i < 7; i++) { const m = (a + b) / 2; if (o.y + d.y * m - heightAt(o.x + d.x * m, o.z + d.z * m) < 0) b = m; else a = m; }
      best = b; kind = 'ground'; const g = normalAt(o.x + d.x * b, o.z + d.z * b); nrm.set(g[0], g[1], g[2]); break;
    }
    if (o.y + d.y * t > 70 && d.y >= 0) break;
    py = y; pt = t; if (t >= best) break;
  }
  // Colliders, walking the 4 m grid
  let i = Math.floor(o.x / TILE), k = Math.floor(o.z / TILE);
  const si = Math.sign(d.x) || 1, sk = Math.sign(d.z) || 1, ix = Math.abs(d.x) < 1e-7 ? 1e9 : Math.abs(TILE / d.x), iz = Math.abs(d.z) < 1e-7 ? 1e9 : Math.abs(TILE / d.z);
  let tx = Math.abs(d.x) < 1e-7 ? 1e9 : ((si > 0 ? (i + 1) * TILE : i * TILE) - o.x) / d.x, tz = Math.abs(d.z) < 1e-7 ? 1e9 : ((sk > 0 ? (k + 1) * TILE : k * TILE) - o.z) / d.z, enter = 0;
  while (enter < best) {
    const a = cells.get(ck(i, k));
    if (a) for (const c of a) {
      if (skip && c.ref === skip) continue;
      let h = -1, nx = 0, ny = 0, nz = 0;
      if (c.t === 'c') {
        const ox = o.x - c.x, oz = o.z - c.z, A = d.x * d.x + d.z * d.z, B = ox * d.x + oz * d.z, CC = ox * ox + oz * oz - c.r * c.r, D = B * B - A * CC;
        if (A > 1e-9 && D > 0) { const q = (-B - Math.sqrt(D)) / A, y = o.y + d.y * q; if (q > 0 && y > c.y0 && y < c.y1) { h = q; nx = (ox + d.x * q) / c.r; nz = (oz + d.z * q) / c.r; } }
      } else {
        let t0 = 0, t1 = best, ax = -1;
        const S = (q, dd, lo, hi, n) => { if (Math.abs(dd) < 1e-8) return q >= lo && q <= hi; let a0 = (lo - q) / dd, a1 = (hi - q) / dd; if (a0 > a1) { const w = a0; a0 = a1; a1 = w; } if (a0 > t0) { t0 = a0; ax = n; } if (a1 < t1) t1 = a1; return t0 <= t1; };
        const lo = c.t === 'r' ? c.y0 - 0.1 : c.y0, hi = c.t === 'r' ? c.y1 + 0.1 : c.y1;
        if (S(o.x, d.x, c.x0, c.x1, 0) && S(o.y, d.y, lo, hi, 1) && S(o.z, d.z, c.z0, c.z1, 2)) {
          if (c.t === 'b') { if (ax >= 0) { h = t0; if (ax === 0) nx = -Math.sign(d.x); else if (ax === 1) ny = -Math.sign(d.y); else nz = -Math.sign(d.z); } }
          else {
            const f = (q) => o.y + d.y * q - surf(c, o.x + d.x * q, o.z + d.z * q), m = c.ref.kind === 'cone' ? 10 : 1; let q0 = t0, f0 = f(t0);
            for (let u = 1; u <= m; u++) { const q1 = t0 + ((t1 - t0) * u) / m, f1 = f(q1); if (f0 * f1 < 0) { h = q0 + ((q1 - q0) * f0) / (f0 - f1); ny = f0 > 0 ? 1 : -1; break; } q0 = q1; f0 = f1; }
          }
        }
      }
      if (h >= 0 && h < best) { best = h; kind = !c.ref ? 'solid' : c.ref.piece ? 'piece' : 'prop'; ref = c.ref; nrm.set(nx, ny, nz); }
    }
    if (tx < tz) { enter = tx; tx += ix; i += si; } else { enter = tz; tz += iz; k += sk; }
  }
  return { d: best, kind, ref, n: nrm };
}
export function clearLine(a, b) {
  const d = _v2.subVectors(b, a), L = d.length(); d.multiplyScalar(1 / (L || 1));
  return castWorld(a, d, L).kind === null;
}
const _v2 = new THREE.Vector3();

// ---------- the towns ----------
export const chestSpots = [], lootSpots = [], spawnLabels = [];
const PLASTER = ['#f3e3c3', '#e9b98a', '#c9dcd3', '#f0cf9a', '#dfa287', '#bcd3dc'], ROOFS = ['#b8452e', '#3f7f86', '#8a5a7c', '#c9762e', '#5f7d4a'];

function house(r, ci, ck_, level, w, d, floors, { style = 'plaster', tint, roof, flat = false, open = false } = {}) {
  const q0 = level / Q, i0 = ci, k0 = ck_; tint = tint ?? (style === 'plaster' ? r.pick(PLASTER) : style === 'plank' ? r.pick(['#c9533a', '#3f8f96', '#d9a441', '#e8dcc4']) : null); roof = roof ?? r.pick(ROOFS);
  clearGrass(i0 * 4, k0 * 4, (i0 + w) * 4, (k0 + d) * 4);
  const doors = new Set([`s${r.int(0, w - 1)}`, `${r.pick(['n', 'e', 'w'])}0`]);
  const wall = (kind, i, q, k, dir) => placePiece(kind, style, i, q, k, dir, { tint });
  const stair = { i: i0 + w - 1, k: k0 + d - 1, dir: 3 };
  for (let f = 0; f < floors; f++) {
    const q = q0 + f * 6;
    for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) if (!(f > 0 && i0 + i === stair.i && k0 + k === stair.k)) placePiece('floor', style, i0 + i, q, k0 + k, 0);
    for (let i = 0; i < w; i++) for (const [side, k] of [['n', 0], ['s', d]]) { if (open && f === 0 && side === 's') continue; wall(f === 0 && doors.has(side + i) ? 'door' : r.chance(0.55) ? 'window' : 'wall', i0 + i, q, k0 + k, side === 'n' ? 2 : 0); }
    for (let k = 0; k < d; k++) for (const [side, i] of [['w', 0], ['e', w]]) wall(f === 0 && doors.has(side + k) ? 'door' : r.chance(0.5) ? 'window' : 'wall', i0 + i, q, k0 + k, side === 'w' ? 1 : 3);
    if (f < floors - 1 || (flat && floors > 0)) if (d > 1) placePiece('ramp', style === 'plaster' || style === 'plank' ? 'wood' : style, stair.i, q, stair.k, stair.dir);
    // Furniture and loot, clear of the stairs
    const y = level + f * 3 + 0.05;
    for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) {
      if (i0 + i === stair.i && k0 + k >= stair.k - 1) continue;
      const x = (i0 + i) * 4 + 2, z = (k0 + k) * 4 + 2;
      lootSpots.push({ x: x + r.range(-0.8, 0.8), y, z: z + r.range(-0.8, 0.8) });
      const u = r();
      if (u < 0.2) placeProp('table', x + r.range(-0.3, 0.3), z - 1.3, { y }); else if (u < 0.36) placeProp('shelf', x, z - 1.62, { y }); else if (u < 0.48 && f > 0) placeProp('bed', x - 1.0, z - 0.6, { y }); else if (u < 0.56) placeProp('crate', x + 1.1, z - 1.2, { y, s: 0.8 });
    }
    if (r.chance(f === floors - 1 ? 0.75 : 0.35)) chestSpots.push({ x: i0 * 4 + 1.1, y, z: k0 * 4 + 1.3 + (d > 1 ? 4 : 0), ry: Math.PI / 2 });
  }
  const qr = q0 + floors * 6;
  if (flat) {
    for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) if (!(i0 + i === stair.i && k0 + k === stair.k && d > 1)) placePiece('floor', style, i0 + i, qr, k0 + k, 0);
    for (let i = 0; i < w; i++) { placePiece('low', style, i0 + i, qr, k0, 0, { tint }); placePiece('low', style, i0 + i, qr, k0 + d, 0, { tint }); }
    for (let k = 0; k < d; k++) { placePiece('low', style, i0, qr, k0 + k, 1, { tint }); placePiece('low', style, i0 + w, qr, k0 + k, 1, { tint }); }
    lootSpots.push({ x: i0 * 4 + 2, y: level + floors * 3 + 0.05, z: k0 * 4 + 2 });
  } else {
    for (let i = 0; i < w; i++) {
      placePiece('roof', style, i0 + i, qr, k0, 1, { tint: roof }); placePiece('roof', style, i0 + i, qr, k0 + d - 1, 3, { tint: roof });
      for (let k = 1; k < d - 1; k++) placePiece('floor', style, i0 + i, qr + 6, k0 + k, 0);
      for (let k = 0; k < d; k++) placePiece('floor', style, i0 + i, qr, k0 + k, 0);
    }
    for (const [i, a] of [[i0, 1], [i0 + w, 1]]) {
      placePiece('gable', style, i, qr, k0, a, { tint }); placePiece('gable', style, i, qr, k0 + d - 1, a + 2, { tint });
      for (let k = 1; k < d - 1; k++) placePiece('wall', style, i, qr, k0 + k, 1, { tint });
    }
  }
}
const T = (v) => Math.round(v / 4);

let postGeo = null;
export function buildWorld(sc, seed = 4242) {
  scene = sc; if (!postGeo) { defProps(); detail.low = true; defProps(); detail.low = false; }
  const r = makeRng(seed), by = Object.fromEntries(POIS.map((p) => [p.id, p]));
  const at = (p) => [T(p.x), T(p.z)];
  const chest = (x, z, y, ry = 0) => chestSpots.push({ x, y: y ?? heightAt(x, z), z, ry });

  { // Boltwick: a proper little town
    const p = by.boltwick, [i, k] = at(p), L = p.level;
    house(r, i - 9, k - 8, L, 3, 2, 2); house(r, i - 2, k - 9, L, 2, 2, 3, { flat: true }); house(r, i + 4, k - 8, L, 3, 3, 2);
    house(r, i - 11, k - 1, L, 2, 3, 2); house(r, i + 6, k - 1, L, 3, 2, 2, { flat: true }); house(r, i - 8, k + 5, L, 3, 2, 1);
    house(r, i - 1, k + 6, L, 3, 3, 2); house(r, i + 5, k + 5, L, 2, 2, 2);
    placeProp('tower', p.x - 14, p.z + 2); placeProp('truck', p.x + 10, p.z + 11, { ry: 0 }); placeProp('truck', p.x - 21, p.z + 13, { ry: Math.PI / 2, tint: '#ffb27a' });
    for (const [a, b] of [[-6, -10], [8, -12], [-12, 12], [14, 14], [0, 16], [0, -18]]) placeProp('lamp', p.x + a, p.z + b, { ry: r() * 6 });
    placeProp('stall', p.x + 2, p.z - 6, { ry: 0 }); placeProp('stall', p.x + 7, p.z - 6); chest(p.x + 1, p.z + 3, L);
  }
  { // Kestrel Keep: stone fort on a mesa
    const p = by.keep, [i, k] = at(p), L = p.level, q = L / Q;
    for (const [a, b] of [[-5, -5], [3, -5], [-5, 3], [3, 3]]) house(r, i + a, k + b, L, 2, 2, 3, { style: 'castle', flat: true });
    for (let n = -3; n < 3; n++) {
      for (const kk of [-5, 5]) { if (kk === 5 && (n === 0 || n === -1)) { placePiece('door', 'castle', i + n, q, k + kk, 0); } else placePiece('wall', 'castle', i + n, q, k + kk, 0); placePiece('low', 'castle', i + n, q + 6, k + kk, 0); }
      for (const ii of [-5, 5]) { if (n === 0) placePiece('door', 'castle', i + ii, q, k + n, 1); else placePiece('wall', 'castle', i + ii, q, k + n, 1); placePiece('low', 'castle', i + ii, q + 6, k + n, 1); }
      placePiece('floor', 'castle', i + n, q + 6, k - 5, 0); placePiece('floor', 'castle', i + n, q + 6, k + 4, 0);
    }
    house(r, i - 1, k - 1, L, 3, 2, 2, { style: 'castle', roof: '#3f7f86' });
    for (const [a, b] of [[-10, 8], [9, 9], [-9, -8]]) placeProp('barrel', p.x + a, p.z + b); placeProp('wagon', p.x + 2, p.z + 13); chest(p.x - 10, p.z + 11, L);
  }
  { // Quarrel Quarry
    const p = by.quarry, [i, k] = at(p), L = p.level;
    house(r, i - 6, k - 2, L, 3, 2, 1, { style: 'sheet', tint: '#e0a73a', flat: true }); house(r, i + 3, k + 2, L, 2, 2, 2, { style: 'plank' });
    for (let n = 0; n < 16; n++) { const a = r() * TAU, d = r.range(12, 34); placeProp(r.pick(['boulder', 'stack', 'boulder']), p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, { ry: r() * 6, s: r.range(0.8, 1.3) }); }
    for (let n = 0; n < 9; n++) placeProp('rail', p.x - 18 + n * 4, p.z - 14); placeProp('truck', p.x + 14, p.z - 6, { ry: Math.PI / 2, tint: '#ffd27a' });
    for (let n = 0; n < 7; n++) placeProp('drum', p.x + r.range(-10, 12), p.z + r.range(-10, 4)); chest(p.x + 2, p.z - 17, L); chest(p.x - 4, p.z + 20, L);
  }
  { // Fletcher's Farm
    const p = by.farm, [i, k] = at(p), L = p.level, q = L / Q;
    house(r, i - 8, k - 5, L, 3, 3, 2, { style: 'plank', tint: '#c9412e', roof: '#e8dcc4' }); house(r, i + 3, k - 7, L, 3, 2, 2, { style: 'plaster', tint: '#f3e3c3' }); house(r, i + 6, k + 4, L, 2, 2, 1, { style: 'plank' });
    for (let n = -9; n < 2; n++) { if (n !== -4) placePiece('fence', 'wood', i + n, q, k + 3, 0); placePiece('fence', 'wood', i + n, q, k + 10, 0); }
    for (let n = 3; n < 10; n++) { placePiece('fence', 'wood', i - 9, q, k + n, 1); placePiece('fence', 'wood', i + 2, q, k + n, 1); }
    for (let n = 0; n < 12; n++) placeProp('hay', p.x + r.range(-32, 4), p.z + r.range(16, 37), { ry: r.pick([0, Math.PI / 2]) });
    placeProp('windpump', p.x - 2, p.z - 14); placeProp('truck', p.x + 2, p.z + 2); placeProp('wagon', p.x - 14, p.z + 8); placeProp('tower', p.x + 26, p.z - 10); chest(p.x - 20, p.z + 26, L);
  }
  { // Rustwater Mill, down in the gorge
    const p = by.mill, [i, k] = at(p), L = p.level;
    house(r, i - 1, k - 2, L, 3, 3, 2, { style: 'plank', tint: '#d9a441', roof: '#3f7f86' });
    spinners.push(placeProp('wheel', (i - 1) * 4 - 1.2, k * 4, { y: L + 0.6, ry: Math.PI / 2 }));
    for (let n = 0; n < 5; n++) placeProp('barrel', p.x + r.range(6, 14), p.z + r.range(-12, 12)); chest(p.x + 2, p.z + 13, L); placeProp('crate', p.x - 2, p.z + 14);
  }
  { // Mesa Market
    const p = by.market, [i, k] = at(p), L = p.level;
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== 1 || b !== 1) { placeProp('stall', p.x - 13 + a * 13, p.z - 11 + b * 10, { ry: 0, tint: ['#fff', '#bfe8e0', '#ffe2a0'][(a + b) % 3] }); lootSpots.push({ x: p.x - 13 + a * 13, y: L, z: p.z - 13 + b * 10 }); }
    house(r, i - 8, k - 6, L, 2, 3, 2); house(r, i + 5, k - 5, L, 3, 2, 2, { flat: true }); house(r, i - 3, k + 4, L, 3, 2, 1);
    placeProp('wagon', p.x + 20, p.z + 12, { ry: Math.PI / 2 }); chest(p.x, p.z, L); for (let n = 0; n < 6; n++) placeProp(r.pick(['crate', 'barrel']), p.x + r.range(-18, 18), p.z + r.range(14, 20));
  }
  { // Windlass Works
    const p = by.works, [i, k] = at(p), L = p.level;
    house(r, i - 7, k - 6, L, 5, 4, 2, { style: 'sheet', tint: '#9fc4c0', flat: true }); house(r, i + 2, k - 4, L, 3, 3, 3, { style: 'sheet', tint: '#e0a73a', flat: true }); house(r, i - 3, k + 4, L, 4, 2, 1, { style: 'sheet', tint: '#d8876a', flat: true });
    for (let n = 0; n < 12; n++) placeProp(r.pick(['drum', 'drum', 'crate']), p.x + r.range(-32, 34), p.z + r.range(10, 34)); placeProp('truck', p.x + 24, p.z + 12, { ry: Math.PI / 2 }); placeProp('truck', p.x - 24, p.z + 16, { tint: '#ff9a7a' }); placeProp('tower', p.x + 28, p.z - 18); chest(p.x + 18, p.z + 24, L);
  }
  { // Saguaro Station
    const p = by.station, [i, k] = at(p), L = p.level;
    for (let n = 0; n < 15; n++) placeProp('rail', p.x - 28 + n * 4, p.z + 8); placeProp('boxcar', p.x - 14, p.z + 8); placeProp('boxcar', p.x - 5, p.z + 8, { tint: '#8fd0c8' });
    house(r, i - 3, k - 4, L, 4, 2, 1, { style: 'plaster', tint: '#e9b98a', roof: '#b8452e' }); house(r, i + 3, k - 5, L, 2, 2, 2); placeProp('tower', p.x - 20, p.z - 4); chest(p.x + 8, p.z + 13, L); chest(p.x - 9, p.z + 3.5, L);
    for (let n = 0; n < 8; n++) { const a = r() * TAU; placeProp('saguaro', p.x + Math.cos(a) * r.range(20, 32), p.z + Math.sin(a) * r.range(20, 32), { ry: r() * 6 }); }
  }
  { // Lookout Lodge
    const p = by.lodge, [i, k] = at(p), L = p.level;
    house(r, i - 2, k - 2, L, 4, 3, 2, { style: 'wood', roof: '#5f7d4a' }); house(r, i + 3, k + 2, L, 1, 2, 1, { style: 'wood', roof: '#5f7d4a' }); placeProp('fire', p.x - 2, p.z + 12); chest(p.x - 6, p.z + 14, L); chest(p.x + 13, p.z - 8, L);
  }
  { // Bramble Camp
    const p = by.camp, L = p.level;
    for (let n = 0; n < 5; n++) { const a = (n / 5) * TAU + 0.4; placeProp('tent', p.x + Math.cos(a) * 9, p.z + Math.sin(a) * 9, { ry: a, tint: r.pick(['#fff', '#ffc9a0', '#b9e0d4']) }); lootSpots.push({ x: p.x + Math.cos(a) * 6, y: L, z: p.z + Math.sin(a) * 6 }); }
    placeProp('fire', p.x, p.z); placeProp('wagon', p.x + 15, p.z + 4, { ry: Math.PI / 2 }); chest(p.x + 3, p.z - 3, L); chest(p.x - 13, p.z + 9, L); const [i, k] = at(p); house(r, i - 5, k - 5, L, 2, 2, 1, { style: 'wood' });
  }
  for (const b of BRIDGES) {
    const q = b.y / Q;
    for (let n = -11; n < 11; n++) for (const kk of [b.k - 1, b.k]) {
      const x = (b.i + n) * 4 + 2, z = kk * 4 + 2;
      if (heightAt(x, z) > b.y - 0.3 && Math.abs(n) > 8) continue;
      const f = placePiece('floor', 'wood', b.i + n, q, kk, 0); if (f && n % 5 === 0) { f.ground = true; pillars.push([x, z, b.y]); }
      placePiece('fence', 'wood', b.i + n, q, kk === b.k ? b.k + 1 : b.k - 1, 0);
    }
  }
  if (!postGeo) { const pg = new Geo(); pg.add(rbox(0.6, 1, 0.6, 0.05), '#6b4329', { p: [0, 0.5, 0] }); postGeo = pg.build(); } const pgeo = postGeo;
  for (const [x, z, y] of pillars) { const y0 = Math.max(-4, heightAt(x, z) - 1), h = y - y0 - 0.12; _m.compose(_v.set(x, y0, z), _q.identity(), _s.set(1, h, 1)); instance(pgeo, worldMat, x, z, _m, null); addCol(boxCol(x - 0.3, y0, z - 0.3, x + 0.3, y0 + h, z + 0.3, null)); }

  // Wild growth
  const taken = [];
  const ok = (x, z, gap) => {
    if (heightAt(x, z) < 1.4 || normalAt(x, z)[1] < 0.86 || roadAt(x, z) > 0.3) return false;
    for (const p of POIS) if (Math.hypot(x - p.x, z - p.z) < p.r * (p.id === 'farm' ? 1.02 : 0.9)) return false;
    for (const b of BRIDGES) if (Math.abs(z - b.z) < 8 && Math.abs(x - b.x) < 60) return false;
    for (const t of taken) if (Math.abs(t[0] - x) < gap && Math.abs(t[1] - z) < gap) return false;
    return true;
  };
  for (let n = 0; n < 5200 && taken.length < 760; n++) {
    const x = r.range(-HALF + 30, HALF - 30), z = r.range(-HALF + 30, HALF - 30), gorge = riverDist(x, z) < 34;
    const dens = noise2(x * 0.018 + 3, z * 0.018 - 8); if (r() > smooth(-0.5, 0.45, dens) * 0.9 + 0.1 || !ok(x, z, dens > 0.2 ? 3.6 : 6.5)) continue;
    const h = heightAt(x, z), g = grassAt(x, z), u = r(); let t;
    if (gorge) t = u < 0.5 ? 'aspen' : u < 0.75 ? 'juniper' : 'boulder';
    else if (h > 26) t = u < 0.55 ? 'pine' : u < 0.7 ? 'snag' : u < 0.9 ? 'boulder' : 'stack';
    else if (g > 0.45) t = x < -60 && u < 0.6 ? 'pine' : u < 0.45 ? 'juniper' : u < 0.8 ? 'aspen' : u < 0.9 ? 'boulder' : 'pine';
    else t = u < 0.4 ? 'saguaro' : u < 0.55 ? 'juniper' : u < 0.68 ? 'snag' : u < 0.85 ? 'boulder' : u < 0.95 ? 'stack' : 'spire';
    placeProp(t, x, z, { ry: r() * TAU, s: r.range(0.9, 1.4) * ({ pine: 1.35, aspen: 1.15, juniper: 1.12 }[t] || 1), tint: new THREE.Color().setHSL(0.09, 0.2, r.range(0.86, 1)) }); taken.push([x, z]);
  }
  for (let n = 0; n < 1500; n++) {
    const x = r.range(-HALF + 30, HALF - 30), z = r.range(-HALF + 30, HALF - 30); if (!ok(x, z, 0)) continue;
    placeProp(grassAt(x, z) > 0.4 ? r.pick(['bush', 'bush', 'pebbles']) : r.pick(['agave', 'agave', 'pebbles', 'bush']), x, z, { ry: r() * TAU, s: r.range(0.7, 1.4) });
  }
  for (let n = 0; n < 26; n++) { // lonely chests and caches between towns
    const x = r.range(-270, 270), z = r.range(-270, 270); if (!ok(x, z, 2.5)) continue;
    if (n % 2) chest(x, z); else lootSpots.push({ x, y: heightAt(x, z), z });
  }
}
export const spinners = [], pillars = [];
export function stepSpinners(t) { for (const p of spinners) { _m.compose(_v.set(p.x, p.y, p.z), _q.setFromEuler(new THREE.Euler(0, p.ry, t * 0.5, 'YXZ')), _s.set(1, 1, 1)); p.h.b.set(p.h, _m); } }
export function drawBuildings(c, px) { // roofs on the painted map
  const s = px / SIZE; c.fillStyle = '#5a2c22';
  for (const p of pieces) if (GROUP[p.kind] === 'f' || p.kind === 'roof') { c.fillStyle = p.kind === 'roof' && p.tint ? '#' + p.tint.getHexString() : p.style === 'wood' ? '#a8703f' : '#e8d6ba'; c.fillRect((p.i * 4 + HALF) * s, (p.k * 4 + HALF) * s, 4 * s + 0.6, 4 * s + 0.6); }
}
export function resetWorld() { for (const b of batches.values()) { scene.remove(b.mesh); b.mesh.dispose(); } batches.clear(); cells.clear(); slots.clear(); edges.clear(); pieces.clear(); props.clear(); growing.clear(); wobble.clear(); falling.length = chestSpots.length = lootSpots.length = spinners.length = pillars.length = 0; }
