// Streams vegetation tiles in rings around the camera and gives nearby plants real collision.
import * as THREE from 'three';
import { SP, MAT, bladeCurve, stemC } from './flora.js';
import { windDepth } from './materials.js';
import { height, trailDist, streamAt, pondR, regW, boxW, R, POND, HILL, HOUSE, ST, BEDS, POT, TREES, FENCE_Z } from './layout.js';
import { hasCave, cave } from './caves.js';
import { addShape, removeShape, capsule, ellipsoid, sphere } from './physics.js';
import { rng, hash2, n2, smooth, sat, lerp, hyp, TAU } from './util.js';

const E = {}, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), QY = new THREE.Quaternion(), EU = new THREE.Euler(), P = new THREE.Vector3(), SC = new THREE.Vector3();
export const BLOCKS = []; // {x,z,r} landmark footprints with no wild plants
const blocked = (x, z, p = 0) => { for (const b of BLOCKS) if (b.x0 !== undefined ? x > b.x0 - p && x < b.x1 + p && z > b.z0 - p && z < b.z1 + p : (x - b.x) * (x - b.x) + (z - b.z) * (z - b.z) < (b.r + p) * (b.r + p)) return true; return false; };
function envAt(x, z) {
  E.x = x; E.z = z; E.td = trailDist(x, z); const s = streamAt(x, z); E.sd = s.d > 1e8 ? 99 : s.d - s.w; const pd = hyp(x - POND.x, z - POND.z); E.pd = pd < 460 ? pd - pondR(x, z) : 160; E.hd = hyp(x - HILL.x, z - HILL.z) / HILL.r;
  E.mush = regW(R.mush, x, z); E.spider = regW(R.spider, x, z); E.farm = regW(R.farm, x, z); E.tree = regW(R.tree, x, z); E.trash = regW(R.trash, x, z); E.play = z < -700 ? regW(R.play, x, z) : 0; E.flower = z < -500 ? regW(R.flower, x, z) : 0;
  E.lawn = z < -780 ? boxW(x, z, -1760, 1960, -1900, -830, 30) : 0; E.bed = 0; if (E.flower) for (const b of BEDS) E.bed = Math.max(E.bed, boxW(x, z, b[0] - b[2] + 8, b[0] + b[2] - 8, b[1] - b[3] + 8, b[1] + b[3] - 8, 3));
  E.no = (x > ST.a - 14 && x < ST.d + 14) || (x > -900 && x < 900 && z < -1880 && z > -3040) || (Math.max(Math.abs(x - 1250), Math.abs(z + 1500)) < 172); return E;
}
const pick = (r, l) => { let t = 0; for (let i = 1; i < l.length; i += 2) t += l[i]; r *= t; for (let i = 1; i < l.length; i += 2) { r -= l[i]; if (r <= 0) return l[i - 1]; } return l[0]; };

// --- what grows where -------------------------------------------------------
function giant(e, r, put) {
  const { x, z } = e; if (e.no || blocked(x, z, 6)) return; const c = n2(x * 0.011, z * 0.011) * 0.6 + n2(x * 0.034 + 5, z * 0.034) * 0.4, a = r();
  if (e.bed > 0.5) { if (r() < 0.95) { const k = Math.floor((x + 3000) / 150) + Math.floor((z + 3000) / 110) * 3, F = ['tulipR', 'lavender', 'rose', 'tulipP', 'sunflower', 'tulipY', 'daisy']; put(F[(k + (r() < 0.12 ? 1 : 0)) % 7], x, z, F[k % 7] === 'sunflower' ? 130 + r() * 60 : 55 + r() * 45); } return; }
  if (e.farm > 0.5) { const row = Math.round((x - 30) / 120), rx = 30 + row * 120, zz = Math.round(z / 46) * 46; if (Math.abs(x - rx) < 60 && r() < 0.62) { const k = ((row % 5) + 5) % 5, id = ['pumpkin', 'carrot', 'cabbage', 'tomato', 'corn'][k]; put(id, rx + (r() - 0.5) * 6, zz + (r() - 0.5) * 8, [58, 78, 52, 105, 165][k] * (0.75 + r() * 0.45), 0, `f${row},${zz}`); } return; }
  const near = Math.min(e.sd < 0 ? 0 : e.sd, 60), clear = smooth(9, 26, e.td) * smooth(3, 22, near) * smooth(-2, 26, e.pd);
  if (e.pd > -26 && e.pd < 9 && e.pd < 160) { if (r() < 0.16) put('cattail', x, z, 70 + r() * 60); if (r() < 0.14) put('rock' + (r() * 4 | 0), x, z, 5 + r() * 14, 1); return; }
  if (e.sd < 12 && e.sd > -5) { if (r() < 0.62) put('rock' + (r() * 4 | 0), x, z, 3 + r() * r() * 13, 1); return; }
  if (e.hd < 1.12) { if (e.hd > 0.95 && r() < 0.3) put('rock' + (r() * 4 | 0), x, z, 3 + r() * 8, 1); return; }
  if (e.mush > 0.35) { if (e.td < 12) return; const big = a < 0.006 * e.mush, ring = n2(x * 0.018 + 40, z * 0.018); if (big || a < (ring > 0.1 ? 0.13 : 0.02) * e.mush) { put(['shA', 'shB', 'shC', 'shD', 'shE'][(hash2(x / 90, z / 90) + (r() < 0.25 ? 1 : 0)) % 5], x, z, big ? 105 + r() * 95 : 14 + r() * r() * 58, 0); } else if (a > 0.5 && a < 0.6) put('rock' + (r() * 4 | 0), x, z, 5 + r() * 16, 1); else if (a > 0.975) blades(e, r, put, 0.7, 34, 3); return; }
  if (e.spider > 0.4) { if (a < 0.22) put('rock' + (r() * 4 | 0), x, z, 6 + r() * 26, 1); else if (a > 0.9) blades(e, r, put, 0.6, 46, 2); return; }
  if (e.lawn > 0.5) { if (e.play > 0.5 ? a < 0.1 : a < 0.022) put(r() < 0.6 ? 'dandelion' : r() < 0.5 ? 'daisy' : 'puff', x, z, 26 + r() * 22); else if (e.play > 0.5 && a > 0.88 && e.td > 12) blades(e, r, put, 0.5, 34); return; }
  if (e.trash > 0.4) { if (a < 0.1) put('rock' + (r() * 4 | 0), x, z, 3 + r() * 10, 1); else if (a > 0.86 && e.td > 14) blades(e, r, put, 0.6, 50, 2); return; }
  if (clear < 0.25) { if (e.td < 16 && e.td > 8 && a < 0.09) put('rock' + (r() * 4 | 0), x, z, 2 + r() * 5, 1); return; }
  // meadow proper: thickets, glades, flowers
  const open = 1 - smooth(60, 330, hyp(x - 25, (z + 95) * 0.75)), dens = sat(smooth(-0.22, 0.28, c) * (1 - open * 0.72) + 0.1) * clear * (e.tree > 0.4 ? 0.35 : 1) * smooth(1.05, 1.5, e.hd);
  if (a < dens) blades(e, r, put, 1, lerp(66, 46, open));
  else if (a < dens + 0.085) { if (!sight(x, z) || r() < 0.3) put(pick(r(), ['daisy', 5, 'dandelion', 5, 'puff', 3]), x, z, 44 + r() * 50); }
  else if (a < dens + 0.13) put('rock' + (r() * 4 | 0), x, z, 3 + r() * r() * 16, 1);
}
const sight = (x, z) => { if (z > 104 || z < -190) return false; const d = Math.max(0, 84 - z), a = x / (d + 6); return hyp(x, z - 78) < 64 || (a > -0.62 && a < 0.66 && d < 215 && !(a > 0.42 && d > 150)); }; // keep the opening vista open
function blades(e, r, put, k, h, n0) { if (sight(e.x, e.z)) { if (hyp(e.x, e.z - 78) > 60 && r() < 0.3 && e.sd > 12) put('daisy', e.x, e.z, 14 + r() * 16); return; } const n = n0 || 3 + (r() * 4 | 0), a0 = r() * TAU; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU + r() * 0.8, d = 1.5 + r() * 4.5, s = h * k * (0.6 + r() * 0.95); put('blade' + pick(r(), [0, 3, 1, 4, 2, 3, 3, 1.6]), e.x + Math.cos(a) * d, e.z + Math.sin(a) * d, s, 0, null, -a + (r() - 0.5) * 0.5, 0.05 + r() * 0.16); } }
function mid(e, r, put) {
  const { x, z } = e; if (e.no || blocked(x, z, 2)) return; const a = r(), c = n2(x * 0.03 + 40, z * 0.03);
  if (e.hd < 1.02) { if (a < 0.1) put('peb' + (r() * 4 | 0), x, z, 0.5 + r() * 1.8, 1); return; }
  if (e.sd < 2.5) { if (e.sd > -9 && a < 0.4) put('peb' + (r() * 4 | 0), x, z, 0.6 + r() * 2.6, 1); return; } if (e.pd < 4) { if (a < 0.14) put('peb' + (r() * 4 | 0), x, z, 1 + r() * 4, 1); return; }
  if (e.td < 7) { if (a < 0.16) put('peb' + (r() * 4 | 0), x, z, 0.25 + r() * r() * 1.5, 1); return; }
  if (e.lawn > 0.5) { if (e.bed > 0.3) { if (a < 0.2) put('clover', x, z, 3 + r() * 3); return; } if (e.play > 0.5 && c > 0) { if (a < 0.4) put('tufM', x, z, 4 + r() * 8); return; } if (a < 0.93) put('lawn', x, z, 6.5 + r() * 2.6, 0, null, r() * TAU); else if (a < 0.95) put('clover', x, z, 4 + r() * 4); return; }
  if (e.mush > 0.35) { const g = n2(x * 0.014 + 21, z * 0.014 + 5); if (a < (c > 0 ? 0.2 : 0.05)) put('shS', x, z, 2 + r() * r() * 12); else if (a < (g > 0.25 ? 0.24 : 0.202)) { if (a > 0.2) put('fern', x, z, 7 + r() * 13); } else if (a > 0.3 && a < 0.31) put('dry', x, z, 9 + r() * 9); else if (a > 0.44 && a < 0.452) put('twig' + (r() * 2 | 0), x, z, 22 + r() * 30); else if (a > 0.6 && a < 0.67) put('clover', x, z, 1.5 + r() * 2.5); return; }
  if (e.spider > 0.4) { if (a < 0.1) put('twig' + (r() * 2 | 0), x, z, 24 + r() * 40); else if (a < 0.2) put('dry', x, z, 10 + r() * 14); else if (a < 0.3) put('peb' + (r() * 4 | 0), x, z, 1 + r() * 4, 1); return; }
  if (e.farm > 0.5) { if (a < 0.1) put('tufM', x, z, 3 + r() * 6); else if (a < 0.2) put('peb' + (r() * 4 | 0), x, z, 0.6 + r() * 2.5, 1); return; }
  if (e.trash > 0.5) { if (a < 0.14) put('tufM', x, z, 3 + r() * 8); else if (a < 0.26) put('peb' + (r() * 4 | 0), x, z, 0.6 + r() * 3, 1); else if (a < 0.31) put('dry', x, z, 10 + r() * 10); return; }
  if (e.tree > 0.35) { const g = n2(x * 0.011 + 7, z * 0.011 - 3) * 0.5 + 0.5; if (a < 0.008 + g * 0.024) put('dry', x, z, 9 + r() * 13); else if (a > 0.945 && g > 0.45) put('fern', x, z, 12 + r() * 20); else if (a > 0.2 && a < 0.225) put('twig' + (r() * 2 | 0), x, z, 22 + r() * 36); else if (a > 0.3 && a < 0.5) put('tufM', x, z, 3 + r() * 8); else if (a > 0.5 && a < 0.55) put('shS', x, z, 3 + r() * 7); return; }
  const v = n2(x * 0.045 - 20, z * 0.045); if (v > 0.32 && a < 0.42) { put('violet', x, z, 4.2 + r() * 4); return; } if (v < -0.34 && a < 0.45) { put('clover', x, z, 2 + r() * 5); return; }
  if (c > 0.3 && a < 0.35) { put('white', x, z, 1.7 + r() * 1.9); return; }
  if (a < 0.38) put('tufM', x, z, 2.4 + r() * r() * 11); else if (a < 0.45) put('clover', x, z, 1.4 + r() * 3.4); else if (a < 0.485) put('white', x, z, 1.6 + r() * 1.8); else if (a < 0.505) put('peb' + (r() * 4 | 0), x, z, 0.7 + r() * 2.8, 1); else if (a < 0.514) put('shS', x, z, 2.6 + r() * 6); else if (a < 0.52) put('dry', x, z, 10 + r() * 13); else if (a < 0.524) put('twig' + (r() * 2 | 0), x, z, 18 + r() * 24);
}

class Tile { constructor(tx, tz) { this.tx = tx; this.tz = tz; this.items = []; this.meshes = []; this.lod = -1; this.shapes = null; } }
class Layer {
  constructor(scene, name, size, rad, cand, rule, lod) { Object.assign(this, { scene, name, size, rad, cand, rule, lod }); this.tiles = new Map(); this.q = []; this.ox = 1e9; }
  gen(tx, tz) {
    const t = new Tile(tx, tz), s = this.size, r = rng(hash2(tx, tz, this.name.charCodeAt(0) * 77)), ox = tx * s, oz = tz * s; let n = 0; const seen = new Set();
    const put = (sp, x, z, sc, sink, key, yaw, lean) => { const id = `${this.name}${tx},${tz},${key || n++}`; if (key) { if (seen.has(key)) return; seen.add(key); } if (this.dead(id)) return; const y = height(x, z); if (hasCave(x, y, z) && cave(x, y - 2, z) < 3) return; t.items.push({ sp, x, y: y - (sink ? sc * 0.22 : sp[0] === 'b' ? 1.2 : 0.12), z, s: sc, yaw: yaw ?? r() * TAU, lean: lean ?? (sink ? (r() - 0.5) * 0.5 : (r() - 0.5) * 0.16), id, hp: SP[sp].hp }); };
    for (let i = 0; i < this.cand; i++) { const x = ox + r() * s, z = oz + r() * s; this.rule(envAt(x, z), r, put); } t.x = ox; t.z = oz; return t;
  }
  mat(it, t) { QY.setFromEuler(EU.set(0, it.yaw, 0)); Q.setFromEuler(EU.set(it.sp === 'dry' ? it.lean * 2 : 0, 0, -it.lean)); QY.multiply(Q); P.set(it.x - t.x, it.y - t.y, it.z - t.z); SC.setScalar(it.s); return M.compose(P, QY, SC); }
  mesh(t, lod) {
    for (const m of t.meshes) { this.scene.remove(m); m.dispose(); } t.meshes.length = 0; t.lod = lod; if (!t.items.length) return; const by = new Map(); let lo = 1e9, hi = -1e9; for (const it of t.items) { it.m = null; if (it.gone || (lod && this.name === 'm' && it.s < 2.6)) continue; let l = by.get(it.sp); if (!l) by.set(it.sp, l = []); l.push(it); lo = Math.min(lo, it.y); hi = Math.max(hi, it.y + it.s); }
    t.y = t.items[0].y; for (const [sp, l] of by) { const S = SP[sp], m = new THREE.InstancedMesh(lod && S.lo ? S.lo : S.geo, S.mat, l.length); l.forEach((it, i) => { m.setMatrixAt(i, this.mat(it, t)); it.i = i; it.m = m; }); m.position.set(t.x, t.y, t.z); m.updateMatrix(); m.matrixAutoUpdate = false; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(this.size / 2, (lo + hi) / 2 - t.y, this.size / 2), Math.hypot(this.size * 0.75, (hi - lo) / 2) + (hi - lo) * 0.3); m.castShadow = S.cast && !lod && this.shadow; m.receiveShadow = true; if (S.mat.userData.o.wind) m.customDepthMaterial = S.mat.userData.dm || (S.mat.userData.dm = windDepth(S.mat)); this.scene.add(m); t.meshes.push(m); }
  }
  shapes(t, on) {
    if (on && !t.shapes) { t.shapes = []; for (const it of t.items) if (!it.gone) this.shape(t, it); } else if (!on && t.shapes) { for (const s of t.shapes) removeShape(s); t.shapes = null; for (const it of t.items) it.sh = null; }
  }
  shape(t, it) {
    const S = SP[it.sp], { x, y, z, s, yaw } = it, c = Math.cos(yaw), n = Math.sin(yaw), L = [], md = { item: it, tile: t, layer: this }; if (!S.col) return; const at = (o, u, w = 0) => { const a = Math.sin(it.lean), b = Math.cos(it.lean), X = o * b + u * a, Y = u * b - o * a; return [x + (X * c + w * n) * s, y + Y * s, z + (-X * n + w * c) * s]; };
    if (S.col === 'blade') { let p = at(0, 0); const w = 0.052 * s * 0.42; for (const t2 of [0.28, 0.55, 0.8, 0.97]) { const q = at(...bladeCurve(S.v, t2)); L.push(capsule(p, q, Math.max(0.5, w * (1.05 - t2 * 0.45)), Math.max(0.4, w * (0.8 - t2 * 0.5)), md)); p = q; } }
    else if (S.col === 'flower' || S.col === 'stem') { let p = at(0, 0); for (const t2 of [0.5, 0.94]) { const k = stemC(t2), q = at(k[0], k[1], k[2]); L.push(capsule(p, q, Math.max(0.45, s * 0.014), Math.max(0.4, s * 0.011), md)); p = q; } if (S.hr) L.push(ellipsoid(p[0], p[1] + s * 0.01, p[2], s * S.hr * 0.9, s * 0.035, s * S.hr * 0.9, 0, md)); }
    else if (S.col === 'rock' || S.col === 'peb') { if (s > 0.8) L.push(ellipsoid(x, y, z, s * 0.93, s * 0.72, s * 0.93, 0, md)); }
    else if (S.col === 'shroom') { const q = S.prof === 0 ? [0.42, 0.8, 0.17] : S.prof === 1 ? [0.31, 0.74, 0.25] : [0.55, 0.86, 0.075]; L.push(capsule(at(0, 0), at(0, 0.66), s * 0.1, s * 0.08, md)); const p = at(0, q[1]); L.push(ellipsoid(p[0], p[1], p[2], s * q[0], s * q[2], s * q[0], 0, { ...md, bounce: 1 })); }
    else if (S.col === 'twig') L.push(capsule(at(-0.5, 0.02), at(0.5, 0.02), s * 0.026, s * 0.016, md)); else if (S.col === 'pump') L.push(ellipsoid(x, y + s * 0.37, z, s * 0.52, s * 0.38, s * 0.52, 0, md)); else if (S.col === 'cab') L.push(ellipsoid(x, y + s * 0.32, z, s * 0.5, s * 0.34, s * 0.5, 0, md)); if (it.sp === 'tomato') for (let i = 0; i < 6; i++) { const a = i * 2.1, p = at(Math.cos(a) * 0.16, 0.25 + i * 0.1, Math.sin(a) * 0.16); L.push(ellipsoid(p[0], p[1], p[2], s * 0.095, s * 0.082, s * 0.095, 0, md)); }
    it.sh = L; for (const a of L) t.shapes.push(addShape(a));
  }
  remove(it, t) { it.gone = true; if (it.m) { it.m.setMatrixAt(it.i, M.makeScale(0, 0, 0)); it.m.instanceMatrix.needsUpdate = true; } if (it.sh) for (const s of it.sh) removeShape(s); }
  dead() { return false; }
  update(c, budget) {
    const s = this.size, R0 = this.rad, tx = Math.floor(c.x / s), tz = Math.floor(c.z / s), k = Math.ceil(R0 / s);
    if (tx !== this.ox || tz !== this.oz || this.re) { this.ox = tx; this.oz = tz; this.re = false; this.q.length = 0; for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) { const X = tx + i, Z = tz + j, d = hyp((X + 0.5) * s - c.x, (Z + 0.5) * s - c.z); if (d < R0 + s * 0.7 && !this.tiles.has(X + ',' + Z)) this.q.push([d, X, Z]); } this.q.sort((a, b) => b[0] - a[0]);
      for (const [key, t] of this.tiles) { const d = hyp((t.tx + 0.5) * s - c.x, (t.tz + 0.5) * s - c.z); t.d = d; if (d > R0 + s * 1.7) { this.shapes(t, false); for (const m of t.meshes) { this.scene.remove(m); m.dispose(); } this.tiles.delete(key); } } }
    const t0 = performance.now(); while (this.q.length && performance.now() - t0 < budget) { const [d, X, Z] = this.q.pop(), t = this.gen(X, Z); t.d = d; this.tiles.set(X + ',' + Z, t); this.mesh(t, this.lod && d > this.lod ? 1 : 0); }
    if (this.lod || this.col) for (const t of this.tiles.values()) { const d = hyp((t.tx + 0.5) * s - c.x, (t.tz + 0.5) * s - c.z); if (this.col) { if (!t.shapes && d < this.col) this.shapes(t, true); else if (t.shapes && d > this.col * 1.3) this.shapes(t, false); } if (this.lod) { const want = d > this.lod * (t.lod ? 0.92 : 1.08) ? 1 : 0; if (want !== t.lod && performance.now() - t0 < budget * 2) this.mesh(t, want); } }
  }
}
export class Scatter {
  constructor(world, Q) {
    const scene = this.root = new THREE.Group(); world.add(scene); this.removed = new Map(); this.big = new Layer(scene, 'g', 128, 620, 104, giant, 230); this.mid = new Layer(scene, 'm', 64, 215, 267, mid, 70); this.carpet = new Layer(scene, 'c', 16, 60, 1, null, 0); this.big.col = 190; this.mid.col = 90; this.layers = [this.big, this.mid, this.carpet]; for (const l of this.layers) l.dead = (id) => this.removed.has(id);
    this.carpet.gen = (tx, tz) => this.genCarpet(tx, tz); this.setQ(Q);
  }
  show(v) { this.root.visible = v; }
  setQ(Q) { this.Q = Q; this.big.rad = Q.rBig; this.big.lod = Q.lodBig; this.mid.rad = Q.rMid; this.mid.cand = Math.round(267 * Q.dMid); this.mid.lod = Q.lodMid; this.carpet.rad = Q.rCarpet; this.big.shadow = this.mid.shadow = Q.shadow > 0; const f = (m, r) => m.forEach((k) => MAT[k].userData.u.uFadeR.value.set(r * 0.8, r)); f(['blade', 'bloom', 'rock', 'shroom', 'veg'], Q.rBig); f(['mid', 'leafMid', 'tuftMid', 'lawn', 'pebble', 'shroomS', 'twig'], Q.rMid); f(['tuft'], Q.rCarpet); for (const l of this.layers) { for (const t of l.tiles.values()) { l.shapes(t, false); for (const m of t.meshes) { m.parent?.remove(m); m.dispose(); } } l.tiles.clear(); l.re = true; } }
  genCarpet(tx, tz) { // tiny ground cover; heights interpolated from a small grid
    const s = 16, t = new Tile(tx, tz), ox = t.x = tx * s, oz = t.z = tz * s, r = rng(hash2(tx, tz, 991)), n = Math.round(s * s * this.Q.dCarpet), G = 9, st = s / (G - 1), H = new Float32Array(G * G); for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) H[j * G + i] = height(ox + i * st, oz + j * st);
    const e = envAt(ox + 8, oz + 8), flat = e.lawn > 0.5, bare = e.no || blocked(ox + 8, oz + 8, -4) ? 0 : e.hd < 0.98 ? 0.03 : e.spider > 0.4 ? 0.12 : e.farm > 0.5 ? 0.14 : e.mush > 0.4 ? 0.45 : e.tree > 0.4 ? 0.5 : e.trash > 0.5 ? 0.2 : flat ? 0.55 : 1; if (bare) for (let i = 0; i < n; i++) { const u = r() * s, v = r() * s, x = ox + u, z = oz + v, q = r(); if (q > bare) continue; const td = trailDist(x, z); if (td < 6.4 + q * 3.5) continue; const sm = streamAt(x, z); if (sm.d < sm.w + 0.8 + q * 2) continue; if (e.pd < 30 && hyp(x - POND.x, z - POND.z) < pondR(x, z) + 1.5) continue; const gi = Math.min(G - 2, u / st | 0), gj = Math.min(G - 2, v / st | 0), fu = u / st - gi, fv = v / st - gj, k = gj * G + gi; const y = lerp(lerp(H[k], H[k + 1], fu), lerp(H[k + G], H[k + G + 1], fu), fv); const cl = 0.75 + n2(x * 0.16, z * 0.16) * 0.55; t.items.push({ sp: i & 1 ? 'tuft' : 'tuft2', x, y: y - 0.08, z, s: (0.55 + r() * 0.95) * cl, yaw: r() * TAU, lean: (r() - 0.5) * 0.3 }); }
    return t;
  }
  update(c, ms) { this.big.update(c, ms); this.mid.update(c, ms); this.carpet.update(c, ms * 0.7); }
  settle(c) { for (const l of this.layers) { l.update(c, 1e6); } }
  get pending() { return this.big.q.length + this.mid.q.length; }
}
