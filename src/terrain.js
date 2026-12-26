// Streaming quadtree terrain plus lazily meshed caves. Nothing is ever "loaded" as a level.
import * as THREE from 'three';
import { height, surface, waterAt, X } from './layout.js';
import { cave, hasCave, prims, hitZone } from './caves.js';
import { toon } from './materials.js';
import { sdfGeo } from './geo.js';

const N = 48, V = N + 1, ROOT = 3072, MIN = 48;
const grid = (Q) => {
  const a = [], at = (x, z) => z * V + x;
  for (let z = 0; z < N; z += Q) for (let x = 0; x < N; x += Q) { const a0 = at(x, z), b = at(x + Q, z), c = at(x, z + Q), d = at(x + Q, z + Q); if (((x + z) / Q) & 1) a.push(a0, c, b, b, c, d); else a.push(a0, c, d, a0, d, b); }
  const S = V * V, ring = []; for (let i = 0; i < N; i++) ring.push(at(i, 0)); for (let i = 0; i < N; i++) ring.push(at(N, i)); for (let i = N; i > 0; i--) ring.push(at(i, N)); for (let i = N; i > 0; i--) ring.push(at(0, i));
  for (let i = 0; i < ring.length; i += Q) { const j = (i + Q) % ring.length; a.push(ring[i], ring[j], S + i, ring[j], S + j, S + i); }
  IDX_RING = ring; return new THREE.BufferAttribute(new Uint16Array(a), 1);
}, IDX = grid(1), IDX2 = grid(2), IDX3 = grid(4);
var IDX_RING;
const B = V + 2, W = new Float32Array(8);

export class Terrain {
  constructor(scene, Q) {
    this.scene = scene; this.Q = Q; this.nodes = new Map(); this.queue = []; this.group = new THREE.Group(); scene.add(this.group);
    this.mat = toon({ kind: 'ground', trans: 0.5, rim: 0.12, spec: 0.7, gloss: 30, bump: 1, dapple: 1, nouv: 1 });
    this.matFar = toon({ kind: 'ground', trans: 0.5, rim: 0.12, spec: 0.3, gloss: 30, bump: 1, dapple: 1, nouv: 1 }); this.matFar.userData.u.uHoleOn.value = 0;
    this.caveMat = toon({ kind: 'cavewall', rim: 0.3, spec: 0.35, gloss: 26, nouv: 1, snow: false });
    this.caves = new Map(); this.caveKeys = new Map(); this.caveGroup = new THREE.Group(); scene.add(this.caveGroup); this.vis = []; this.tick = 0; this.under = false; this.pending = 0;
    this.ck = 48; for (const p of prims) this.claim(p);
  }
  // --- surface --------------------------------------------------------------
  // A node is built a few rows at a time, so walking never waits for the ground.
  begin(nd) { const tot = V * V + N * 4; return { nd, r: 0, H: new Float32Array(B * B), pos: new Float32Array(tot * 3), nor: new Float32Array(tot * 3), w1: new Uint8Array(tot * 4), w2: new Uint8Array(tot * 4), wx: new Uint8Array(tot * 4), pv: new Uint8Array(tot * 4), hole: new Float32Array(tot).fill(9), wat: new Float32Array(tot).fill(-9), lo: 1e9, hi: -1e9 }; }
  work(q, until) {
    const { nd, H, pos, nor, w1, w2, wx, pv, hole, wat } = q, { x, z, s } = nd, st = s / N, fine = st <= 4;
    while (q.r < B) { const j = q.r - 1; let k = q.r * B; for (let i = -1; i <= V; i++) H[k++] = height(x + i * st, z + j * st); q.r++; if (performance.now() > until) return false; }
    while (q.r < B + V) {
      const j = q.r - B; let k = j * V;
      for (let i = 0; i < V; i++, k++) {
        const b = (j + 1) * B + i + 1, h = H[b], px = x + i * st, pz = z + j * st; let nx = H[b - 1] - H[b + 1], nz = H[b - B] - H[b + B], ny = 2 * st; const l = Math.sqrt(nx * nx + ny * ny + nz * nz); nx /= l; ny /= l; nz /= l;
        pos[k * 3] = i * st; pos[k * 3 + 1] = h; pos[k * 3 + 2] = j * st; nor[k * 3] = nx; nor[k * 3 + 1] = ny; nor[k * 3 + 2] = nz; if (h < q.lo) q.lo = h; if (h > q.hi) q.hi = h;
        surface(px, pz, h, ny, W); for (let c = 0; c < 4; c++) { w1[k * 4 + c] = Math.max(0, Math.min(255, W[c] * 255)); w2[k * 4 + c] = Math.max(0, Math.min(255, W[c + 4] * 255)); wx[k * 4 + c] = X[c] * 255; } pv[k * 4] = X[4] * 255;
        if (fine && hasCave(px, h, pz)) hole[k] = cave(px, h - 0.3, pz);
        const wl = waterAt(px, pz); wat[k] = wl > -1e8 ? wl - h : -9;
      }
      q.r++; if (performance.now() > until) return false;
    }
    this.finish(q, st, fine); return true;
  }
  finish(q, st, fine) {
    const { nd, pos, nor, w1, w2, wx, pv, hole, wat, lo, hi } = q, { x, z, s } = nd;
    // skirts hide the seams between neighbouring detail levels
    for (let i = 0; i < IDX_RING.length; i++) { const a = IDX_RING[i], c = V * V + i; pos[c * 3] = pos[a * 3]; pos[c * 3 + 1] = pos[a * 3 + 1] - st * 1.6 - 1; pos[c * 3 + 2] = pos[a * 3 + 2]; for (let q = 0; q < 3; q++) nor[c * 3 + q] = nor[a * 3 + q]; for (let q = 0; q < 4; q++) { w1[c * 4 + q] = w1[a * 4 + q]; w2[c * 4 + q] = w2[a * 4 + q]; wx[c * 4 + q] = wx[a * 4 + q]; } pv[c * 4] = pv[a * 4]; hole[c] = hole[a]; wat[c] = wat[a]; }
    const g = new THREE.BufferGeometry(); g.setIndex(s >= 3072 ? IDX3 : s >= 768 ? IDX2 : IDX); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aW1', new THREE.BufferAttribute(w1, 4, true)); g.setAttribute('aW2', new THREE.BufferAttribute(w2, 4, true)); g.setAttribute('aX', new THREE.BufferAttribute(wx, 4, true)); g.setAttribute('aPv', new THREE.BufferAttribute(pv, 4, true)); g.setAttribute('aHole', new THREE.BufferAttribute(hole, 1)); g.setAttribute('aWater', new THREE.BufferAttribute(wat, 1));
    g.boundingBox = new THREE.Box3(new THREE.Vector3(0, lo, 0), new THREE.Vector3(s, hi, s)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(s / 2, (lo + hi) / 2, s / 2), Math.hypot(s * 0.71, (hi - lo) / 2 + st * 2));
    nd.mesh = new THREE.Mesh(g, fine ? this.mat : this.matFar); nd.mesh.renderOrder = 2; nd.mesh.position.set(x, 0, z); nd.mesh.receiveShadow = true; nd.mesh.castShadow = s <= 192; nd.mesh.matrixAutoUpdate = false; nd.mesh.updateMatrix(); nd.mesh.visible = false; nd.mesh.renderOrder = 2; this.group.add(nd.mesh);
    nd.lo = lo; nd.hi = hi;
  }
  build(nd) { this.work(this.begin(nd), Infinity); }
  node(x, z, s) { const k = `${x},${z},${s}`; let n = this.nodes.get(k); if (!n) this.nodes.set(k, n = { k, x, z, s, lo: -20, hi: 60 }); n.t = this.tick; return n; }
  visit(n, c) {
    const dx = Math.max(n.x - c.x, 0, c.x - n.x - n.s), dz = Math.max(n.z - c.z, 0, c.z - n.z - n.s), dy = Math.max(0, c.y - n.hi, n.lo - c.y) * 0.7, d = Math.hypot(dx, dy, dz);
    if (n.s > MIN && d < n.s * this.Q.terrainK) {
      const h = n.s / 2, ch = [this.node(n.x, n.z, h), this.node(n.x + h, n.z, h), this.node(n.x, n.z + h, h), this.node(n.x + h, n.z + h, h)]; let ok = true;
      for (const q of ch) if (!q.mesh) { ok = false; this.queue.push(q); q.pri = d + n.s * 0.1; }
      if (ok) { for (const q of ch) this.visit(q, c); return; }
    }
    if (n.mesh) this.vis.push(n);
  }
  select(c) {
    this.tick++; this.queue.length = 0; for (const n of this.vis) n.mesh.visible = false; this.vis.length = 0;
    const X = Math.floor(c.x / ROOT), Z = Math.floor(c.z / ROOT);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const n = this.node((X + i) * ROOT, (Z + j) * ROOT, ROOT); if (!n.mesh) { n.pri = -1; this.queue.push(n); } else this.visit(n, c); }
    for (const n of this.vis) n.mesh.visible = true;
    if (this.tick % 40 === 0) for (const [k, n] of this.nodes) if (this.tick - n.t > 60) { if (n.mesh) { this.group.remove(n.mesh); n.mesh.geometry.dispose(); } this.nodes.delete(k); }
  }
  // --- caves ----------------------------------------------------------------
  claim(p) { const C = this.ck, e = 4; for (let x = Math.floor((p.min[0] - e) / C); x <= Math.floor((p.max[0] + e) / C); x++) for (let y = Math.floor((p.min[1] - e) / C); y <= Math.floor((p.max[1] + e) / C); y++) for (let z = Math.floor((p.min[2] - e) / C); z <= Math.floor((p.max[2] + e) / C); z++) { const k = `${x},${y},${z}`; let q = this.caveKeys.get(k); if (!q) this.caveKeys.set(k, q = { k, x, y, z, state: 0, dug: false }); if (p.t === 2) { q.dug = true; q.state = 0; } } }
  buildCave(q) {
    const C = this.ck, ox = q.x * C, oy = q.y * C, oz = q.z * C, cx = ox + C / 2, cy = oy + C / 2, cz = oz + C / 2; q.state = 1;
    if (q.mesh) { this.caveGroup.remove(q.mesh); q.mesh.geometry.dispose(); q.mesh = null; }
    if (!q.dug && Math.abs(cave(cx, cy, cz)) > C * 0.95) return;
    const cell = q.dug ? 1.6 : 3; const hh = cy > -70 ? height(cx, cz) : 1e9; if (cy - C / 2 > hh + 30 && hh < 1e8) return;
    // step one cell past the border so neighbouring chunks weld
    const g = sdfGeo((x, y, z) => -cave(x + ox, y + oy, z + oz), [0, 0, 0], [C + cell, C + cell, C + cell], cell, { eps: 1.2 }); if (!g) return;
    const p = g.attributes.position, n = p.count, ab = new Float32Array(n), zo = new Uint8Array(n * 3);
    for (let i = 0; i < n; i++) { const x = p.getX(i) + ox, y = p.getY(i) + oy, z = p.getZ(i) + oz; ab[i] = y > -80 ? y - height(x, z) : -60; cave(x, y, z); const Z = hitZone; if (Z === 'caves') zo[i * 3] = 255; else if (Z === 'spider') zo[i * 3 + 1] = 255; else if (Z === 'sewer') zo[i * 3 + 2] = 255; }
    g.setAttribute('aAbove', new THREE.BufferAttribute(ab, 1)); g.setAttribute('aZone', new THREE.BufferAttribute(zo, 3, true)); g.computeBoundingSphere();
    q.mesh = new THREE.Mesh(g, this.caveMat); q.mesh.position.set(ox, oy, oz); q.mesh.receiveShadow = true; this.caveGroup.add(q.mesh);
  }
  updateCaves(c, budget) {
    const R = this.under ? this.Q.caveR : 170, C = this.ck; let best = null, bd = 1e9; this.cavePending = 0;
    for (const q of this.caveKeys.values()) {
      const d = Math.hypot((q.x + 0.5) * C - c.x, (q.y + 0.5) * C - c.y, (q.z + 0.5) * C - c.z);
      if (d < R) { if (!q.state) { this.cavePending++; if (d < bd) { bd = d; best = q; } } if (q.mesh) q.mesh.visible = true; }
      else if (q.mesh) { q.mesh.visible = d < R * 1.3; if (d > R * 2.2) { this.caveGroup.remove(q.mesh); q.mesh.geometry.dispose(); q.mesh = null; q.state = 0; } }
    }
    if (best) { this.buildCave(best); return true; } return false;
  }
  dug(p) { this.claim(p); const C = this.ck; for (const q of this.caveKeys.values()) if (q.dug && !q.state) this.buildCave(q); for (const n of this.nodes.values()) if (n.mesh && n.s <= 192 && p.max[0] > n.x - 2 && p.min[0] < n.x + n.s + 2 && p.max[2] > n.z - 2 && p.min[2] < n.z + n.s + 2) this.pierce(n, p); }
  pierce(n, p) { const g = n.mesh.geometry, P = g.attributes.position.array, H = g.attributes.aHole; for (let k = 0; k < H.count; k++) { const x = P[k * 3] + n.x, z = P[k * 3 + 2] + n.z; if (x < p.min[0] - 6 || x > p.max[0] + 6 || z < p.min[2] - 6 || z > p.max[2] + 6) continue; const h = height(x, z); if (hasCave(x, h, z)) H.array[k] = cave(x, h - 0.3, z); } H.needsUpdate = true; } // open a freshly dug hole
  update(cam, ms) {
    this.select(cam); const t = performance.now(), until = t + ms; if (this.job && !this.nodes.has(this.job.nd.k)) this.job = null;
    if (!this.job && this.queue.length > 1) this.queue.sort((a, b) => a.pri - b.pri); let i = 0;
    while (performance.now() < until) { if (!this.job) { while (i < this.queue.length && this.queue[i].mesh) i++; if (i >= this.queue.length) break; this.job = this.begin(this.queue[i++]); } if (!this.work(this.job, until)) break; this.job = null; }
    if (performance.now() < until) this.updateCaves(cam, ms); this.pending = this.queue.length;
  }
  settle(cam, prog) { const u = this.under; if (cam.y < height(cam.x, cam.z) - 20) this.under = true; for (let i = 0; i < 40; i++) { this.select(cam); if (!this.queue.length) break; for (const n of this.queue) if (!n.mesh) this.build(n); } let c = 0; while (this.updateCaves(cam) && c++ < 500); this.under = u; }
}
