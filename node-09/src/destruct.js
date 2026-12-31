// Breaking the town: pieces take damage, shatter into debris, lose support, and whole
// houses come down when enough of them is gone.
import { THREE, L, W, rr, R, pick, bus, clamp, rng, hex } from './core.js';
import { Geo } from './geo.js';
import { LEAFG, PROPG } from './town.js';
import { worldMaterial, depthMaterial } from './render.js';

const _v = new THREE.Vector3();
export class Destruct {
  constructor(S, fx) {
    this.S = S; this.fx = fx; this.w = S.world; this.town = S.town; this.idx = S.town.geos.map((g, i) => (g ? S.meshes[i].geometry.index : null)); this.orig = this.idx.map(a => a && a.array.slice()); this.soft = S.town.pieces.filter(p => p.brush < 0); this.falling = []; this.piles = []; this.queue = []; this.hot = new Set();
    this.dm = depthMaterial('STATIC'); const g = new Geo(6000), r = rng(12); // generic rubble mound, 10x10 m footprint
    for (let i = 0; i < 230; i++) { const a = r.r(0, 6.283), q = Math.sqrt(r()) * 5.6, h = Math.max(0, 1.35 * (1 - (q / 5.6) ** 1.6)), s = r.r(0.25, 1.05) * (1.2 - q / 9); g.set(r.pick([L.RUBBLE, L.RUBBLE, L.BRICK, L.STUCCO, L.ASHLAR]), r.pick([[1, 0.95, 0.88], [0.95, 0.85, 0.7], [0.9, 0.62, 0.5]])); g.push(Math.cos(a) * q, h * r.r(0.55, 1), Math.sin(a) * q, r.r(0, 6), r.r(-0.6, 0.6), r.r(-0.6, 0.6)).box(0, 0, 0, s, s * r.r(0.3, 0.7), s * r.r(0.5, 1)).pop(); }
    for (let i = 0; i < 16; i++) { g.set(L.WOOD, [0.8, 0.65, 0.5]); g.push(r.r(-4, 4), r.r(0.7, 1.4), r.r(-4, 4), r.r(0, 6), r.r(-0.5, 0.5), r.r(-0.3, 0.3)).box(0, 0, 0, 0.16, 0.18, r.r(1.4, 3.4)).pop(); }
    g.set(L.RUBBLE, [0.9, 0.82, 0.72]); g.lathe([[5.6, 0], [4, 0.75], [2, 1.15], [0.01, 1.25]], 18); this.pile = g.build();
  }
  _hide(k, i0, i1) { const a = this.idx[k]; a.array.fill(0, i0, i1); a.addUpdateRange(i0, i1 - i0); a.needsUpdate = true; }
  hide(p) { for (const [k, i0, i1] of p.rs) this._hide(k, i0, i1); }
  _solid(p, on) { for (const b of p.brushes || [p.brush]) on ? this.w.restore(b) : this.w.remove(b); }
  damage(p, dmg, dir, by) { if (!p || p.id === undefined || !p.alive || p.kind === 'heal' || p.door) return false; p.hp -= dmg; if (p.hp <= 0) { this.break(p, dir, 1, by); return true; } return false; }
  break(p, dir, force = 1, by) {
    if (!p.alive) return; p.alive = false; this.hide(p); this._solid(p, false); this.fx.dec.drop(p.id); this.S.R.dirt(p.c, Math.max(p.w || 1, p.h || 1) * 0.75 + 0.7); const fx = this.fx, c = p.c, d = dir || _v.set(0, 0, 0), tx = p.nz ?? 0, tz = -(p.nx ?? 0), w = p.w || 1, h = p.h || 1, sp = 4.5 * force, D = fx.d;
    const at = () => { const u = rr(-0.5, 0.5) * w, v = rr(-0.5, 0.5) * h; return p.nx || p.nz ? [c.x + tx * u, c.y + v, c.z + tz * u] : [c.x + u * 0.7, c.y + rr(-0.3, 0.3) * Math.min(h, 1.5), c.z + rr(-0.5, 0.5) * w * 0.7]; };
    const put = (k, sx, sy, sz, tint, layer, s = 1) => { const q = at(); D.add(k, ...q, sx, sy, sz, d.x * sp * rr(0.3, 1.4) * s + rr(-2, 2), d.y * sp + rr(0, 4.2) * s, d.z * sp * rr(0.3, 1.4) * s + rr(-2, 2), 9, tint, layer); };
    if (p.kind === 'wall') { const n = p.hp < -900 ? 6 : 13; for (let i = 0; i < n; i++) { const s = rr(0.16, 0.62), m = R(); if (m < 0.42) put(2, s, s * rr(0.7, 1), 0.2, p.tint, p.layer); else put(0, s, s * rr(0.5, 0.9), s * rr(0.5, 0.9), m < 0.75 ? [1, 0.95, 0.88] : [1, 1, 1], m < 0.75 ? L.RUBBLE : L.BRICK); } if (p.win) { for (let i = 0; i < 3; i++) put(1, 0.5, rr(0.4, 1.2), 0.05, [0.35, 0.45, 0.38], L.SHUTTER, 1.4); for (let i = 0; i < 10; i++) { const q = at(); fx.p.add(1, ...q, d.x * sp + rr(-3, 3), rr(0, 4), d.z * sp + rr(-3, 3), rr(0.4, 0.9), 0.02, 0.015, 2.4, 2.7, 3, 1, 12, 0.3); } } fx.dust(c.x, c.y, c.z, 6, w * 0.4, 2.4 * force, 1.7, p.tint, d); }
    else if (p.kind === 'roof') { for (let i = 0; i < 11; i++) put(2, rr(0.18, 0.4), rr(0.3, 0.5), 0.05, [1, 0.85, 0.75], L.ROOF); for (let i = 0; i < 3; i++) put(1, rr(1, 2.2), 0.12, 0.14, [0.8, 0.65, 0.5], L.WOOD, 0.6); fx.dust(c.x, c.y, c.z, 5, w * 0.4, 2, 1.6, [0.7, 0.5, 0.4], d); }
    else if (p.kind === 'floor') { for (let i = 0; i < 6; i++) put(1, rr(0.8, 2), 0.06, 0.2, [0.85, 0.7, 0.55], L.WOOD, 0.5); for (let i = 0; i < 3; i++) put(0, 0.4, 0.2, 0.3, [1, 0.95, 0.88], L.RUBBLE, 0.5); fx.dust(c.x, c.y, c.z, 3, w * 0.4, 1.5, 1.5, p.tint, d); }
    else if (p.kind === 'gas') { fx.after(rr(0.03, 0.12), () => this.explode(c, 5.6, 130, by)); }
    else if (p.kind === 'soft') { if (p.layer === L.LEAF) fx.feather(c.x, c.y, c.z, p.tint, 26); else { fx.feather(c.x, c.y, c.z, p.tint, 14); for (let i = 0; i < 2; i++) put(1, rr(0.4, 0.9), 0.04, 0.05, [0.6, 0.5, 0.4], L.WOOD, 0.5); } }
    else if (p.kind === 'post' || p.kind === 'chimney') { for (let i = 0; i < 6; i++) put(0, rr(0.12, 0.3), rr(0.12, 0.3), rr(0.12, 0.3), p.tint, p.kind === 'post' ? L.PLAIN : L.BRICK); fx.dust(c.x, c.y, c.z, 3, 0.3, 1.5, 0.8, p.tint, d); }
    else { const n = p.kind === 'plank' ? 9 : 10; for (let i = 0; i < n; i++) put(1, rr(0.3, p.kind === 'plank' ? 2.4 : 1), rr(0.07, 0.24), rr(0.04, 0.08), p.kind === 'stall' && i < 4 ? p.tint : [0.72, 0.55, 0.4], p.kind === 'stall' && i < 4 ? L.FABRIC : L.WOOD, 1.2); fx.dust(c.x, c.y, c.z, 3, 0.5, 2, 0.9, [0.7, 0.6, 0.45], d); }
    bus.emit('crack', c, p.kind); if (p.b) { p.b.broken++; p.b.by = by || p.b.by; this.hot.add(p.b); }
  }
  // blast: r metres, power in piece hit points at the centre
  explode(c, r, power, by, o = {}) {
    const p = new THREE.Vector3().copy(c), fx = this.fx; if (!o.quiet) { fx.explosion(p.x, p.y, p.z, r * 0.62); bus.emit('boom', p, r); }
    bus.emit('blast', p, r, o.dmg ?? 85, by, o); const hits = new Set(), k = 4; for (let z = p.z - r; z <= p.z + r + k; z += k) for (let x = p.x - r; x <= p.x + r + k; x += k) { const cx = clamp(Math.floor((x + 112) / 4), 0, 55), cz = clamp(Math.floor((z + 112) / 4), 0, 55); for (const id of this.w.cells[cz * 56 + cx]) { const b = this.w.b[id]; if (b.on && b.ref && b.ref.id !== undefined) hits.add(b.ref); } }
    for (const s of this.soft) if (s.alive && s.c.distanceToSquared(p) < (r + s.w * 0.4) ** 2) hits.add(s);
    for (const q of hits) { const e = Math.max(0, q.c.distanceTo(p) - Math.min(1.6, Math.max(q.w || 1, q.h || 1) * 0.42)); if (e < r) { const f = 1 - e / r; _v.subVectors(q.c, p).normalize(); const d = _v.clone(); d.y += 0.25; q.hp -= power * f * 3.2; if (q.hp <= 0 && !q.door && q.kind !== 'heal') this.queue.push([0.02 + e * 0.012, q, d, 0.7 + f * 1.4, by]); } }
    const h = this.w.trace(p.x, p.y + 0.2, p.z, p.x, p.y - 2.2, p.z); if (h.id >= 0 && !o.nodecal) { const y = p.y + 0.2 - 2.4 * h.t; fx.dec.add(p.x, y, p.z, h.nx, h.ny, h.nz, r * 1.1, 1); fx.dec.add(p.x, y, p.z, h.nx, h.ny, h.nz, r * 1.5, 2); } if (p.y < W.waterY + 1.5 && Math.abs(p.z - W.canalZ) < 6) fx.splash(p.x, p.z, 2);
  }
  // pieces that lost what held them up
  support(B) {
    if (!B.alive) return; const walls = B.pieces.filter(p => p.kind === 'wall' && !p.gable), alive = walls.filter(p => p.alive).length, low = walls.filter(p => p.floor <= 1), lowA = low.filter(p => p.alive).length;
    if (alive < walls.length * 0.62 || lowA < low.length * 0.45) return this.collapse(B); const col = {}; for (const p of walls) col[p.side + '_' + p.bay + '_' + p.floor] = p; const ok = (s, b, f, nb) => (b < 0 || b >= nb ? false : col[s + '_' + b + '_' + f]?.alive);
    for (const p of B.pieces) { if (!p.alive) continue; let gone = false; if (p.kind === 'wall' && p.floor > 0 && !p.gable) gone = !ok(p.side, p.bay, p.floor - 1, p.nb) && !ok(p.side, p.bay - 1, p.floor, p.nb) && !ok(p.side, p.bay + 1, p.floor, p.nb); else if (p.kind === 'roof') { const s = p.side > 0 ? 0 : 2, i = s ? p.nb - 1 - p.bay : p.bay; const w0 = walls.filter(q => q.side === s && q.floor === B.floors - 1), q = w0[Math.min(w0.length - 1, Math.floor(i / p.nb * w0.length))]; gone = q && !q.alive && R() < 0.8; } else if (p.kind === 'chimney' || (p.kind === 'soft' && p.floor)) gone = B.broken > 6 && B.pieces.some(q => q.kind === 'roof' && !q.alive && q.c.distanceToSquared(p.c) < 6); if (gone) this.queue.push([rr(0.1, 0.45), p, new THREE.Vector3(0, -0.6, 0), 0.4]); }
  }
  collapse(B) {
    if (!B.alive) return; B.alive = false; const fx = this.fx, by = {}; for (const p of B.pieces) { if (!p.alive) continue; for (const [k, i0, i1] of p.rs) (by[k] ||= []).push([p, i0, i1]); }
    const grp = new THREE.Group(), sg = new THREE.Group(); grp.position.set(B.x, 0, B.z); for (const k in by) { const a = this.idx[k]; let n = 0; for (const [, i0, i1] of by[k]) n += i1 - i0; const out = new Uint32Array(n); n = 0; for (const [, i0, i1] of by[k]) { out.set(a.array.subarray(i0, i1), n); n += i1 - i0; } const src = this.S.meshes[k].geometry, g = new THREE.BufferGeometry(); for (const n in src.attributes) g.setAttribute(n, src.attributes[n]); g.setIndex(new THREE.BufferAttribute(out, 1)); const m = new THREE.Mesh(g, this.S.meshes[k].material), d = new THREE.Mesh(g, +k >= LEAFG && +k < PROPG ? this.S.leafDm : this.dm); m.frustumCulled = d.frustumCulled = false; m.position.set(-B.x, 0, -B.z); d.position.copy(m.position); grp.add(m); sg.add(d); }
    for (const p of B.pieces) if (p.alive) { p.alive = false; this.w.remove(p.brush); this.hide(p); fx.dec.drop(p.id); }
    this.S.R.scene.add(grp); this.S.R.sDyn.add(sg); const a = R() * 6.28; this.falling.push({ B, grp, sg, t: 0, ax: Math.cos(a) * rr(0.05, 0.16), az: Math.sin(a) * rr(0.05, 0.16), next: 0, y: 0 }); this._dirt(B); bus.emit('collapse', B, B.by);
    const it = this.S.gi.items[B.gi]; it.on = false; this.S.gi.request();
  }
  update(dt) {
    for (let i = this.queue.length - 1; i >= 0; i--) { const q = this.queue[i]; if ((q[0] -= dt) <= 0) { this.queue.splice(i, 1); this.break(q[1], q[2], q[3], q[4]); } }
    if (this.hot.size && !this.queue.length) { const h = [...this.hot]; this.hot.clear(); for (const B of h) this.support(B); }
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const f = this.falling[i], B = f.B, fx = this.fx; f.t += dt; const y = -(4.2 * f.t * f.t + 0.6 * f.t); f.y = y; f.grp.position.y = f.sg.position.y = y; f.sg.position.x = B.x; f.sg.position.z = B.z; f.grp.rotation.set(f.ax * f.t * 1.2 + rr(-0.004, 0.004), 0, f.az * f.t * 1.2 + rr(-0.004, 0.004)); f.sg.rotation.copy(f.grp.rotation);
      f.next -= dt; if (f.next <= 0) { f.next = 0.055; const c = Math.cos(B.yaw), s = Math.sin(B.yaw), e = () => { const k = R() < 0.5, lx = (k ? (R() < 0.5 ? -0.5 : 0.5) : rr(-0.5, 0.5)) * B.w, lz = (k ? rr(-0.5, 0.5) : (R() < 0.5 ? -0.5 : 0.5)) * B.d; return [B.x + lx * c + lz * s, B.z - lx * s + lz * c]; }; for (let k = 0; k < 4; k++) { const [x, z] = e(), dx = x - B.x, dz = z - B.z, l = Math.hypot(dx, dz) || 1; fx.dust(x, rr(0.4, 2.2), z, 1, 0.8, 1.5, 3.1, B.col, { x: dx / l * 2.6, z: dz / l * 2.6 }, 0.85, 1.35); fx.d.add(pick([0, 0, 2]), x, rr(0.6, Math.max(1.5, B.top + y)), z, rr(0.25, 0.95), rr(0.2, 0.6), rr(0.25, 0.7), dx / l * rr(1, 6), rr(-2, 4), dz / l * rr(1, 6), 7, R() < 0.5 ? B.col : [1, 0.95, 0.88], R() < 0.5 ? B.layer : pick([L.RUBBLE, L.BRICK])); } bus.emit('rumble', B, f.t); }
      if (f.t > 0.62 && !f.pile) { f.pile = true; this.addPile(B); }
      if (-y > B.top + 1.5) { this.S.R.scene.remove(f.grp); this.S.R.sDyn.remove(f.sg); f.grp.children.forEach(m => m.geometry.dispose()); this.falling.splice(i, 1); this._dirt(B); }
    }
  }
  addPile(B) {
    const m = new THREE.Mesh(this.pile, this.S.mat), d = new THREE.Mesh(this.pile, this.dm), k = clamp(B.floors / 3, 0.75, 1.5), sx = B.w / 9.5, sz = B.d / 9.5; for (const q of [m, d]) { q.position.set(B.x, 0, B.z); q.rotation.y = B.yaw; q.scale.set(sx, k, sz); } this.S.R.scene.add(m); this.S.R.sStatic.add(d);
    const h = 1.1 * k, pl = [], c = Math.cos(B.yaw), s = Math.sin(B.yaw), add = (lx, ly, lz, off) => { const l = Math.hypot(lx, ly, lz), nx = (lx * c + lz * s) / l, ny = ly / l, nz = (-lx * s + lz * c) / l; pl.push(nx, ny, nz, nx * B.x + nz * B.z + off / l); }; add(0, 1, 0, h); add(0, -1, 0, 0.5); const hw = B.w / 2 + 0.3, hd = B.d / 2 + 0.3; add(h, 2.4, 0, h * hw); add(-h, 2.4, 0, h * hw); add(0, 2.4, h, h * hd); add(0, 2.4, -h, h * hd);
    const e = Math.max(hw, hd) * 1.42, br = this.w.addPlanes(new Float32Array(pl), [B.x - e, -0.5, B.z - e], [B.x + e, h, B.z + e], { kind: 'stone', tint: B.col }); this.piles.push({ m, d, br }); this._dirt(B);
  }
  _dirt(B) { this.S.R.dirt(_v.set(B.x, B.top / 2, B.z), Math.hypot(B.w, B.d, B.top) / 2 + 1.2); }
  reset() {
    this.queue.length = 0; this.hot.clear(); for (const f of this.falling) { this.S.R.scene.remove(f.grp); this.S.R.sDyn.remove(f.sg); } this.falling.length = 0; for (const p of this.piles) { this.S.R.scene.remove(p.m); this.S.R.sStatic.remove(p.d); this.w.remove(p.br); } this.piles.length = 0; let gi = false;
    this.idx.forEach((a, i) => { if (a) { a.array.set(this.orig[i]); a.clearUpdateRanges(); a.needsUpdate = true; } }); for (const p of this.town.pieces) { p.alive = true; p.hp = p.max; this._solid(p, true); } for (const B of this.town.houses) { if (!B.alive) gi = true; B.alive = true; B.broken = 0; B.by = null; const it = this.S.gi.items[B.gi]; it.on = true; } if (gi) this.S.gi.request(); this.fx.dec.clear(); for (const b of this.fx.d.b) b.on = false; this.S.R.dirty = true;
  }
}
