// Computer players. Skirr flies between perches, Brunt walks a barrier onto the node and slams,
// Ossia hangs back and lobs grenade volleys. On foot they work like a rifle team: run to a firing position with
// the gun across the chest, stop, get low, shoot in short bursts, reload behind cover, and move again while a
// mate keeps firing.
import { THREE, T, W, TAU, clamp, sat, lerp, damp, angDiff, rr, R, pick, bus } from './core.js';
import { Actor, Barrier } from './combat.js';
import { Rig } from './character.js';
import { Rope } from './viewmodel.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _d = V();
export const LEVELS = { easy: { sp: 0.075, dmg: 0.6, react: 0.85, turn: 4 }, normal: { sp: 0.048, dmg: 0.85, react: 0.5, turn: 6 }, hard: { sp: 0.030, dmg: 1.05, react: 0.25, turn: 9 } };
const MAGS = { SKIRR: [30, 2.1], BRUNT: [7, 2.6], OSSIA: [14, 2.4] };
export class Bot extends Actor {
  constructor(game, hero, team, id) {
    super(game, hero, team, id); this.rig = new Rig(game.S.R, hero, team); this.rig.show(false); this.speed = this.H.speed; this.tgt = null; this.seeT = 0; this.think = R(); this.goal = V(); this.fire = 0; this.burst = 0; this.aimW = 0; this.stuck = 0; this.last = V(); this.stT = 0; this.jx = 0; this.fly = null; this.stay = 0; this.cd = 3; this.slam = -1; this.slamCd = 4; this.barT = 0; this.barCd = 0; this.side = pick([-1, 1]); this.sideT = 0; this.launch = 0; this.bar = hero === 'BRUNT' ? new Barrier(game, this) : null; this.rope = hero === 'SKIRR' ? new Rope(game.S.R.scene) : null; this.volley = 0; this.plant = 0; this.mag = MAGS[hero][0]; this.rl = -1; this.sup = 0; this.memP = V(); this.memT = 0; this.spotP = null; this.holdT = 0; this.boundT = 0; this.low = false; this.kneel = false; this.rdy = 0; this.gaze = 0;
  }
  spawn(p, yaw) { super.spawn(p, yaw); this.rig.dead = false; this.rig.show(true); this.tgt = null; this.launch = 1; this.fly = null; this.stay = rr(1, 2); this.slam = -1; this.volley = 0; this.cd = rr(2, 4); if (this.bar) { this.bar.on = false; this.bar.hp = 320; } this.stuck = 0; this.wait = rr(0.0, 0.5); this.mag = MAGS[this.hero][0]; this.rl = -1; this.sup = 0; this.memT = 0; this.spotP = null; this.holdT = 0; this.low = false; this.h = this.H.h; this.rig.kn = 0; this.rig.fresh = true; }
  // a round cracks past: he flinches, shoots worse and gets down
  near(k) { this.sup = Math.min(1, this.sup + k); }
  get lvl() { const l = LEVELS[this.g.opt.level] || LEVELS.normal; return this.team ? l : { ...LEVELS.normal, sp: 0.055, dmg: 0.75 }; }
  look() { const c = Math.cos(this.pitch); return _d.set(-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c); }
  turn(x, y, z, k, dt) { const dx = x - this.eyeP.x, dy = y - this.eyeP.y, dz = z - this.eyeP.z, h = Math.hypot(dx, dz), yw = Math.atan2(-dx, -dz), pt = Math.atan2(dy, h), d = angDiff(this.yaw, yw), m = k * dt; this.yaw += clamp(d, -m, m) * Math.min(1, Math.abs(d) * 3 + 0.25); this.pitch += clamp(pt - this.pitch, -m, m) * 0.7; return Math.abs(d) + Math.abs(pt - this.pitch); }
  update(dt) {
    const g = this.g; if (!this.alive) { if (this.rig.dead) { if (!this.rig.ragdoll(dt)) { this.rig.dead = false; this.rig.show(false); } } if (this.bar) this.bar.update(dt); this.rope?.off(); return; }
    const live = g.state === 'play'; this.pin = Math.max(0, this.pin - dt); this.cd -= dt; this.slamCd -= dt; this.barCd -= dt; this.stay -= dt; this.fire -= dt; this.sideT -= dt; if (this.sideT < 0) { this.sideT = rr(0.6, 1.7); this.side = -this.side; }
    if (live) { this.think -= dt; if (this.think <= 0) { this.think = rr(0.22, 0.34); this.sense(); } } const v = this.v; let wx = 0, wz = 0, sp = this.speed; const t = this.tgt; this.sup = Math.max(0, this.sup - dt * 0.55); this.memT -= dt; if (t) { this.memP.copy(t.chest); this.memT = 2.4; } this.kneel = false; this.rdy = t || this.memT > 0 ? 1 : 0; this.gun(dt);
    if (live && this.wait > 0) this.wait -= dt;
    else if (live) { const m = this.move(dt); wx = m[0]; wz = m[1]; sp = m[2] || sp; }
    if (this.pin > 0) { wx *= 0.12; wz *= 0.12; }
    if (this.fly) this.flight(dt); else { if (this.ground) { /* a man in kit: a few strides to get going, a step or two to stop */ const ex = wx * sp - v.x, ez = wz * sp - v.z, e = Math.hypot(ex, ez), m = Math.min(e, ((v.x * wx + v.z * wz) < 0 || sp * Math.hypot(wx, wz) < Math.hypot(v.x, v.z) ? 19 : this.hero === 'BRUNT' ? 10 : 14) * dt); if (e > 1e-4) { v.x += ex / e * m; v.z += ez / e * m; } } else { v.x = damp(v.x, wx * Math.max(sp, 12), 1.1, dt); v.z = damp(v.z, wz * Math.max(sp, 12), 1.1, dt); } v.y -= T.gravity * dt; if (v.y < -13 && this.pos.y < 9) v.y = damp(v.y, -9, 5, dt); }
    if (this.p.y < W.waterY + 0.9 && Math.abs(this.p.z - W.canalZ) < W.canalHalf + 1) { if (v.y < 0) g.fx.splash(this.p.x, this.p.z, 1); v.y = 11.5; const c = g.nav.closest(this.p.x, this.p.z, 14); if (c) { v.x = clamp((c[0] - this.p.x) * 1.2, -8, 8); v.z = clamp((c[1] - this.p.z) * 1.2, -8, 8); } this.fly = null; }
    for (const o of g.actors) if (o !== this && o.alive) { const dx = this.p.x - o.p.x, dz = this.p.z - o.p.z, d = Math.hypot(dx, dz), m = this.r + o.r + 0.12; if (d < m && d > 0.001 && Math.abs(this.p.y - o.p.y) < 1.6) { v.x += dx / d * 14 * dt * (1 + (m - d) * 6); v.z += dz / d * 14 * dt * (1 + (m - d) * 6); } }
    const vy = v.y; g.S.world.slide(this.p, v, dt, this.r, this.hh, 0.6, this.out); const was = this.ground; this.ground = this.out.floor && v.y <= 0.5; if (this.ground && !was && vy < -7) { this.rig.land = clamp(-vy / 16, 0.3, 1); g.fx.dust(this.p.x, this.pos.y + 0.15, this.p.z, this.hero === 'BRUNT' ? 8 : 4, 0.3, 2, 0.7); bus.emit('landed', this.pos, this.hero); } if (this.p.y < -9) { const c = g.nav.closest(this.p.x, this.p.z, 14) || [0, 9]; this.p.set(c[0], 3, c[1]); v.set(0, 0, 0); }
    const cr = Math.hypot(this.p.x, this.p.z); if (cr > 83) { this.p.x *= 83 / cr; this.p.z *= 83 / cr; } this.sync(); this.regen(dt); const hs = Math.hypot(v.x, v.z); if (this.rig.plant !== this.plant) { this.plant = this.rig.plant; if (this.ground && hs > 0.8) { bus.emit('botstep', this.pos, this.hero, sat(hs / 6)); if (hs > 4.5) g.fx.puff(this.p.x, this.pos.y + 0.06, this.p.z, 0.22); } }
    // aim and act
    let aim = 0, look = 0; if (live && this.rdy && ((t && t.alive) || this.memT > 0)) { const at = _a.copy(t ? t.chest : this.memP); if (this.hero === 'OSSIA' && this.volley > 0) at.y += 3; const err = this.turn(at.x, at.y, at.z, this.lvl.turn, dt); aim = 1; if (t) { this.seeT += dt; if (this.seeT > this.lvl.react && err < 0.22 && this.pin <= 0 && this.rl < 0 && this.rig.aim > 0.84) this.attack(dt); } }
    else { if (t) { this.seeT += dt; look = clamp(angDiff(this.yaw, Math.atan2(this.p.x - t.p.x, this.p.z - t.p.z)), -1, 1); } else if (hs < 0.8) look = Math.sin(g.time * 0.7 + this.id * 2) * 0.55; if (hs > 0.8) { this.yaw += angDiff(this.yaw, Math.atan2(-v.x, -v.z)) * (1 - Math.exp(-7 * dt)); this.pitch = damp(this.pitch, 0, 5, dt); } } this.gaze = damp(this.gaze, look, 5, dt); if (this.slam >= 0) this.doSlam(dt);
    if (this.bar) { if (this.bar.on && (this.barT -= dt) <= 0) this.bar.on = false; if (!this.bar.on && this.bar.wasOn) this.barCd = 6; this.bar.wasOn = this.bar.on; this.bar.update(dt); }
    const kn = this.kneel && this.ground && !this.bar?.on && this.slam < 0 && hs < 1 ? 1 : 0; this.rig.sup = damp(this.rig.sup, this.sup, 9, dt); this.rig.pose(dt, { pos: this.pos, yaw: this.yaw, pitch: this.pitch, vel: v, ground: this.ground, aim: this.rl >= 0 ? aim * 0.35 : aim, hook: this.fly?.hook, barrier: this.bar?.on ? 1 : 0, slam: this.slam, kneel: kn, crouch: this.sup * 0.5, reload: this.rl, look: this.gaze, t: g.time }); this.h = this.H.h - this.rig.kn * 0.38 - this.rig.cr * 0.16; if (this.rope) { if (this.fly?.hook) this.rope.set(this.rig.J.wrL, this.fly.hook, 0.012, 0.15); else this.rope.off(); }
  }
  // magazine and reload
  gun(dt) {
    const [n, len] = MAGS[this.hero]; if (this.rl >= 0) { const a = this.rl; this.rl += dt / len; for (const [k, q] of [[0.14, 'magout'], [0.62, 'magin'], [0.84, 'bolt']]) if (a < k && this.rl >= k) bus.emit('botmag', this.pos, q); if (this.rl >= 1) { this.rl = -1; this.mag = n; } } else if (this.volley <= 0 && !this.fly && this.slam < 0 && (this.mag <= 0 || (this.mag < n * 0.5 && !this.tgt && this.memT < 0))) this.rl = 0;
  }
  sense() {
    const g = this.g; let best = null, bs = 1e9; for (const o of g.actors) { if (!o.alive || o.team === this.team) continue; const d = o.chest.distanceTo(this.eyeP); if (d > 62) continue; let s = d * (o === this.tgt ? 0.75 : 1) * (this.by === o ? 0.8 : 1); if (o.me && g.time - o.spawnT < 2) s += 30; if (s < bs && g.C.los(this.eyeP, o.chest)) { bs = s; best = o; } } if (best !== this.tgt) { this.seeT = 0; this.tgt = best; }
    const t = best, n = g.node; if (this.bar && !this.bar.on && this.barCd <= 0 && t && bs < 36 && this.slam < 0) { this.bar.on = true; this.bar.hp = 320; this.barT = rr(5, 7.5); bus.emit('barup', this); }
    // where to go
    const lost = this.team ? n.prog > 0.05 : n.prog < -0.05, mine = g.actors.filter(a => a.alive && a.team === this.team && g.onNode(a)).length; if (this.hero === 'BRUNT') this.goal.set(Math.cos(this.id * 2.1 + g.round) * 2.6, 0, Math.sin(this.id * 2.1 + g.round) * 2.6); else if (this.hero === 'OSSIA') { if (lost || (!mine && g.timer < 45)) this.goal.set(this.side * 2, 0, this.team ? 2 : -2); else { const a = (this.team ? 1 : -1) * Math.PI / 2 + Math.sin(g.round * 3 + this.id + Math.floor(g.time / 9)) * 0.8, c = g.nav.closest(Math.cos(a) * 17, Math.sin(a) * 17, 8); if (c) this.goal.set(c[0], 0, c[1]); } } else this.push = lost || (!mine && R() < 0.4);
  }
  move(dt) {
    const g = this.g, p = this.p; if (this.launch) { // out of the pod and over the edge
      const s = Math.sign(p.z) || 1, z1 = 79.6 - 11; if (Math.abs(p.z) > z1 - 0.8 && this.pos.y > 20) { const tx = this.team === 0 ? (this.hero === 'BRUNT' ? 1.1 : -1.1) : (this.id - 4) * 1.3; return [clamp((tx - p.x) * 0.5, -0.5, 0.5), -s, 8]; } this.launch = 0; this.v.set(clamp(-p.x, -2, 2) + rr(-3, 3), rr(5, 7), -s * rr(15, 19)); this.ground = false; this.p.y += 0.1; if (this.hero === 'SKIRR') this.stay = 0.7; }
    if (this.hero === 'SKIRR') return this.roam(dt); const t = this.tgt; let gx = this.goal.x, gz = this.goal.z; const d = Math.hypot(gx - p.x, gz - p.z);
    if (this.hero === 'BRUNT' && t && t.pos.y < 3 && t.p.distanceTo(p) < 11 && this.slamCd < 1 && this.slam < 0) { gx = t.p.x; gz = t.p.z; if (t.p.distanceTo(p) < 5.6 && this.ground && this.slamCd <= 0) { this.slam = 0; this.slamCd = rr(8, 11); this.v.set((t.p.x - p.x) * 1.0, 6.5, (t.p.z - p.z) * 1.0); this.ground = false; this.hitG = false; if (this.bar) this.bar.on = false; } }
    if (this.hero === 'BRUNT') { // shield up: walk it in. Without it: close the distance at a run, then advance firing
      if (this.bar.on) return d < 1.6 ? [0, 0, 1] : this.walk(gx, gz, dt, 1, 3.3); if (gx !== this.goal.x) return this.walk(gx, gz, dt); if (t && d >= 1.6) { const far = t.p.distanceTo(p) > 17 && this.rl < 0; if (far) this.rdy = 0; return this.walk(gx, gz, dt, 1, far ? this.speed : 2.7); } if (d < 1.6 && t) return this.shift(1.1); }
    return this.fight(gx, gz, dt);
  }
  // a slow sidestep with the gun up
  shift(sp) { const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw), q = this.sideT > 0.45 ? 1 : 0; return [rx * this.side * q, rz * this.side * q, sp]; }
  fight(gx, gz, dt) {
    const g = this.g, t = this.tgt, p = this.p, d = Math.hypot(gx - p.x, gz - p.z); if (!t) { this.spotP = null; this.holdT = 0; if (d < 1.6) { this.kneel = this.hero !== 'BRUNT' && Math.sin(g.time * 0.35 + this.id * 1.7) > -0.2; return [0, 0, 1]; } return this.memT > 0 ? this.walk(gx, gz, dt, 1, 2.6) : this.walk(gx, gz, dt); }
    if (this.holdT > 0) { this.holdT -= dt; if (this.rl >= 0) { this.kneel = true; this.holdT = Math.max(this.holdT, 0.3); } else { if (this.sup > 0.65 && !this.low && this.clear(t)) this.low = true; this.kneel = this.low; if (this.low && (this.lowT -= dt) < 0) { this.lowT = 0.5; if (!this.clear(t)) this.low = this.kneel = false; } } // one moves while the other shoots
      if (this.holdT <= 0) { if (g.actors.some(a => a !== this && !a.me && a.alive && a.team === this.team && a.spotP && a.p.distanceTo(p) < 26) && (this.late = (this.late || 0) + 1) < 4) this.holdT = 0.4; else this.late = 0; } return this.low || this.rl >= 0 ? [0, 0, 1] : this.shift(1.3); }
    if (!this.spotP) { this.spotP = this.position(gx, gz, t, d); this.boundT = 3.4; } const [sx, sz, ln] = this.spotP, q = Math.hypot(sx - p.x, sz - p.z); this.boundT -= dt;
    if (q < 0.8 || this.boundT <= 0) { this.spotP = null; this.holdT = rr(1.2, 2.7); this.low = t.p.distanceTo(p) > 8 && R() < 0.65 && this.clear(t); this.lowT = 0.5; return [0, 0, 1]; }
    const run = q > 2.4 && this.ground; if (run) this.rdy = 0; return this.walk(sx, sz, dt, 1, run ? this.speed : 3, ln);
  }
  // can he still see him from one knee?
  clear(t) { return this.g.C.los(_a.set(this.p.x, this.pos.y + 1.2, this.p.z), t.chest); }
  // next firing position: a few metres on, in sight of the enemy, something solid beside it, away from mates
  position(gx, gz, t, d) {
    const g = this.g, p = this.p, N = g.nav, y0 = N.at(p.x, p.z), dir = Math.atan2(gz - p.z, gx - p.x), near = d < 6; let best = null, bs = 1e9;
    for (let k = 0; k < 10; k++) { const a = near ? R() * TAU : dir + (R() + R() - 1) * 1.5, q = near ? rr(1, 4.5) : rr(5.5, 13), x = Math.floor((near ? gx : p.x) + Math.cos(a) * q) + 0.5, z = Math.floor((near ? gz : p.z) + Math.sin(a) * q) + 0.5, y = N.at(x, z); if (y < -50 || y0 < -50 || Math.hypot(x - p.x, z - p.z) < 2.6 || !N.line(p.x, p.z, x, z)) continue;
      let s = Math.hypot(gx - x, gz - z) * 0.35 + rr(0, 1.5) - Math.min(4, N.near[Math.floor(z + 84) * 168 + Math.floor(x + 84)]) * 0.45; for (const o of g.actors) if (o !== this && o.alive && o.team === this.team) { const m = Math.hypot(o.p.x - x, o.p.z - z); if (m < 4) s += (4 - m) * 1.2; } if (s > bs) continue; if (!g.C.los(_a.set(x, y + 1.6, z), t.chest)) s += 3.5; else if (!g.C.los(_a.set(x, y + 0.6, z), t.chest)) s -= 2; if (s < bs) { bs = s; best = [x, z, true]; } }
    return best || [gx, gz, false];
  }
  // direct: the way is known to be clear, so no route is needed
  walk(gx, gz, dt, k = 1, sp = this.speed, direct = false) {
    const g = this.g, p = this.p, ny = g.nav.at(p.x, p.z); this.stT += dt; if (this.stT > 0.9) { const m = this.last.distanceTo(p); this.stuck = m < 0.7 ? this.stuck + 1 : 0; this.last.copy(p); this.stT = 0; if (this.stuck) { if (this.ground) { this.v.y = 7.6; this.ground = false; } this.jx = pick([-1, 1]) * 0.9; if (this.stuck > 5) { const c = g.nav.closest(p.x + rr(-6, 6), p.z + rr(-6, 6), 10); if (c && !(g.me.alive && g.C.los(g.me.eyeP, this.chest))) { p.set(c[0], g.nav.at(c[0], c[1]) + this.hh + this.r + 0.1, c[1]); this.stuck = 0; } } } else this.jx = 0; }
    let tx = gx, tz = gz; if (direct && !this.jx) this.path = null; else if (this.pos.y < ny + 1.8 && ny > -50) { if (!this.path || (this.pathT -= dt) <= 0) { this.pathT = 0.35 + R() * 0.1; const D = g.nav.field(gx, gz), s = D && g.nav.step(D, p.x, p.z); this.path = s || [gx, gz]; } tx = this.path[0]; tz = this.path[1]; if (Math.hypot(tx - p.x, tz - p.z) < 0.7) this.pathT = 0; } else this.path = null;
    const dx = tx - p.x, dz = tz - p.z, l = Math.hypot(dx, dz) || 1; let ux = dx / l, uz = dz / l; if (this.jx) { const a = ux; ux += -uz * this.jx; uz += a * this.jx; const q = Math.hypot(ux, uz); ux /= q; uz /= q; } return [ux * k, uz * k, sp];
  }
  // ---- Skirr
  roam(dt) {
    const g = this.g, t = this.tgt; if (this.fly) return [0, 0]; if (this.stay <= 0 && this.pin <= 0) { const c = this.choose(); if (c) { this.fly = c; this.ground = false; this.v.y = Math.max(this.v.y, 7); this.v.x *= 0.5; bus.emit('bothook', this.chest); return [0, 0]; } this.stay = 0.4; }
    if (!this.ground) return [0, 0]; if (this.pos.y < 3) return this.push ? this.fight(Math.cos(this.id) * 2, Math.sin(this.id) * 2, dt) : this.fight(this.p.x + Math.cos(this.id + g.round) * 7, this.p.z + Math.sin(this.id + g.round) * 7, dt);
    // up on a roof: down on one knee if he can see over the edge from there
    if ((this.lowT -= dt) < 0 || this.lowT !== this.lowT) { this.lowT = 0.5; this.low = !t || this.clear(t); } this.kneel = this.low || this.rl >= 0; return [0, 0, 1];
  }
  choose() {
    const g = this.g, o = this.chest, list = []; if (this.push) for (let k = 0; k < 4; k++) { const a = R() * TAU, q = rr(1, 5); list.push([V(Math.cos(a) * q, 1.4, Math.sin(a) * q), 0]); } else { for (const p of g.S.town.perches) list.push([p, Math.abs(Math.hypot(p.x, p.z) - 20) + rr(0, 22)]); for (let k = 0; k < 5; k++) { const a = R() * TAU, q = rr(8, 20), c = g.nav.closest(Math.cos(a) * q, Math.sin(a) * q, 4); if (c) list.push([V(c[0], g.nav.at(c[0], c[1]) + 1.3, c[1]), rr(0, 22)]); } }
    list.sort((a, b) => a[1] - b[1]); let n = 0; for (const [p] of list) { const d = p.distanceTo(o); if (d < 8 || d > 58) continue; if (++n > 7) break; _a.copy(p); _a.y += 1.4; const h = g.S.world.trace(o.x, o.y + 0.4, o.z, _a.x, _a.y, _a.z, 0.4, 0.2, true); if (h.id >= 0 && h.t < 0.94) continue; return { p: _a.clone(), hook: d > 14 ? p.clone().add(V(0, 1.6, 0)) : null, t: 0, d }; } return null;
  }
  flight(dt) { const f = this.fly, v = this.v, d = _a.subVectors(f.p, this.p), l = d.length(); f.t += dt; d.divideScalar(l || 1); const sp = clamp(l * 1.9, 9, 25); v.lerp(_b.copy(d).multiplyScalar(sp).setY(d.y * sp + clamp(l * 0.09, 0, 3)), 1 - Math.exp(-3.4 * dt)); if (this.pin > 0) this.fly = null; if (l < 1.6 || f.t > 4 || (f.t > 0.7 && v.length() < 2)) { this.fly = null; v.multiplyScalar(0.45); this.stay = this.pos.y < 3 ? rr(3, 6.5) : rr(1.3, 3.6); } }
  // ---- attacks
  attack(dt) {
    const g = this.g, t = this.tgt, L0 = this.lvl, d = t.chest.distanceTo(this.eyeP); if (this.hero === 'BRUNT') { if (this.fire <= 0 && d < 24 && !this.bar.on && this.slam < 0) { this.fire = rr(0.95, 1.2); this.mag--; this.rig.rec = 1; for (let i = 0; i < 8; i++) this.shot(0.06, 6.5 * L0.dmg, 30, i > 3); bus.emit('shot', this.rig.muzzle, this); } else if (this.bar.on && this.fire <= 0 && d < 34) { this.fire = 0.4; this.shot(L0.sp * 1.4, 5 * L0.dmg, 40); bus.emit('shot', this.rig.muzzle, this, 0.5); } return; }
    if (this.hero === 'OSSIA') { if (this.volley > 0) { if (this.fire <= 0) { this.volley--; this.fire = 0.17; this.lob(t); } } else if (this.cd <= 0 && d > 7 && d < 48) { this.volley = 3; this.cd = rr(5.2, 7.5) * (this.team ? 1.1 : 1); this.fire = 0.35; } else if (this.fire <= 0 && d < 45) { this.fire = --this.burst > 0 ? 0.30 : rr(0.55, 0.9); if (this.burst <= 0) this.burst = Math.floor(rr(3, 7)); this.mag--; this.shot(L0.sp * 0.9, 9 * L0.dmg, 60); bus.emit('shot', this.rig.muzzle, this); } return; }
    if (this.fire <= 0 && d < 58) { if (this.burst <= 0) this.burst = Math.floor(rr(3, 7)); this.fire = 0.088; this.mag--; if (--this.burst <= 0) this.fire = rr(0.24, 0.6); this.shot(L0.sp * (this.ground ? 1 : 1.5), 6 * L0.dmg, 70); bus.emit('shot', this.rig.muzzle, this); }
  }
  shot(sp, dmg, range, quiet) {
    const g = this.g, t = this.tgt, o = this.eyeP, m = this.rig.muzzle, tv = Math.min(1, t.v.length() / 16), s = sp * (1 + tv * 1.3) * (this.ground && Math.hypot(this.v.x, this.v.z) < 1 ? 0.88 - this.rig.kn * 0.14 : 1.12) * (1 + this.sup * 0.5), d = V().subVectors(t.chest, o).normalize(); d.x += (R() + R() - 1) * s * 1.6; d.y += (R() + R() - 1) * s * 1.4; d.z += (R() + R() - 1) * s * 1.6; d.normalize(); const h = g.C.ray(o, d, range, this.team, this); this.rig.rec = Math.min(1.1, this.rig.rec + 0.5); this.rig.jvy += 0.35; this.rig.jvx += rr(-0.3, 0.3); if (!quiet) { if (this.hero !== 'SKIRR' || this.mag % 2) g.fx.tracer(m, h.p, this.team === 1); for (let k = 0; k < 3; k++) { const q = 0.03 + k * 0.075; g.fx.p.add(1, m.x + d.x * q, m.y + d.y * q, m.z + d.z * q, d.x * 2, d.y * 2, d.z * 2, rr(0.03, 0.05), rr(0.055, 0.085) * (1 - k * 0.22), 0.05, 13, 6.2, 2, 1); } if (R() < 0.6) g.fx.puff(m.x + d.x * 0.2, m.y, m.z + d.z * 0.2, 0.16); }
    if (h.actor) { h.actor.hurt(dmg * (h.head ? 1.2 : 1), this, { from: this.eyeP, at: h.p.clone(), push: d.clone().multiplyScalar(4) }); if (!h.actor.me) g.fx.sparks(h.p.x, h.p.y, h.p.z, 3, -d.x, 0.3, -d.z, 4); } else if (h.bar) { h.bar.hit(dmg); g.fx.impact(h.p, h.n, h.ref); if (g.me === t && h.bar.o.team === 0) g.onShielded(h.bar.o); } else if (h.ref) { if (!quiet || R() < 0.5) g.fx.impact(h.p, h.n, h.ref, 0.6); if (h.ref.id !== undefined) g.D.damage(h.ref, 7, d, this); if (g.me === t && g.me.alive && h.p.distanceTo(g.me.eyeP) < 4) bus.emit('whiz', h.p); }
  }
  lob(t) { const g = this.g, m = this.rig.muzzle.clone(), to = _a.copy(t.pos).addScaledVector(t.v, 0.35); to.x += rr(-1.4, 1.4); to.z += rr(-1.4, 1.4); to.y = Math.max(to.y, -0.5) + 0.5; const dx = to.x - m.x, dz = to.z - m.z, h = Math.hypot(dx, dz) || 1, dy = to.y - m.y, G = 15, s = clamp(Math.sqrt(G * (h + Math.abs(dy))) * 1.16, 12, 30), q = s ** 4 - G * (G * h * h + 2 * dy * s * s), a = q > 0 ? Math.atan((s * s - Math.sqrt(q)) / (G * h)) : 0.8; g.C.throwNade(m, V(dx / h * Math.cos(a) * s, Math.sin(a) * s, dz / h * Math.cos(a) * s), this, 3, { dmg: this.team ? 40 * this.lvl.dmg : 46, r: 4.4, power: 88 }); this.rig.rec = 1; bus.emit('shot', m, this); }
  doSlam(dt) {
    this.slam += dt / 0.95; const g = this.g; if (this.slam > 0.42 && !this.hitG && (this.ground || this.slam > 0.95)) { this.hitG = true; const p = this.pos.clone(); p.y += 0.25; g.fx.dec.add(p.x, p.y - 0.2, p.z, 0, 1, 0, 6.5, 2); g.fx.dec.add(p.x, p.y - 0.2, p.z, 0, 1, 0, 5, 2); g.fx.dust(p.x, p.y, p.z, 26, 1.4, 8, 1.6); for (let i = 0; i < 22; i++) { const a = R() * TAU, q = rr(0.4, 2.6); g.fx.d.add(R() < 0.5 ? 0 : 2, p.x + Math.cos(a) * q, p.y + 0.1, p.z + Math.sin(a) * q, rr(0.12, 0.5), rr(0.08, 0.2), rr(0.12, 0.4), Math.cos(a) * rr(1, 5), rr(2, 7), Math.sin(a) * rr(1, 5), 9, [1, 0.95, 0.86], 3); } let n = 0; for (const o of g.actors) if (o.alive && o.team !== this.team && o.pos.distanceTo(p) < 6.4) n++; g.D.explode(p, 6.6, 60, this, { quiet: true, nodecal: true, dmg: this.team ? 34 * this.lvl.dmg : 40, pin: 1.3 }); bus.emit('slam', p); if (n) g.onPinned(this, n); g.me.jolt?.(clamp(1.1 - g.me.pos.distanceTo(p) / 26, 0, 0.8)); }
    if (this.slam >= 1 && this.hitG) this.slam = -1;
  }
  dispose() { this.rig.dispose(); this.bar?.dispose(); this.rope?.off(); }
}
