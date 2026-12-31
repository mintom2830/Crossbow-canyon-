// Shared fighting rules: actors with health and shields, hitscan, grenades, barriers, blasts.
import { THREE, L, T, HEROES, ORANGE, BLUE, clamp, sat, lerp, damp, rr, R, bus } from './core.js';
import { worldMaterial, depthMaterial } from './render.js';
import { Geo } from './geo.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _c = V();
export class Actor {
  constructor(game, hero, team, id) { const H = HEROES[hero]; this.g = game; this.hero = hero; this.team = team; this.id = id; this.H = H; this.r = H.r; this.h = H.h; this.hh = H.h / 2 - H.r; this.p = V(); this.pos = V(); this.v = V(); this.yaw = 0; this.pitch = 0; this.maxHp = H.hp; this.maxSh = H.sh; this.hp = H.hp; this.sh = H.sh; this.alive = false; this.ground = false; this.respawn = 0; this.lastHurt = -99; this.kills = 0; this.deaths = 0; this.pin = 0; this.out = { floor: false, wall: false, impact: 0 }; this.eyeP = V(); this.chest = V(); this.heal = 0; this.name = hero; this.wasAir = 0; }
  spawn(p, yaw) { this.p.copy(p); this.p.y += this.hh + this.r; this.v.set(0, 0, 0); this.yaw = yaw; this.pitch = 0; this.hp = this.maxHp; this.sh = this.maxSh; this.alive = true; this.respawn = 0; this.pin = 0; this.heal = 0; this.lastHurt = -99; this.spawnT = this.g.time; this.sync(); }
  sync() { this.pos.set(this.p.x, this.p.y - this.hh - this.r, this.p.z); this.eyeP.set(this.p.x, this.pos.y + this.h * 0.9, this.p.z); this.chest.set(this.p.x, this.pos.y + this.h * 0.68, this.p.z); }
  regen(dt) { if (this.g.time - this.lastHurt > T.shieldDelay && this.sh < this.maxSh) { this.sh = Math.min(this.maxSh, this.sh + T.shieldRate * dt); this.recharging = true; } else this.recharging = false; if (this.heal > 0) { const k = Math.min(this.heal, 62 * dt, this.maxHp - this.hp); this.hp += k; this.heal = this.hp >= this.maxHp ? 0 : this.heal - Math.max(k, 1e-3); } }
  hurt(d, by, o = {}) {
    if (!this.alive || this.g.state !== 'play') return 0; if (this.g.time - this.spawnT < 1.2) d *= 0.3; this.lastHurt = this.g.time; const s = Math.min(this.sh, d); this.sh -= s; const had = this.sh + s; this.hp -= d - s; if (had > 0 && this.sh <= 0) this.g.onShieldDown(this, by); this.g.onHurt(this, by, d, o); if (this.hp <= 0) { this.hp = 0; this.kill(by, o); } return d;
  }
  kill(by, o = {}) { this.alive = false; this.deaths++; this.respawn = T.respawn; if (by && by !== this) by.kills++; this.g.onKill(this, by, o); }
}

// distance along a ray to a vertical capsule, or Infinity
function rayCapsule(o, d, x, y0, y1, z, r) {
  const ox = o.x - x, oz = o.z - z, a = d.x * d.x + d.z * d.z, b = ox * d.x + oz * d.z, c = ox * ox + oz * oz - r * r; let best = Infinity;
  if (a > 1e-7) { const q = b * b - a * c; if (q >= 0) { const t = (-b - Math.sqrt(q)) / a, y = o.y + d.y * t; if (t > 0 && y >= y0 && y <= y1) best = t; } }
  for (const y of [y0, y1]) { const oy = o.y - y, bb = ox * d.x + oy * d.y + oz * d.z, cc = ox * ox + oy * oy + oz * oz - r * r, q = bb * bb - cc; if (q >= 0) { const t = -bb - Math.sqrt(q); if (t > 0 && t < best) best = t; } } return best;
}
const raySphere = (o, d, p, r) => { _c.subVectors(o, p); const b = _c.dot(d), q = b * b - _c.lengthSq() + r * r; if (q < 0) return Infinity; const t = -b - Math.sqrt(q); return t > 0 ? t : Infinity; };

// Brunt's slatted barrier
const SLATS = 8, BW = 4.6, BH = 2.75;
export class Barrier {
  constructor(game, owner) {
    this.g = game; this.o = owner; this.k = 0; this.on = false; this.hp = 320; this.p = V(); this.n = V(0, 0, 1); this.x = V(1, 0, 0); this.hitT = 0; const g = new Geo(3000), hot = owner.team ? [0.03, 0.11, 0.52] : [0.80, 0.17, 0.02], lit = owner.team ? [0.10, 0.30, 1.0] : [1.0, 0.34, 0.06], shell = [0.66, 0.62, 0.54], steel = [0.34, 0.35, 0.37], rnd = [0.18, -0.12, 0.05, -0.2, 0.14, -0.05, 0.22, -0.1];
    for (let i = 0; i < SLATS; i++) { const y = 0.12 + i * (BH - 0.2) / (SLATS - 1), c = rnd[i], hw = BW * 0.46, sec = (a, b, t, o = {}) => { g.push(0, y, 0, -Math.PI / 2); g.set(L.ARMOR, t, { rough: 0.62, metal: 0.08, uvs: 1.3, ...o }); g.uvo = [i * 0.37 + a, i * 0.21]; g.prism([[-0.030, -0.135], [0.018, -0.120], [0.040, -0.055], [0.040, 0.055], [0.018, 0.120], [-0.030, 0.135], [-0.030, 0.105], [0.004, 0.090], [0.004, -0.090], [-0.030, -0.105]].map(q => [-q[0], q[1]]).reverse(), -b, -a, 0); g.pop(); };
      sec(c - hw, c - hw + 0.34, hot); sec(c - hw + 0.348, c + hw * 0.36, shell); sec(c + hw * 0.36 + 0.008, c + hw * 0.62, hot); sec(c + hw * 0.62 + 0.008, c + hw, shell); g.uvo = [0, 0];
      g.set(L.PLAIN, lit, { glow: 70 }); g.box(c, y + 0.139, 0.020, hw * 1.9, 0.010, 0.012); g.set(L.METAL, steel, { rough: 0.45, metal: 0.8 }); for (const x of [-1.45, -0.5, 0.5, 1.45]) { g.push(x, y, -0.047, 0, Math.PI / 2); g.cyl(0, -0.012, 0, 0.022, 0.014, 6); g.pop(); g.box(x, y, 0.055, 0.10, 0.17, 0.03); } }
    g.set(L.METAL, steel, { rough: 0.45, metal: 0.8 }); for (const x of [-1.45, -0.5, 0.5, 1.45]) { g.box(x, BH / 2, 0.085, 0.055, BH, 0.04); g.box(x, BH * 0.28, 0.115, 0.075, BH * 0.5, 0.03); } for (const y of [0.35, BH - 0.35]) g.box(0, y, 0.11, 3.1, 0.05, 0.03); g.set(L.PLAIN, [0.03, 0.03, 0.03], { rough: 0.8 }); for (const x of [-1.45, 1.45]) g.box(x, -0.02, 0.085, 0.16, 0.06, 0.26);
    this.m = new THREE.Mesh(g.build(), worldMaterial('CHAR')); this.s = new THREE.Mesh(this.m.geometry, depthMaterial('CHUNK2')); this.m.visible = this.s.visible = false; game.S.R.scene.add(this.m); game.S.R.sDyn.add(this.s);
  }
  update(dt) {
    const o = this.o; if (this.on && (!o.alive || this.hp <= 0)) this.on = false; this.k = damp(this.k, this.on ? 1 : 0, 14, dt); this.hitT = Math.max(0, this.hitT - dt * 6); const v = this.k > 0.03; this.m.visible = this.s.visible = v; if (!v) return;
    this.n.set(-Math.sin(o.yaw), 0, -Math.cos(o.yaw)); this.x.set(Math.cos(o.yaw), 0, -Math.sin(o.yaw)); this.p.copy(o.pos).addScaledVector(this.n, 1.7); this.p.y += 0.12; for (const m of [this.m, this.s]) { m.position.copy(this.p); m.rotation.y = o.yaw; m.scale.set(lerp(0.12, 1, this.k), lerp(0.4, 1, this.k), 1); } this.m.material.uniforms.uHit.value.set(1, 0.8, 0.6, this.hitT * 0.8);
  }
  cross(a, d, max) { if (!this.on || this.k < 0.6) return Infinity; const dn = d.dot(this.n); if (Math.abs(dn) < 1e-4) return Infinity; const t = _c.subVectors(this.p, a).dot(this.n) / dn; if (t < 0.02 || t > max) return Infinity; _c.copy(a).addScaledVector(d, t).sub(this.p); const x = _c.dot(this.x); return Math.abs(x) < BW / 2 && _c.y > -0.2 && _c.y < BH ? t : Infinity; }
  hit(d) { this.hp -= d; this.hitT = 1; if (this.hp <= 0) { this.on = false; const h = this.o.team ? [0.10, 0.22, 1] : [1, 0.24, 0.03]; for (let i = 0; i < 16; i++) this.g.fx.d.add(1, this.p.x + this.x.x * rr(-2, 2), this.p.y + rr(0.1, 2.6), this.p.z + this.x.z * rr(-2, 2), rr(0.3, 0.9), 0.07, 0.045, rr(-4, 4), rr(0, 4), rr(-4, 4), 10, i % 3 ? [0.9, 0.88, 0.84] : h, L.PLAIN, rr(2, 4)); bus.emit('barrier', this); } }
  dispose() { this.g.S.R.scene.remove(this.m); this.g.S.R.sDyn.remove(this.s); }
}

export class Combat {
  constructor(game) {
    this.g = game; this.w = game.S.world; this.nades = []; const g = new Geo(400); g.set(L.ARMOR, [0.12, 0.125, 0.11], { rough: 0.5, metal: 0.5 }); g.lathe([[0.001, -0.09], [0.05, -0.08], [0.062, -0.03], [0.062, 0.04], [0.045, 0.08], [0.001, 0.09]], 12); g.set(L.PLAIN, [1, 0.24, 0.05], { glow: 120 }); g.lathe([[0.064, -0.012], [0.066, 0], [0.064, 0.012]], 12); this.ng = g.build(); this.pool = []; this.res = { t: 0, p: V(), n: V(), actor: null, head: false, ref: null, bar: null };
    bus.on('blast', (p, r, dmg, by, o) => this.blast(p, r, dmg, by, o));
  }
  // o origin, d unit direction, team of the shooter
  ray(o, d, range, team, self) {
    const h = this.w.trace(o.x, o.y, o.z, o.x + d.x * range, o.y + d.y * range, o.z + d.z * range, 0, 0, true), r = this.res; let t = h.id >= 0 ? h.t * range : range; r.actor = null; r.head = false; r.bar = null; r.ref = h.id >= 0 ? this.w.b[h.id].ref || { kind: 'stone' } : null; r.n.set(h.nx, h.ny, h.nz);
    for (const a of this.g.actors) { if (!a.alive || a === self || a.team === team) continue; if (_a.subVectors(a.chest, o).dot(d) < -1) continue; const hy = a.pos.y + a.h - 0.15, k = raySphere(o, d, _b.set(a.rig && !a.me ? a.rig.headP.x : a.p.x, a.rig && !a.me ? a.rig.headP.y : hy, a.rig && !a.me ? a.rig.headP.z : a.p.z), a.hero === 'BRUNT' ? 0.2 : 0.165), b = rayCapsule(o, d, a.p.x, a.pos.y + 0.28, a.pos.y + a.h - 0.5, a.p.z, a.r * 0.92), m = Math.min(k, b); if (m < t) { t = m; r.actor = a; r.head = k <= b; r.ref = null; r.n.copy(d).negate(); } }
    for (const b of this.g.barriers) if (b.o.team !== team) { const q = b.cross(o, d, t); if (q < t) { t = q; r.bar = b; r.actor = null; r.ref = { kind: 'shield' }; r.n.copy(d).negate(); } }
    r.t = t; r.p.copy(o).addScaledVector(d, t); return r;
  }
  los(a, b) { return this.w.clear(a, b, true); }
  throwNade(from, vel, by, fuse = 2.6, o = {}) { const m = this.pool.pop() || new THREE.Mesh(this.ng, this.g.S.mat); this.g.S.R.scene.add(m); m.position.copy(from); this.nades.push({ m, p: from.clone(), v: vel.clone(), by, team: by.team, t: fuse, b: 0, s: rr(-9, 9), tr: 0, r: o.r ?? 4.6, dmg: o.dmg ?? 58, power: o.power ?? 95 }); }
  update(dt) {
    for (let i = this.nades.length - 1; i >= 0; i--) {
      const n = this.nades[i], g = this.g; n.t -= dt; n.v.y -= 15 * dt; const l = n.v.length() * dt; let boom = n.t <= 0;
      if (l > 1e-5) {
        _a.copy(n.v).normalize(); for (const b of g.barriers) if (b.o.team !== n.team && !boom) { const t = b.cross(n.p, _a, l + 0.15); if (t < Infinity) { n.v.reflect(b.n).multiplyScalar(0.8); n.v.y += 3; n.team = b.o.team; n.by = b.o; b.hit(12); g.onDeflect(b.o); bus.emit('clank', n.p); } }
        const h = this.w.trace(n.p.x, n.p.y, n.p.z, n.p.x + n.v.x * dt, n.p.y + n.v.y * dt, n.p.z + n.v.z * dt, 0.06, 0, true); n.p.addScaledVector(n.v, dt * h.t); if (h.id >= 0) { if (n.b++ > 0 || n.v.length() < 5 || h.ny < 0.5) boom = true; else { _b.set(h.nx, h.ny, h.nz); n.v.reflect(_b).multiplyScalar(0.42); n.p.addScaledVector(_b, 0.03); n.t = Math.min(n.t, 0.42); bus.emit('clank', n.p); } }
        for (const a of g.actors) if (a.alive && a.team !== n.team && a.chest.distanceToSquared(n.p) < 1.1) boom = true;
      }
      n.m.position.copy(n.p); n.m.rotation.x += n.s * dt; n.m.rotation.z += n.s * 0.7 * dt; n.tr -= dt; if (n.tr <= 0) { n.tr = 0.022; const c = n.team ? [0.3, 0.45, 1] : [1, 0.5, 0.2]; g.fx.p.add(0, n.p.x, n.p.y, n.p.z, 0, 0.2, 0, 0.55, 0.05, 0.2, 0.8, 0.78, 0.75, 0.42, 0, 1); g.fx.p.add(1, n.p.x, n.p.y, n.p.z, 0, 0, 0, 0.1, 0.12, 0.04, c[0] * 6, c[1] * 6, c[2] * 6, 1); }
      if (boom || n.p.y < -6) { g.S.R.scene.remove(n.m); this.pool.push(n.m); this.nades.splice(i, 1); if (boom) g.D.explode(n.p, n.r, n.power, n.by, { dmg: n.dmg, team: n.team }); }
    }
  }
  blast(p, r, dmg, by, o = {}) {
    for (const a of this.g.actors) { if (!a.alive) continue; const team = o.team ?? by?.team; if (team !== undefined && a.team === team) continue; const d = Math.max(0, a.chest.distanceTo(p) - 0.4); if (d > r) continue; let k = 1 - 0.75 * d / r; _a.copy(p); _a.y += 0.35; const see = this.los(_a, a.chest); if (!see) k *= 0.35; for (const b of this.g.barriers) if (b.o.team === a.team && see) { _b.subVectors(a.chest, _a); const l = _b.length(); _b.divideScalar(l || 1); if (b.cross(_a, _b, l) < l) { k *= 0.15; b.hit(dmg * 0.6); if (a.me) this.g.onShielded(b.o); } } _b.subVectors(a.chest, p).normalize(); a.v.addScaledVector(_b, 7 * k); a.v.y += 4.5 * k; if (o.pin) { a.pin = Math.max(a.pin, o.pin); } a.hurt(dmg * k, by, { kind: 'blast', from: p, at: a.chest, push: _b.clone().multiplyScalar(9 * k).setY(6) }); }
  }
  clear() { for (const n of this.nades) { this.g.S.R.scene.remove(n.m); this.pool.push(n.m); } this.nades.length = 0; }
}
