// Building block by block: cubes go on the same grid the world breaks on, from grass bales up to crystal.
// Each 16-cube chunk is one picture with every hidden face left out, so a big house costs a couple of draws.
import * as THREE from 'three';
import { G, emit, sfx, toast } from './g.js';
import { toon } from './materials.js';
import { glassMat } from './fx.js';
import { BLOCKS, ITEMS } from './items.js';
import { height } from './layout.js';
import { B, FOOT, bkey, cubes, occ, setCube, doorBox, dist, normal, hitShape, hitTerrain } from './physics.js';

const MAX = 12000, clear = (t) => BLOCKS[t].id === 'b_glass', door = (t) => BLOCKS[t].id === 'b_door', glow = (t) => BLOCKS[t].id === 'b_glow', N = new THREE.Vector3();
const SIDE = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((n) => { const a = n.findIndex((v) => v), u = a === 0 ? [0, 0, 1] : [1, 0, 0], v = a === 1 ? [0, 0, 1] : [0, 1, 0], s = n[a], cr = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; return { n, a, u, v, s, flip: cr[a] * s < 0 }; });
const solid = (o) => (o & 1) && !(o & 8);

export class Cubes {
  constructor(scene, fx) {
    this.scene = scene; this.fxs = fx; this.chunks = new Map(); this.dirty = new Set(); this.mat = toon({ kind: 'cube', ao: 1, dapple: 1, spec: 0.22, rim: 0.12 }); this.pane = glassMat('#ffb648', 0.34); this.q = { x: 0, y: 0, z: 0, ok: false, why: '', lift: null };
    this.ghost = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), G.build.ghostM); this.ghost.visible = false; this.ghost.renderOrder = 9; this.ghost.scale.setScalar(B * 1.012); fx.add(this.ghost); this.gm = this.ghost.material;
  }
  // --- where the next block goes ----------------------------------------------------------------
  // o, d: the aim ray. t: how far it got before touching something, or null.
  spot(o, d, t) {
    const pl = G.pl, p = pl.p, q = this.q; q.ok = false; q.why = ''; q.lift = null; const fx = Math.floor(p.x / B), fy = Math.floor((p.y + 0.3) / B), fz = Math.floor(p.z / B);
    if (d.y < -0.86) { q.x = fx; q.y = fy; q.z = fz; } // looking straight down: build a pillar under your own feet
    else if (t === null) { // looking out over an edge: carry on from the block underfoot
      if (pl.state !== 'ground' || d.y > 0.45) return null; const y = Math.floor((p.y - 0.25) / B), a = Math.abs(d.x) > Math.abs(d.z), sx = a ? Math.sign(d.x) : 0, sz = a ? 0 : Math.sign(d.z); let k = 1; if (!(occ(fx, y, fz) & 1)) return null; while (k < 4 && occ(fx + sx * k, y, fz + sz * k)) k++; q.x = fx + sx * k; q.y = y; q.z = fz + sz * k; if (k > 3 || dist((q.x + 0.5) * B, (q.y + 0.5) * B, (q.z + 0.5) * B) < 0.3) return null;
    } else {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; dist(x, y, z); const s = hitTerrain ? null : hitShape;
      if (s?.pb) { let m = -1e9, ax = 1; for (const [i, k, c] of [[0, 'x', s.x], [1, 'y', s.y], [2, 'z', s.z]]) { if (Math.abs(d[k]) < 1e-5) continue; const e = ((d[k] > 0 ? c * B : c * B + B) - o[k]) / d[k]; if (e > m) { m = e; ax = i; } } q.x = s.x; q.y = s.y; q.z = s.z; const k = 'xyz'[ax]; q[k] -= Math.sign(d[k]); }
      else if (hitTerrain) { normal(x, y + 0.05, z, N, 0.4); if (N.y > 0.45) { q.x = Math.floor(x / B); q.z = Math.floor(z / B); q.y = Math.floor((y + 0.02) / B); if ((q.y + 1) * B - y < 0.5) q.y++; } else { q.x = Math.floor((x + N.x * 0.4) / B); q.y = Math.floor((y + N.y * 0.4) / B); q.z = Math.floor((z + N.z * 0.4) / B); } }
      else { const X = x - d.x * 0.14, Y = y - d.y * 0.14, Z = z - d.z * 0.14; q.x = Math.floor(X / B); q.y = Math.floor(Y / B); q.z = Math.floor(Z / B); }
    }
    const cx = (q.x + 0.5) * B, cy = (q.y + 0.5) * B, cz = (q.z + 0.5) * B, top = (q.y + 1) * B; if (Math.hypot(cx - p.x, cy - p.y - 1, cz - p.z) > 10.5) return null; if (occ(q.x, q.y, q.z)) { q.why = 'There is a block here already'; return q; } if (cubes.size >= MAX) { q.why = 'This world cannot hold any more blocks'; return q; }
    if (Math.abs(p.x - cx) < 1.12 && Math.abs(p.z - cz) < 1.12 && p.y < top - 0.06 && p.y + 1.6 > q.y * B) { const own = q.x === fx && q.z === fz; if (own && q.y === fy && d.y < -0.4 && !occ(fx, fy + 1, fz) && dist(p.x, top + 1.1, p.z) > 0.45) q.lift = top; else if (own || p.y > q.y * B + 0.6) { q.why = 'You are standing there'; return q; } }
    const w = G.van; if (w && Math.hypot(w.p.x - cx, w.p.y - cy, w.p.z - cz) < 4.2) { q.why = 'The van is in the way'; return q; } q.ok = true; return q;
  }
  show(q) { const g = this.ghost; g.visible = !!q; if (!q) return; g.position.set((q.x + 0.5) * B, (q.y + 0.5) * B, (q.z + 0.5) * B); this.gm.uniforms.uOK.value = q.ok ? 1 : 0; }
  put(q, d) { // one block out of your bag and into the world
    const id = G.inv.held(), t = ITEMS[id]?.cube; if (!t || (!G.creative && !G.inv.take(id))) return null; const c = this.add(q.x, q.y, q.z, t, { r: Math.abs(d.x) > Math.abs(d.z) ? 1 : 0 }), p = G.pl; if (q.lift !== null) { const x = (q.x + 0.5) * B, z = (q.z + 0.5) * B; p.p.x = x + Math.max(-0.5, Math.min(0.5, p.p.x - x)); p.p.z = z + Math.max(-0.5, Math.min(0.5, p.p.z - z)); p.p.y = q.lift + 0.02; p.v.y = 0; p.state = 'ground'; p.fall = 0; } p.atk = 1; p.atkSpd = 3.6;
    const S = BLOCKS[t]; sfx('lay', { v: 1 }); sfx(S.snd, { v: 0.35 }); G.fx.emit((q.x + 0.5) * B, q.y * B + 0.2, (q.z + 0.5) * B, { n: 8, color: S.c, size: 0.24, speed: 3, up: 1.4, g: 9, spread: 1.4, alpha: 0.7 }); emit('laid', t); return c;
  }
  // --- the blocks themselves ---------------------------------------------------------------------
  code(c) { let k = door(c.t) ? 2 : clear(c.t) ? 9 : 1; if (k !== 2 && !(occ(c.x, c.y - 1, c.z) & 1)) { const y = c.y * B; for (let i = 0; i < 5; i++) { const h = height(c.x * B + (i & 1 ? B : i ? 0 : 1), c.z * B + (i & 2 ? B : i ? 0 : 1)); if (h < y - 0.03 && h > y - FOOT - 0.4) { k |= 4; break; } } } return k; }
  add(x, y, z, t, o = {}) {
    const c = { pb: 1, x, y, z, t, r: o.r || 0, open: o.open || 0, bounce: BLOCKS[t].bounce, step: BLOCKS[t].step, nogrip: door(t) ? 1 : 0 }; setCube(c, this.code(c)); if (glow(t)) { c.lt = { x: (x + 0.5) * B, y: (y + 0.5) * B, z: (z + 0.5) * B, r: 19, c: [2.3, 1.45, 0.6], night: 0, prio: 5 }; G.lamps.push(c.lt); } const up = cubes.get(bkey(x, y + 1, z)); if (up) setCube(up, this.code(up)); this.touch(x, y, z); if (!o.quiet) for (const L of G.sct?.layers || []) L.clear(x * B, y * B, z * B, B); return c;
  }
  drop(c) { setCube(c, 0); if (c.lt) G.lamps.splice(G.lamps.indexOf(c.lt), 1); const up = cubes.get(bkey(c.x, c.y + 1, c.z)); if (up) setCube(up, this.code(up)); this.touch(c.x, c.y, c.z); c.gone = 1; }
  take(c, give = 1) { if (c.gone) return; this.drop(c); this.dust(c, 20); sfx('break'); if (give && !G.creative) G.inv.add(BLOCKS[c.t].id, 1); emit('block', 'built'); }
  dust(c, n) { G.fx.emit((c.x + 0.5) * B, (c.y + 0.5) * B, (c.z + 0.5) * B, { n, color: BLOCKS[c.t].c, size: 0.22, speed: 4, up: 3, g: 16, spread: 0.9, life: 0.7 }); }
  swap(c, id) { // a better block straight into the same place
    const t = ITEMS[id]?.cube; if (!t || t === c.t || (!G.creative && !G.inv.take(id))) return; const old = BLOCKS[c.t], o = { r: c.r, quiet: 1 }; this.dust(c, 10); this.drop(c); this.add(c.x, c.y, c.z, t, o); if (!G.creative) G.inv.add(old.id, 1, true); sfx('lay'); sfx(BLOCKS[t].snd, { v: 0.5 }); G.pl.atk = 1; G.pl.atkSpd = 3; emit('laid', t); emit('better', t);
  }
  turn(c) { const o = c.open ? 0 : 1; for (const s of [1, -1]) for (let y = c.y + (s < 0 ? -1 : 0); occ(c.x, y, c.z) & 2; y += s) { const q = cubes.get(bkey(c.x, y, c.z)); q.open = o; this.touch(q.x, q.y, q.z); } sfx('door'); } // doors stacked on each other swing as one
  nearDoor(p) { let b = null, m = 2.9; for (let a = -1; a < 2; a++) for (let e = 0; e < 2; e++) for (let k = -1; k < 2; k++) { const X = Math.floor(p.x / B) + a, Y = Math.floor((p.y + 0.2) / B) + e, Z = Math.floor(p.z / B) + k; if (occ(X, Y, Z) & 2) { const d = Math.hypot((X + 0.5) * B - p.x, (Y + 0.5) * B - p.y - 0.8, (Z + 0.5) * B - p.z); if (d < m) { m = d; b = cubes.get(bkey(X, Y, Z)); } } } return b; }
  // --- things that would like them gone ------------------------------------------------------------
  between(x, y, z, X, Y, Z) { if (!cubes.size) return null; const l = Math.hypot(X - x, Y - y, Z - z), n = Math.ceil(l / 0.45); for (let i = 1; i < n; i++) { const k = i / n, a = Math.floor((x + (X - x) * k) / B), b = Math.floor((y + (Y - y) * k) / B), c = Math.floor((z + (Z - z) * k) / B), o = occ(a, b, c); if (!o) continue; const q = cubes.get(bkey(a, b, c)); if (o & 1 || !q.open) return q; } return null; }
  bite(c, k, who) { const S = BLOCKS[c.t]; sfx(S.snd, { v: 0.6, at: who }); this.dust(c, 5); if (S.tough > 2) { sfx('clack', { v: 0.6, at: who }); return; } c.hp = (c.hp ?? S.hp) - k; if (c.hp <= 0) { this.drop(c); this.dust(c, 18); sfx('break'); if (!this.told) { this.told = 1; toast('A bug bit through your wall. Stronger blocks hold longer'); } } }
  blast(x, y, z, R) { const r = Math.ceil(R / B), a = Math.floor(x / B), b = Math.floor(y / B), c = Math.floor(z / B), got = {}; let n = 0; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) { if (!occ(a + i, b + j, c + k)) continue; const q = cubes.get(bkey(a + i, b + j, c + k)), S = BLOCKS[q.t], d = Math.hypot((q.x + 0.5) * B - x, (q.y + 0.5) * B - y, (q.z + 0.5) * B - z); if (d > [R, R * 0.66, R * 0.36, -1][S.tough]) continue; this.drop(q); if (n++ % 3 === 0) this.dust(q, 7); if (Math.random() < 0.5) got[S.id] = (got[S.id] || 0) + 1; } for (const k in got) G.inv.add(k, got[k]); return n; }
  // --- pictures ------------------------------------------------------------------------------------
  touch(x, y, z) { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const X = (x + a) >> 4, Y = (y + b) >> 4, Z = (z + c) >> 4, k = X + ',' + Y + ',' + Z; let h = this.chunks.get(k); if (!h) { if (a || b || c) continue; this.chunks.set(k, h = { X, Y, Z, m: null, g: null }); } this.dirty.add(h); } }
  flush() { if (!this.dirty.size) return; for (const h of this.dirty) this.mesh(h); this.dirty.clear(); }
  mesh(h) {
    for (const [k, S] of [['m', this.scene], ['g', this.fxs]]) if (h[k]) { S.remove(h[k]); h[k].geometry.dispose(); h[k] = null; }
    const P = [], O = [], T = [], A = [], X = [], gp = [], gn = [], gx = []; const sh = [0.42, 0.66, 0.84, 1];
    const quad = (q, n, uv, ao, flip) => { const b = P.length / 3; for (let i = 0; i < 4; i++) { P.push(...q[i]); O.push(...n); T.push(...uv[i]); A.push(ao[i]); } const f = ao[0] + ao[2] < ao[1] + ao[3] ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3]; if (flip) f.reverse(); for (const i of f) X.push(b + i); };
    const IJ = [[0, 0], [1, 0], [1, 1], [0, 1]], one = [1, 1, 1, 1];
    for (let j = 0; j < 16; j++) for (let k = 0; k < 16; k++) for (let i = 0; i < 16; i++) {
      const x = h.X * 16 + i, y = h.Y * 16 + j, z = h.Z * 16 + k, o = occ(x, y, z); if (!o) continue; const c = cubes.get(bkey(x, y, z)), sd = Math.abs(x * 7 + y * 13 + z * 5) & 15, U = (t, u, v) => [t * 2 + u, sd * 4 + 1 + v];
      if (o & 2) { const D = doorBox(c); for (const S of SIDE) { const q = IJ.map(([a, b]) => [0, 1, 2].map((e) => D[e] + D[e + 3] * (S.a === e ? S.s : S.u[e] ? a * 2 - 1 : b * 2 - 1))); quad(q, S.n, IJ.map(([a, b]) => U(11, S.a === 1 || D[S.u[0] ? 3 : 5] < 0.3 ? 0.03 + a * 0.05 : a, S.a === 1 ? 0.5 : b)), one, S.flip); } continue; }
      for (const S of SIDE) {
        const no = occ(x + S.n[0], y + S.n[1], z + S.n[2]); if (solid(no) || (o & 8 && no & 8)) continue; const O0 = [x * B, y * B, z * B]; if (S.s > 0) O0[S.a] += B; const at = (u, v, e = 0) => { const q = [0, 1, 2].map((m) => O0[m] + S.u[m] * u * B + S.v[m] * v * B); q[S.a] += e; return q; };
        if (o & 8) { // a window: twig frame with a pane set into it
          const w = 0.13, R = [[[0, 0], [1, 0], [1 - w, w], [w, w]], [[1, 0], [1, 1], [1 - w, 1 - w], [1 - w, w]], [[1, 1], [0, 1], [w, 1 - w], [1 - w, 1 - w]], [[0, 1], [0, 0], [w, w], [w, 1 - w]]]; for (const r of R) { quad(r.map(([a, b]) => at(a, b)), S.n, r.map(([a, b]) => U(9, a, b)), one, S.flip); quad(r.map(([a, b]) => at(a, b, -S.s * 0.02)), S.n.map((v) => -v), r.map(([a, b]) => U(9, a, b)), one, !S.flip); }
          const b = gp.length / 3; for (const [a, e] of IJ) { gp.push(...at(w * 0.9 + a * (1 - w * 1.8), w * 0.9 + e * (1 - w * 1.8), -S.s * 0.06)); gn.push(...S.n); } gx.push(...(S.flip ? [b + 2, b + 1, b, b + 3, b + 2, b] : [b, b + 1, b + 2, b, b + 2, b + 3])); continue;
        }
        const f = o & 4 && S.a !== 1 && !(occ(x, y - 1, z) & 1) ? -FOOT / B : 0, ao = IJ.map(([a, b]) => { const u = a * 2 - 1, v = b * 2 - 1, X0 = x + S.n[0], Y0 = y + S.n[1], Z0 = z + S.n[2], s1 = solid(occ(X0 + S.u[0] * u, Y0 + S.u[1] * u, Z0 + S.u[2] * u)) ? 1 : 0, s2 = solid(occ(X0 + S.v[0] * v, Y0 + S.v[1] * v, Z0 + S.v[2] * v)) ? 1 : 0, s3 = solid(occ(X0 + S.u[0] * u + S.v[0] * v, Y0 + S.u[1] * u + S.v[1] * v, Z0 + S.u[2] * u + S.v[2] * v)) ? 1 : 0; return sh[s1 && s2 ? 0 : 3 - s1 - s2 - s3] * (f && !b ? 0.6 : 1); });
        quad(IJ.map(([a, b]) => at(a, b || f)), S.n, IJ.map(([a, b]) => U(c.t, a, b || f)), ao, S.flip);
      }
    }
    if (!X.length) { this.chunks.delete(h.X + ',' + h.Y + ',' + h.Z); return; } const g = new THREE.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); F('position', P, 3); F('normal', O, 3); F('uv', T, 2); F('aAO', A, 1); g.setIndex(X); const m = (h.m = new THREE.Mesh(g, this.mat)); m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = true; this.scene.add(m);
    if (gx.length) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(gn, 3)); q.setIndex(gx); const w = (h.g = new THREE.Mesh(q, this.pane)); w.matrixAutoUpdate = false; this.fxs.add(w); }
  }
  save() { const o = []; for (const c of cubes.values()) o.push(c.x, c.y, c.z, c.t + (c.r ? 32 : 0) + (c.open ? 64 : 0)); return o; }
  load(a) { if (!a?.length) return; for (let i = 0; i + 3 < a.length; i += 4) { const k = a[i + 3], t = k & 31; if (BLOCKS[t]) this.add(a[i], a[i + 1], a[i + 2], t, { r: k & 32 ? 1 : 0, open: k & 64 ? 1 : 0, quiet: 1 }); } this.flush(); }
}
