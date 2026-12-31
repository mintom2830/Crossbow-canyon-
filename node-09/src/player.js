// The player: running, wind jets, wall glide, grapple hook, vector brake, SMG and the camera.
import { THREE, L, T, W, TAU, clamp, sat, lerp, damp, smooth, angDiff, rr, R, bus } from './core.js';
import { Actor } from './combat.js';
import { ViewModel, Rope } from './viewmodel.js';
import { Rig } from './character.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _c = V();
export const MAG = 45;
export class Player extends Actor {
  constructor(game) {
    super(game, 'SKIRR', 0, 0); this.me = true; const R0 = game.S.R; this.vm = new ViewModel(R0, game.S.view); this.rope = new Rope(R0.scene); this.rig = new Rig(R0, 'SKIRR', 0); this.rig.mesh.visible = false; this.f = V(0, 0, 1); this.ult = 0; this.fov = 78; this.shake = 0; this.off = V(); this.reset();
  }
  reset() { this.fuel = 1; this.hook = null; this.hookCd = 0; this.brakeCd = 0; this.brakeT = 0; this.glide = 0; this.glideT = 0; this.gn = V(); this.ammo = MAG; this.reload = -1; this.fireT = 0; this.ads = 0; this.kick = V(); this.coy = 0; this.jbuf = 0; this.jt = 0; this.roll = 0; this.dip = 0; this.dipV = 0; this.eye = 1.62; this.lock = null; this.stepA = 0; this.trauma = 0; this.nearWall = 0; this.jet = 0; this.heat = 0; this.reloaded = -9; this.dry = 0; this.rope.off(); this.slow = 0; this.rc = 0; this.cr = false; this.crK = 0; this.hh = this.H.h / 2 - this.r; this.h = this.H.h; this.cd = 0; this.sprK = 0; this.punch = [0, 0, 0, 0, 0, 0]; this.foot = 0; }
  spawn(p, yaw) { this.reset(); super.spawn(p, yaw); this.rig.dead = false; this.vm.hide = 1; this.vm.draw(); this.g.S.R.cut = true; }
  // crouching shortens the body from the head down; standing up needs room above
  stoop(on) {
    const H0 = this.H.h / 2 - this.r, d = 0.27; if (on === this.cr) return true; if (!on) { const p = this.p, h = this.g.S.world.trace(p.x, p.y, p.z, p.x, p.y + d * 2 + 0.04, p.z, this.r * 0.9, this.hh); if (h.id >= 0) return false; }
    this.cr = on; this.hh = on ? H0 - d : H0; this.h = on ? this.H.h - d * 2 : this.H.h; this.p.y += on ? -d : d; this.sync(); bus.emit('sfx', 'cloth', 1); return true;
  }
  get speed() { return Math.hypot(this.v.x, this.v.z, this.v.y); }
  look() { const c = Math.cos(this.pitch); return this.f.set(-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c); }
  jolt(k) { this.trauma = Math.min(1, this.trauma + k); }

  update(dt, i) {
    const g = this.g, w = g.S.world, v = this.v, p = this.p, t = g.time, free = g.state === 'play' || g.state === 'over';
    this.yaw -= i.lx; this.pitch = clamp(this.pitch - i.ly, -1.5, 1.5); if (this.yaw > Math.PI) this.yaw -= TAU; if (this.yaw < -Math.PI) this.yaw += TAU; const f = this.look(), rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw), fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    for (const k of ['hookCd', 'brakeCd', 'fireT', 'pin', 'slow']) this[k] = Math.max(0, this[k] - dt); this.jbuf -= dt; this.coy -= dt; if (i.jumpP) this.jbuf = 0.13;
    if (i.crouchP && free && this.ground) this.stoop(!this.cr); else if (this.cr && (!this.ground || i.jumpP || this.hook || !free)) this.stoop(false);
    let mx = i.mx, my = i.my; const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; } if (this.pin > 0) { mx *= 0.25; my *= 0.25; } if (!free) { mx = my = 0; this.jbuf = 0; }
    const wx = rx * mx + fx * my, wz = rz * mx + fz * my, wl = Math.hypot(wx, wz), hs = Math.hypot(v.x, v.z); this.jet = 0;
    // ---- vector brake: stop dead, then throw the same speed where you look
    if (i.brakeP && free && this.brakeCd <= 0 && this.pin <= 0) { this.brakeCd = T.brakeCd; this.brakeT = 0.17; this.bs = Math.max(17, this.speed * 0.95); this.endHook(); g.slowmo(0.4, 0.16); this.jolt(0.25); g.tip('SHIFT', 'VECTOR BRAKE'); bus.emit('sfx', 'brake'); }
    if (this.brakeT > 0) { v.multiplyScalar(Math.exp(-26 * dt)); this.brakeT -= dt; if (this.brakeT <= 0) { v.copy(f).multiplyScalar(this.bs); v.y = Math.max(v.y, -10) + 2.2; this.ground = false; g.fx.wind(p.x, p.y, p.z, 1.3); bus.emit('sfx', 'dash'); } }
    else if (this.hook) this.doHook(dt, i, wx, wz);
    else if (this.ground) {
      this.fuel = Math.min(1, this.fuel + T.fuelRegen * dt); this.glideT = 0; const sprint = my > 0.75 && !i.fire && !i.ads && this.reload < 0 && !this.cr; this.sprK = damp(this.sprK, sprint ? 1 : 0, sprint ? 3.4 : 7, dt); // a body gathers speed over a few strides, leans into turns and needs a step to stop
      const sp = (this.cr ? 2.7 : i.ads ? 4.4 : lerp(T.run, T.sprint, this.sprK)); this.sprint = sprint && hs > 6; const over = hs > sp * 1.25, turn = wl > 0.05 && hs > 1 ? (v.x * wx + v.z * wz) / (hs * wl) : 1, k = over ? 2.1 : wl > 0.05 ? lerp(6.5, 9.5, sat(turn * 0.5 + 0.5)) : 9; v.x = damp(v.x, wx * sp, k, dt); v.z = damp(v.z, wz * sp, k, dt); v.y -= T.gravity * dt; if (over && R() < dt * 30) g.fx.puff(p.x, this.pos.y + 0.1, p.z, 0.5);
      if (this.jbuf > 0) this.jump();
    } else {
      this.sprint = false; if (this.jbuf > 0 && this.coy > 0) this.jump(); const n = this.findWall(rx, rz); this.nearWall = n ? 1 : 0;
      if (this.glide) {
        this.glideT += dt; const ok = n && i.jump && this.glideT < 3.4 && hs > 3.5; if (!ok) { v.addScaledVector(this.gn, i.jump && n ? 2 : 6.8); if (!i.jump || !n) v.y = Math.max(v.y, 0) + 6; this.glide = 0; this.glideCd = t + 0.35; bus.emit('sfx', 'jump'); }
        else { this.gn.copy(n); const s = Math.sign((n.x * rx + n.z * rz)) || 1; this.glide = -s; let tx = -n.z, tz = n.x; if (tx * fx + tz * fz < 0) { tx = -tx; tz = -tz; } const d = v.x * n.x + v.z * n.z; v.x -= n.x * (d + 0.8); v.z -= n.z * (d + 0.8); const a = v.x * tx + v.z * tz, na = damp(a, T.glideMax, 2.6, dt); v.x += tx * (na - a); v.z += tz * (na - a); v.y = damp(v.y, clamp(f.y, -0.7, 0.55) * 9 - 0.6 - this.glideT * 0.7, 4.5, dt); this.fuel = Math.min(1, this.fuel + 0.16 * dt); if (R() < dt * 42) g.fx.puff(p.x - n.x * 0.4, p.y + rr(-0.4, 0.5), p.z - n.z * 0.4, 0.45); if (R() < dt * 16) g.fx.sparks(p.x - n.x * 0.42, p.y + 0.3, p.z - n.z * 0.42, 2, -tx * 0.8, 0.2, -tz * 0.8, 5); }
      } else if (n && i.jump && hs > 5 && (this.glideCd || 0) < t && t - this.jt > 0.16) { this.glide = -(Math.sign(n.x * rx + n.z * rz) || 1); this.gn.copy(n); this.glideT = 0; g.tip('SPACE', 'WALL GLIDE'); bus.emit('sfx', 'grab'); }
      else {
        v.y -= T.gravity * dt; if (wl > 0.05) { const cur = (v.x * wx + v.z * wz) / wl, mxs = Math.max(8.5, hs), add = clamp(mxs - cur, 0, 17 * dt); v.x += wx / wl * add; v.z += wz / wl * add; const nh = Math.hypot(v.x, v.z); if (nh > mxs) { v.x *= mxs / nh; v.z *= mxs / nh; } }
        if (i.jump && t - this.jt > 0.2 && this.fuel > 0 && this.pin <= 0 && free) { this.jet = 1; this.fuel = Math.max(0, this.fuel - T.fuelBurn * dt); v.y += T.jetUp * (v.y < 0 ? 1.55 : 1) * dt; if (v.y > 10.5) v.y = damp(v.y, 10.5, 5, dt); const dx = wl > 0.05 ? wx : fx * 0.5, dz = wl > 0.05 ? wz : fz * 0.5; v.x += dx * T.jetFwd * dt; v.z += dz * T.jetFwd * dt; const nh = Math.hypot(v.x, v.z); if (nh > T.jetMax) { const q = damp(nh, T.jetMax, 3, dt) / nh; v.x *= q; v.z *= q; } if (R() < dt * 50) g.fx.p.add(0, p.x + rr(-0.2, 0.2), this.pos.y + 0.7, p.z + rr(-0.2, 0.2), rr(-1, 1), -6, rr(-1, 1), 0.5, 0.1, 0.55, 0.9, 0.9, 0.92, 0.2, 0, 2); } else this.fuel = Math.min(1, this.fuel + 0.05 * dt);
        const d = Math.exp(-0.045 * dt); v.x *= d; v.z *= d; if (v.y < -34) v.y = -34;
      }
    }
    // water
    if (p.y < W.waterY + 0.7 && Math.abs(p.z - W.canalZ) < W.canalHalf + 1) { if (!this.wet) { this.wet = true; g.fx.splash(p.x, p.z, clamp(-v.y * 0.12, 0.6, 2.2)); bus.emit('sfx', 'splash'); } v.x *= Math.exp(-1.8 * dt); v.z *= Math.exp(-1.8 * dt); v.y = damp(v.y, 1.2, 5, dt); this.fuel = Math.min(1, this.fuel + 0.5 * dt); if (i.jump) { v.y = 11; this.jt = t; this.wet = false; } } else if (p.y > W.waterY + 1.2) this.wet = false;
    // ---- integrate
    const air0 = !this.ground, vy = v.y; w.slide(p, v, dt, this.r, this.hh, 0.55, this.out); const was = this.ground; this.ground = this.out.floor && v.y <= 0.5; if (this.ground && !was) { if (vy < -5) { this.dipV -= clamp(-vy * 0.16, 0, 3.4); this.vm.landV += clamp(-vy * 0.14, 0, 3); this.jolt(clamp((-vy - 8) * 0.02, 0, 0.4)); bus.emit('sfx', vy < -13 ? 'slam' : 'land'); if (vy < -13) { g.fx.dust(p.x, this.pos.y + 0.2, p.z, 8, 0.4, 3, 0.9); if (vy < -20) g.fx.dec.add(p.x, this.pos.y + 0.01, p.z, 0, 1, 0, 2.4, 2); } } this.glide = 0; } if (was && !this.ground && v.y <= 0.1) this.coy = 0.1; if (this.ground) this.glideCd = 0; if (p.y < -9) { p.y = 6; v.set(0, 0, 0); }
    const cr = Math.hypot(p.x, p.z); if (cr > 84.5) { p.x *= 84.5 / cr; p.z *= 84.5 / cr; } if (p.y > 62) { p.y = 62; v.y = Math.min(v.y, 0); } this.sync(); this.regen(dt);
    // healing canisters
    if (this.hp < this.maxHp - 0.5 && this.heal <= 0) for (const c of g.S.town.cans) if ((c.t || 0) < t && c.p.alive && Math.hypot(c.x - p.x, c.z - p.z) < 1.7 && Math.abs(this.pos.y) < 2) { c.t = t + 18; this.heal = 63; bus.emit('sfx', 'heal'); for (let k = 0; k < 14; k++) g.fx.p.add(1, c.x, 0.8, c.z, rr(-1.5, 1.5), rr(1, 4), rr(-1.5, 1.5), rr(0.4, 0.9), 0.08, 0.02, 0.4, 3, 2.1, 1, 3, 1); }
    this.findLock(); if (i.hookP && free && this.pin <= 0) { if (this.hook) { this.endHook(true); } else if (this.hookCd <= 0) this.throwHook(); else bus.emit('sfx', 'deny'); }
    if (i.ultP && free) this.blast(); this.weapon(dt, i, free); this.camera(dt, i, mx, hs, rx, rz); { const s = Math.floor(this.vm.bob / Math.PI + 0.06); if (s !== this.foot) { this.foot = s; if (this.ground && hs > 1.2) bus.emit('sfx', 'step', (this.cr ? 0.3 : i.ads ? 0.5 : 1) * lerp(0.55, 1.15, sat(hs / 9))); } }
    this.ult = Math.min(100, this.ult + (g.state === 'play' ? 0.42 * dt : 0));
  }
  jump() { this.v.y = T.jump; this.jt = this.g.time; this.jbuf = this.coy = 0; this.ground = false; bus.emit('sfx', 'jump'); }
  findWall(rx, rz) {
    const p = this.p, w = this.g.S.world, v = this.v, hs = Math.hypot(v.x, v.z); let best = null, bt = 1; for (const s of [1, -1, 0]) { const dx = s ? rx * s : v.x / (hs || 1), dz = s ? rz * s : v.z / (hs || 1), h = w.trace(p.x, p.y, p.z, p.x + dx * 0.75, p.y, p.z + dz * 0.75, this.r * 0.9, 0.2); if (h.id >= 0 && !h.solid && Math.abs(h.ny) < 0.25 && h.t < bt && w.b[h.id].ref?.kind !== 'clip') { const q = w.b[h.id]; if (q.max[1] - q.min[1] < 1.6) continue; bt = h.t; best = _c.set(h.nx, 0, h.nz).normalize(); } } return best;
  }
  // ---- grapple
  findLock() {
    const g = this.g, f = this.f, e = g.S.R.cam.position; this.lock = null; if (this.hook) return; let bs = 0.115;
    for (const a of g.actors) { if (!a.alive || a.team === this.team) continue; const d = _a.subVectors(a.chest, e), l = d.length(); if (l > 38 || l < 2) continue; const an = Math.acos(clamp(d.dot(f) / l, -1, 1)); if (an < Math.min(0.075, 1.2 / l + 0.02) && g.C.los(e, a.chest)) { this.lock = { name: 'ENEMY ' + a.name, p: a.chest, d: l, enemy: a }; return; } }
    for (const a of g.S.town.anchors) { const d = _a.subVectors(a.p, e), l = d.length(); if (l > T.hookRange || l < 7) continue; const an = Math.acos(clamp(d.dot(f) / l, -1, 1)) * (0.7 + l * 0.006); if (an < bs * 2.1) { const h = g.S.world.trace(e.x, e.y, e.z, a.p.x, a.p.y + 0.6, a.p.z, 0, 0, true); if (h.id < 0 || l * (1 - h.t) < 8) { bs = an / 2.1; this.lock = { name: a.name, p: a.p, d: l, land: a.land }; } } }
    if (!this.lock) { const h = g.S.world.trace(e.x, e.y, e.z, e.x + f.x * T.hookRange, e.y + f.y * T.hookRange, e.z + f.z * T.hookRange, 0, 0, true); if (h.id >= 0 && h.t * T.hookRange > 5) { const k = g.S.world.b[h.id].ref?.kind; if (k !== 'clip' && k !== 'water' && !(h.ny > 0.7 && f.y < 0 && h.t * T.hookRange < 9)) this.aimP = _b.copy(e).addScaledVector(f, h.t * T.hookRange).clone(), this.aimN = V(h.nx, h.ny, h.nz), this.aimRef = g.S.world.b[h.id].ref, this.aimD = h.t * T.hookRange; else this.aimP = null; } else this.aimP = null; }
  }
  throwHook() {
    const l = this.lock; if (!l && !this.aimP) { bus.emit('sfx', 'deny'); this.hookCd = 0.25; return; } const to = l ? l.p.clone() : this.aimP.clone(); this.hook = { p: to, name: l?.name, enemy: l?.enemy, land: l?.land, n: l ? V(0, 1, 0) : this.aimN, ref: l ? null : this.aimRef, d0: l ? l.d : this.aimD, fly: 0, t: 0, on: false, stuck: 0 }; this.glide = 0; bus.emit('sfx', 'hook'); this.jolt(0.08);
  }
  endHook(jump) { if (!this.hook) return; if (jump) { this.v.y = Math.max(this.v.y, 0) * 0.8 + 7; bus.emit('sfx', 'jump'); } this.hook = null; this.hookCd = T.hookCd; this.jt = this.g.time; this.ground = false; }
  doHook(dt, i, wx, wz) {
    const h = this.hook, v = this.v, g = this.g; h.t += dt; if (h.enemy) { if (!h.enemy.alive) return this.endHook(); h.p.copy(h.enemy.chest); }
    if (!h.on) { h.fly += 130 * dt; v.y -= T.gravity * dt * 0.7; if (h.fly >= h.d0) { h.on = true; bus.emit('sfx', 'hookhit'); g.fx.impact(h.p, h.n, h.ref || { kind: h.enemy ? 'body' : 'stone' }); this.jolt(0.16); if (h.enemy) { h.enemy.hurt(15, this, { kind: 'hook', at: h.enemy.chest }); h.enemy.pin = Math.max(h.enemy.pin, 0.5); } else if (this.ground) { v.y = Math.max(v.y, 6.5); this.ground = false; } } return; }
    if (h.ref && h.ref.alive === false) return this.endHook(); const d = _a.subVectors(h.p, this.p), l = d.length(); d.divideScalar(l || 1); v.addScaledVector(d, T.hookPull * dt); v.y -= T.gravity * 0.30 * dt; v.x += wx * 12 * dt; v.z += wz * 12 * dt; const along = v.dot(d), side = _b.copy(v).addScaledVector(d, -along); v.addScaledVector(side, -(1 - Math.exp(-2.2 * dt))); const s = v.length(); if (s > T.hookMax) v.multiplyScalar(T.hookMax / s); if (i.jumpP && h.t > 0.1) return this.endHook(true); this.jbuf = 0;
    if (along < 3 && h.t > 0.45) { h.stuck += dt; if (h.stuck > 0.3) return this.endHook(true); } else h.stuck = 0; const near = h.enemy ? 2.6 : h.land ? 4.6 : 2.6; if (l < near) { if (h.land) { v.multiplyScalar(0.42); v.y = Math.max(v.y, 8.5); } else if (!h.enemy) { v.multiplyScalar(0.55); v.y = Math.max(v.y + 4, 6); } else v.multiplyScalar(0.35); this.endHook(); } else if (h.t > 4) this.endHook();
  }
  // ---- ultimate: a wall of wind that tears fronts off houses
  blast() {
    const g = this.g; if (this.ult < 100) { bus.emit('sfx', 'deny'); return; } this.ult = 0; const f = this.f.clone(), e = g.S.R.cam.position.clone(); this.jolt(0.8); g.slowmo(0.35, 0.22); bus.emit('sfx', 'ult'); g.say('DOWNBURST', 'hot'); this.v.addScaledVector(f, -9); this.v.y += 3; g.S.R.grade.flash = 0.35; let l = g.S.world.trace(e.x, e.y, e.z, e.x + f.x * 24, e.y + f.y * 24, e.z + f.z * 24, 0.2, 0, true).t * 24;
    for (let k = 0; k < 40; k++) { const s = rr(16, 34); g.fx.p.add(0, e.x + f.x * 1.5 + rr(-0.6, 0.6), e.y + f.y * 1.5 + rr(-0.6, 0.4), e.z + f.z * 1.5 + rr(-0.6, 0.6), f.x * s + rr(-6, 6), f.y * s + rr(-4, 5), f.z * s + rr(-6, 6), rr(0.6, 1.3), 0.5, rr(2, 4), 0.92, 0.92, 0.94, 0.4, 0, 2.2); } g.D.explode(_a.copy(e).addScaledVector(f, Math.max(2, l - 0.6)).clone(), 9.5, 430, this, { quiet: true, dmg: 70, team: 0 });
    for (const a of g.actors) { if (!a.alive || a.team === this.team) continue; const d = _b.subVectors(a.chest, e), q = d.length(); d.divideScalar(q || 1); if (q < 22 && d.dot(f) > 0.8 && g.C.los(e, a.chest)) { a.v.addScaledVector(f, 26); a.v.y += 9; a.pin = Math.max(a.pin, 1.1); a.hurt(95 * (1 - q / 40), this, { kind: 'ult', at: a.chest, push: f.clone().multiplyScalar(22).setY(9) }); } }
  }
  weapon(dt, i, free) {
    const g = this.g, vm = this.vm; this.heat = Math.max(0, this.heat - dt * 5); if (this.hot > 0) { this.hot = Math.max(0, this.hot - dt * 0.45); if (g.time - this.dry > 0.09 && g.time - this.dry < 1.6 && this.hot > 0.12 && this.hook === null && R() < dt * 26) g.fx.smoke(vm.toWorld(vm.muzzle, _c), this.f, this.v, this.hot, true); } if (this.reload >= 0) { const a = this.reload; this.reload += dt / 1.75; for (const [k, s] of [[0.2, 'magout'], [0.66, 'magin'], [0.79, 'bolt']]) if (a < k && this.reload >= k) bus.emit('sfx', s); if (a < 0.7 && this.reload >= 0.7) this.ammo = MAG; if (this.reload >= 1) { this.reload = -1; this.reloaded = g.time; } }
    if ((i.reloadP || (this.ammo <= 0 && (i.fire || g.time - this.dry > 0.35))) && this.reload < 0 && this.ammo < MAG && free) this.reload = 0; this.firing = false; if (!i.fire || !free || this.reload >= 0 || this.ammo <= 0) return;
    while (this.fireT <= 0) {
      this.fireT += 0.0705; this.ammo--; this.dry = g.time; this.firing = true; const a = vm.ads, mv = sat(Math.hypot(this.v.x, this.v.z) / 12), sp = lerp(0.013 + this.heat * 0.009 + mv * 0.006, 0.0022 + this.heat * 0.0018, a) * (this.ground ? 1 : 1.12), an = R() * TAU, q = Math.sqrt(R()) * sp, f = _a.copy(this.f), r = _b.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), u = _c.crossVectors(r, f); f.addScaledVector(r, Math.cos(an) * q).addScaledVector(u, Math.sin(an) * q).normalize(); const d = f.clone(), e = g.S.R.cam.position, h = g.C.ray(e, d, 140, this.team, this); this.heat = Math.min(1, this.heat + 0.14); vm.shot(this.ammo <= 0);
      this.kick.x += lerp(0.0052, 0.0034, a) * (1 + this.heat * 0.5); this.kick.y += rr(-1, 1) * lerp(0.0036, 0.0019, a); { const q = this.punch; q[1] += lerp(0.16, 0.10, a); q[3] += rr(-1, 1) * 0.10; q[5] += rr(-1, 1) * lerp(0.22, 0.12, a); } const mz = vm.toWorld(vm.muzzle); g.fx.light(mz.x, mz.y, mz.z, 6); if (this.ammo % 4 === 0 || this.ammo < 5) g.fx.tracer(mz, h.p); bus.emit('sfx', 'fire'); g.fx.smoke(mz, d, this.v, this.heat); this.hot = Math.min(1, (this.hot || 0) + 0.07);
      { const o = vm.toWorld(vm.port), s = rr(2.3, 3.4), up = rr(1.1, 2.0), b = rr(-0.1, 0.7); _c.set(this.v.x + r.x * s - this.f.x * b, this.v.y + up, this.v.z + r.z * s - this.f.z * b); g.fx.d.brass(o, _c, 1.5); }
      if (h.actor) { const dm = (h.head ? 21 : 14) * (h.t > 38 ? lerp(1, 0.6, sat((h.t - 38) / 40)) : 1); h.actor.hurt(dm, this, { head: h.head, at: h.p.clone(), push: d.clone().multiplyScalar(4.2) }); g.fx.p.add(0, h.p.x, h.p.y, h.p.z, 0, 0.4, 0, 0.3, 0.05, 0.3, 0.5, 0.55, 0.8, 0.6, 0, 2); g.fx.sparks(h.p.x, h.p.y, h.p.z, 5, -d.x, 0.3, -d.z, 5, [2, 3, 9]); }
      else if (h.bar) { h.bar.hit(14); g.fx.impact(h.p, h.n, h.ref); bus.emit('sfx', 'clang'); g.hit(h.p, 14, 'bar'); }
      else if (h.ref) { g.fx.impact(h.p, h.n, h.ref); if (h.ref.id !== undefined) { if (g.D.damage(h.ref, 17, d, this)) this.ult = Math.min(100, this.ult + 0.6); } bus.emit('hitwall', h.p, h.ref.kind); }
      for (const s of g.D.soft) if (s.alive) { const l = _c.subVectors(s.c, e).dot(d); if (l > 0 && l < h.t && _c.addScaledVector(d, -l).lengthSq() < 0.3) g.D.damage(s, 5, d, this); } if (this.ammo <= 0) break;
    }
  }
  camera(dt, i, mx, hs, rx, rz) {
    const g = this.g, c = g.S.R.cam, k = this.kick; { // the muzzle climbs with every shot; the arms bring part of it back once the trigger is released
      const q = 1 - Math.exp(-28 * dt), dp = k.x * 2.0 * q; this.pitch = clamp(this.pitch + dp, -1.5, 1.5); this.yaw += k.y * 2.0 * q; k.multiplyScalar(1 - q); this.rc += dp; if (i.ly > 0) this.rc = Math.max(0, this.rc - i.ly); if (g.time - this.dry > 0.10 && this.rc > 0) { const b = this.rc * (1 - Math.exp(-6.5 * dt)); this.pitch -= b * 0.62; this.rc -= b; } const u = this.punch; for (let s = Math.ceil(dt / 0.005), h = dt / s; s > 0; s--) for (let j = 0; j < 6; j += 2) { u[j + 1] += (-u[j] * 620 - u[j + 1] * 34) * h; u[j] += u[j + 1] * h; } this.crK = damp(this.crK, this.cr ? 1 : 0, 9, dt); } this.dipV += (-this.dip * 150 - this.dipV * 17) * dt; this.dip += this.dipV * dt; const hk = this.hook?.on ? 1 : 0, sr = this.v.x * rx + this.v.z * rz; this.yr = damp(this.yr || 0, this.ground ? 0 : clamp(i.lx / Math.max(dt, 0.004), -4, 4), 6, dt); let roll = -clamp(sr * (this.ground ? 0.0035 : 0.011), this.ground ? -0.05 : -0.2, this.ground ? 0.05 : 0.2) - this.yr * 0.065 - (this.glide ? this.glide * -0.27 : 0); if (hk) roll += clamp(sr * 0.007, -0.16, 0.16) - 0.04; if (this.brakeT > 0) roll += 0.30; this.roll = damp(this.roll, roll, 7, dt);
    const s = g.opt.shake ? this.trauma * this.trauma : 0; this.trauma = Math.max(0, this.trauma - dt * 1.7); const T0 = g.time * 34, ry = Math.sin(T0) * 0.5 + Math.sin(T0 * 1.73 + 1) * 0.5, rp = Math.sin(T0 * 1.21 + 2) * 0.5 + Math.sin(T0 * 2.1) * 0.5; const B = this.vm.bob, bb = (g.opt.shake ? 1 : 0.3) * (this.ground ? sat(hs / 4) * (1 - this.vm.ads * 0.72) : 0), run = sat((hs - 5) / 4), up = -Math.cos(B * 2 - 0.35) * lerp(0.012, 0.027, run) * bb, sway = Math.sin(B) * lerp(0.009, 0.016, run) * bb, br = Math.sin(g.time * 1.55) * 0.0011 * (1 - this.vm.ads * 0.6); const ey = this.pos.y + this.eye - this.crK * 0.56 + this.dip * 0.35; this.camY = this.camY === undefined || !this.ground || Math.abs(ey - this.camY) > 0.9 ? ey : damp(this.camY, ey, 24, dt); c.position.set(this.p.x + rx * sway, this.camY + up, this.p.z + rz * sway);
    c.rotation.set(this.pitch + rp * s * 0.05 + this.punch[0] + br + this.dip * 0.11 + Math.sin(B * 2 + 0.6) * lerp(0.0012, 0.0030, run) * bb, this.yaw + ry * s * 0.05 + this.punch[2] - Math.sin(B - 0.4) * 0.0022 * bb, this.roll + Math.sin(T0 * 0.9) * s * 0.06 + this.punch[4] + Math.sin(B) * lerp(0.0030, 0.0062, run) * bb, 'YXZ'); const fast = sat((this.speed - 9) / 28); this.fov = damp(this.fov, g.opt.fov + fast * 15 - this.vm.ads * 20 + (this.brakeT > 0 ? -8 : 0), 9, dt); c.fov = this.fov;
    this.vm.update(dt, { ads: i.ads, reload: this.reload, empty: this.ammo <= 0, fire: i.fire && this.firing, crouch: this.cr, vel: _a.set(sr, this.v.y, -(this.v.x * -Math.sin(this.yaw) + this.v.z * -Math.cos(this.yaw))), ground: this.ground, dyaw: i.lx, dpitch: i.ly, hook: !!this.hook, glide: this.glide, sprint: this.sprint, brake: this.brakeT > 0, down: false }); c.updateMatrixWorld();
    if (this.hook) { const a = this.vm.toWorld(this.vm.launch), h = this.hook, q = h.on ? 1 : sat(h.fly / h.d0); this.rope.set(a, _b.copy(a).lerp(h.p, q), 0.0105, h.on ? 0 : 0.5, h.on ? Math.max(0, 0.12 - h.t * 0.12) : 0.25); } else this.rope.off();
    this.rig.pose(dt, { pos: this.pos, yaw: this.yaw, pitch: this.pitch, vel: this.v, ground: this.ground, aim: 1, hook: this.hook?.p, glide: this.glide }); G_hide(this.rig, this.alive);
  }
}
function G_hide(r, alive) { r.mesh.visible = false; r.shad.visible = alive; }
