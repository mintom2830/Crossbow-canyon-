// Rules, physics, police and traffic. All motion happens in canal space (s,d).
import * as THREE from 'three';
import { U, rng, clamp, lerp, damp, smooth, wrapPi } from './core.js';
import { CHUNK } from './track.js';
import { swell, chop } from './water.js';
import * as B from './boats.js';
import { takeOut } from './fleet.js';
import { solidMesh } from './city.js';
import { Escape, wares } from './escape.js';
import { GAMES, Surprises } from './events.js';

const R = Math.random, rnd = (a, b) => a + (b - a) * Math.random();
const GRAV = 11;
// bumper sizes of two boats side by side, given one boat's spec (police launches use the middle size)
const LONG = b => 7.0 + (b.len - 7.6) / 2, WIDE = b => 2.35 + (b.wid - 2.3) / 2, LAUNCH = { len: 7.6, wid: 2.3 };
export const KNOTS = 1.944;

export class Game {
  constructor(scene, track, city, water, fx, audio, hud, boat) {
    Object.assign(this, { scene, track, city, water, fx, audio, hud });
    this.player = {}; this.board(boat);
    this.heli = { obj: B.helicopter(), s: 60, d: 0, bank: 0 }; scene.add(this.heli.obj);
    this.pool = { cop: [], officer: [] };
    this.offGeo = B.officerGeo();
    this.cops = []; this.props = []; this.wrecks = []; this.bodies = []; this.flash = 0; this.shake = 0; this.hurt = 0;
    this.mode = 'menu'; this.time = 0; this.play = 'chase'; this.esc = new Escape(this); this.fleeing = false; // the escape has rules of its own; everything else shares the open canal
    this.reset(true);
  }
  // Step into another boat. Only ever done at the quay or on the menu.
  board(id) {
    const p = this.player, o = takeOut(id); if (p.obj) { this.scene.remove(p.obj); o.position.copy(p.obj.position); o.rotation.copy(p.obj.rotation); }
    p.obj = o; p.spec = o.userData.spec; o.rotation.order = 'YXZ'; o.visible = true; o.userData.body.userData.mats.u.uChar.value = 0; this.scene.add(o);
  }
  // Everything a run can throw at you, built and shown to the graphics card once while the loading screen is still up,
  // so that nothing has to be made in the middle of a chase. Yields after every piece; what it leaves in `shown` wants drawing.
  *stock(shown) {
    const show = (o, home) => { o.traverse(q => { if (q.isMesh && q.frustumCulled) { q.frustumCulled = false; q.userData.culled = true; } }); o.visible = true; this.scene.add(o); shown.push([o, home]); };
    for (const [key, make] of wares()) { const o = make(); show(o, this.esc.pool[key] ||= []); yield; }
    for (let k = 0; k < 3; k++) { show(B.policeBoat(), this.pool.cop); yield; }
    for (let k = 0; k < 2; k++) show(solidMesh(this.offGeo), this.pool.officer); yield;
    for (let v = 0; v < 4; v++) for (let k = 0; k < 3; k++) show(solidMesh(B.debrisGeo(v)), this.pool['bit' + v] ||= []); yield;
    for (const f of [B.crateGeo, () => B.buoyGeo(true), () => B.buoyGeo(false), () => B.swimmerGeo(0), () => B.swimmerGeo(1)]) { show(solidMesh(f()), null); yield; }
  }
  unshow(shown) { for (const [o, home] of shown) { o.traverse(q => { if (q.userData.culled) { q.frustumCulled = true; delete q.userData.culled; } }); if (home) { this.scene.remove(o); home.push(o); } else this.kill(o); } shown.length = 0; }
  take(kind, make) { const o = (this.pool[kind] ||= []).pop() || make(); o.visible = true; o.userData.gone = false; if (o.userData.body) this.mend(o); o.rotation.order = 'YXZ'; this.scene.add(o); return o; }
  kill(o) { this.scene.remove(o); const m = o.userData.mats; if (m) { m.main.dispose(); m.low.dispose(); m.depth.dispose(); } }
  toss(q) { q.pool ? this.give(q.pool, q.obj) : this.kill(q.obj); }
  give(kind, o) { this.scene.remove(o); (this.pool[kind] ||= []).push(o); }

  reset(menu = false) {
    for (const c of this.cops) this.give('cop', c.obj); this.event?.end(); this.event = null; for (const p of this.props) this.toss(p); for (const w of this.wrecks) if (w.pool) this.give(w.pool, w.obj); for (const b of this.bodies) b.pool ? this.give(b.pool, b.obj) : this.kill(b.obj);
    this.cops = []; this.props = []; this.wrecks = []; this.bodies = []; this.esc.clear(); this.fleeing = !menu && this.play === 'escape';
    const p = this.player, obj = p.obj; obj.rotation.order = 'YXZ'; obj.visible = true; obj.userData.gone = false; this.mend(obj); p.ride = null; obj.userData.body.userData.mats.u.uChar.value = 0;
    Object.assign(p, { s: menu ? 210 : 24, d: 0, psi: 0, beta: 0, v: menu ? 24 : 16, vd: 0, kick: 0, y: 0, vy: 0, air: false, airT: 0, ramp: null, pitch: 0, roll: 0, steer: 0, hull: 100, boost: 45, boosting: false, safe: 0, dead: false, caught: false, crash: false, dip: 0, spin: 0, x: 0, z: 0, th: 0, on: null, dry: false, done: false });
    this.score = 0; this.dist = 0; this.takedowns = 0; this.jumps = 0; this.near = 0; this.combo = 1; this.comboT = 0; this.heat = 1; this.heatXP = 0; this.time = 0;
    this.slow = 1; this.slowWant = 1; this.slowT = 0; this.copT = menu ? 2 : 3.2; this.mineT = 6; this.chunkDone = menu ? 4 : 0; this.cine = null; this.endT = 0; this.focus = null; this.bestAir = 0; this.pressure = 0;
    this.fx.clear(); this.water.reset(); this.flash = 0; this.hurt = 0; this.shake = 0; U.uBlueC.value.set(0, 0, 0);
  }
  start() { this.mode = 'run'; this.reset(false); if (this.fleeing) this.esc.begin(); else this.event = new (GAMES[this.play] || Surprises)(this); }

  // ---------------------------------------------------------------- helpers
  award(points, label, big = false, extend = true) {
    if (this.mode !== 'run') return;
    const got = Math.round(points * this.combo); this.score += got;
    if (label) this.hud.callout(label, '+' + got.toLocaleString('en-US'), big);
    if (extend) { this.combo = Math.min(8, this.combo + (big ? 1 : .5)); this.comboT = 6; }
  }
  addBoost(n) { this.player.boost = clamp(this.player.boost + n, 0, 100); }
  damage(n, why, side = R() < .5 ? -1 : 1, along = rnd(-.3, .3)) {
    const p = this.player; if (this.mode !== 'run' || p.safe > 0 || p.dead || p.done) return;
    const raw = n; n *= p.spec.hurt; p.hull -= n; this.hurt = Math.min(1, this.hurt + n / 22); p.safe = .35; if (raw >= 5) { this.combo = 1; this.comboT = 0; }
    this.dent(p.obj, side * p.spec.wid * .5, along * p.spec.len, clamp(raw / 16, .18, .8)); this.hud.hurt(); if (p.hull <= 0) { p.hull = 0; this.sinkPlayer(); }
  }
  place(e, lift = 0) { // canal space -> world, riding the swell
    const w = this.track.at(e.s, e.d, e._w || (e._w = {})); e.x = w.x; e.z = w.z; e.th = w.th;
    const h = e.ride ? e.ride.y : swell(w.x, w.z, U.uTime.value) * (e.air ? 0 : 1);
    e.obj.position.set(w.x, e.y + h + lift, w.z); return w;
  }
  // Buoyancy: four corners of the hull feel the water; weight, damping and speed decide how she answers.
  float(e, len, wid, mass, v, dt) {
    if (e.x === undefined) this.place(e); // first moment afloat
    const f = e.ride || (e.ride = { y: 0, vy: 0, p: 0, r: 0, vp: 0, vr: 0 }), t = U.uTime.value, h = e.th + (e.psi ?? e.yaw ?? 0), fx = Math.sin(h), fz = -Math.cos(h), at = (a, b) => chop(e.x + fx * a - fz * b, e.z + fz * a + fx * b, t, this.wakes, e);
    if (e.air || e.ramp) { f.y = damp(f.y, 0, 6, dt); f.p = damp(f.p, 0, 3, dt); f.r = damp(f.r, 0, 3, dt); f.vy = f.vp = f.vr = 0; return f; }
    const B = at(len * .40, 0), S = at(-len * .38, 0), Lf = at(0, -wid * .55), Rt = at(0, wid * .55), q = clamp(v / 30, 0, 1.4), n = dt > .012 ? 2 : 1, d = dt / n, k = 150 / mass, c = (8.5 - 2.8 * q) / Math.sqrt(mass); // planing hulls are stiff and lightly damped: they skip
    for (let i = 0; i < n; i++) { const lift = B * .36 + S * .24 + (Lf + Rt) * .20; f.vy += ((lift * (1 + .5 * q) - f.y) * k - f.vy * c) * d; if (f.y > .22 && f.vy > 0) f.vy -= 14 * d; f.y += f.vy * d; f.vp += ((Math.atan2(B - S, len * .78) * 1.5 - f.p) * k * .8 - f.vp * c) * d; f.p += f.vp * d; f.vr += ((Math.atan2(Lf - Rt, wid * 1.1) * .8 - f.r) * k * .7 - f.vr * c * .9) * d; f.r += f.vr * d; }
    f.y = clamp(f.y, -.35, .55); f.p = clamp(f.p, -.22, .22); f.r = clamp(f.r, -.25, .25);
    if (f.vy < -1.05 && f.y < .06 && v > 20 && this.time - (e.slapT || 0) > .3) { e.slapT = this.time; this.fx.splash(e.x + fx * len * .25, e.z + fz * len * .25, .38, fx * v * .5, fz * v * .5); if (e === this.player) { this.audio.splash(.22); this.shake = Math.max(this.shake, .22); } }
    return f;
  }
  // A knock leaves a mark: buckled plates and bare metal where it landed. x, z in boat space.
  dent(obj, x, z, k) { const u = obj.userData.body.userData.mats.u.uDent.value; let i = u.findIndex(d => d.w > 0 && Math.abs(d.x - x) < .8 && Math.abs(d.z - z) < 1.1); if (i < 0) i = u.findIndex(d => d.w <= 0); if (i < 0) i = Math.floor(R() * u.length); const d = u[i]; d.set(x || .01, .45 + R() * .25, z, clamp((d.w > 0 ? d.w : 0) + k, .15, 1)); }
  mend(obj, k = 1) { for (const d of obj.userData.body.userData.mats.u.uDent.value) d.w = k >= 1 ? 0 : Math.max(0, d.w - k); }
  rampAt(s, d, w = 1.2) { for (const p of this.props) if (p.kind === 'ramp') { const u = (s - (p.s - p.len / 2)) / p.len; if (u >= 0 && u <= 1.02 && Math.abs(d - p.d) < p.w + w * .5) return { p, u, h: p.h * (.55 * u + .45 * u * u), slope: p.h / p.len * (.55 + .9 * u) }; } return null; }
  // Shared vertical motion for any planing boat. Returns 'launch' or 'land' on transitions.
  vertical(e, v, dt) {
    const r = this.rampAt(e.s + 2.2, e.d);
    if (!e.air) {
      if (r && (e.ramp || r.h < 1.0)) { e.ramp = r.p; e.y = damp(e.y, Math.max(0, r.h - .02), 24, dt); e.slope = r.slope; return null; }
      if (e.ramp) { e.ramp = null; e.air = true; e.airT = 0; e.vy = Math.max(11, v * .30); e.y = Math.max(e.y, 2.6); return 'launch'; }
      e.slope = 0; e.y = damp(e.y, 0, 7, dt); return null;
    }
    e.airT += dt; e.vy -= GRAV * dt; e.y += e.vy * dt;
    if (e.y <= 0 && e.vy < 0) { e.y = -.25; e.air = false; const hit = -e.vy; e.vy = 0; e.landV = hit; return 'land'; }
    return null;
  }

  // ---------------------------------------------------------------- world population
  populate() {
    const p = this.player, upTo = Math.floor(p.s / CHUNK) + 5;
    for (let i = this.chunkDone; i <= upTo; i++) if (i >= 1) this.fill(i);
    this.chunkDone = Math.max(this.chunkDone, upTo + 1);
    for (let k = this.props.length - 1; k >= 0; k--) if (this.props[k].s < p.s - 40 || this.props[k].gone) { this.toss(this.props[k]); this.props.splice(k, 1); }
  }
  prop(kind, geo, s, d, o = {}) {
    const obj = o.obj || solidMesh(geo); obj.rotation.order = 'YXZ'; this.scene.add(obj);
    const e = { kind, s, d, y: 0, vs: 0, vd: 0, yaw: 0, yawV: 0, roll: 0, len: 5, wid: 1.6, mass: 1, hit: 0, obj, ph: R() * 6, ...o }; this.props.push(e); return e;
  }
  fill(i) {
    const T = this.city.town, plan = this.track.plan(i), r = rng(this.track.seed * 7 + i * 57 + 1), s0 = plan.s0, hw = s => this.track.half(s), early = i < 3;
    const busy = [], free = (s, len) => { if (plan.bridge && Math.abs(s - plan.sb) < 9 + len / 2) return false; for (const b of busy) if (Math.abs(b - s) < 9) return false; busy.push(s); return true; };
    if (plan.ramp) { const q = plan.ramp; this.prop('ramp', B.rampGeo(q.len, q.w, q.h), q.s, q.d, { len: q.len, w: q.w, h: q.h, wid: q.w * 2, mass: 99 }); busy.push(q.s, q.s - 8, q.s + 8); for (let k = 0; k < 3; k++) busy.push(plan.sb + 14 + k * 8); }
    const lane = (s, m) => r.range(-1, 1) * (hw(s) - m), few = this.event?.few ?? 1; // some events ask for emptier water
    if (!early) {
      const lvl = Math.min(1, i / 40);
      if (r.chance((.32 + lvl * .22) * few)) { const s = s0 + r.range(8, 56), side = r.chance(.5) ? 1 : -1; if (free(s, 9)) this.prop('barge', B.bargeGeo(r.int(0, 2)), s, side * (hw(s) - r.range(1.5, 3.4)), { len: 9.2, wid: 2.6, mass: 6, yaw: r.range(-.08, .08), vs: r.chance(.4) ? r.range(2, 5) : 0 }); }
      if (r.chance(.42 * few)) { const s = s0 + r.range(8, 56); if (free(s, 10)) this.prop('gondola', T.sampans ? B.sampanGeo(r.int(0, 3)) : B.gondolaGeo(r.int(0, 1)), s, lane(s, 1.8), { len: 9.6, wid: 1.4, mass: .8, yaw: r.range(-.12, .12), vs: r.range(.8, 2) }); }
      if (r.chance((.24 + lvl * .25) * few)) { const s = s0 + r.range(8, 56), on = r.chance(.45 + lvl * .2); if (free(s, 8)) this.prop('taxi', B.taxiGeo(), s, (on ? -1 : 1) * r.range(1.2, hw(s) - 2.4), { len: 8.2, wid: 2.3, mass: 1.6, yaw: on ? Math.PI : 0, vs: on ? -8 : 10, moving: true }); }
      if (r.chance(.13)) { const s = s0 + r.range(10, 54); if (free(s, 2)) this.prop('life', B.lifeGeo(), s, lane(s, 2.4), { pick: true, len: 2, wid: 2 }); }
    }
    for (let k = r.int(0, 2); k > 0; k--) { const s = s0 + r.range(4, 60), side = r.chance(.5) ? 1 : -1; if (free(s, 5)) this.prop('row', T.sampans && r.chance(.75) ? B.sampanGeo(r.int(0, 3)) : B.rowGeo(r.int(0, 3)), s, side * (hw(s) - 1.1), { len: 4.8, wid: 1.5, mass: .45, yaw: r.range(-.1, .1) }); }
    if (i > 1 && r.chance(.42)) { const s = s0 + r.range(10, 54); if (free(s, 2)) this.prop('bottle', B.bottleGeo(), s, lane(s, 2.4), { pick: true, len: 2, wid: 2 }); }
  }

  // ---------------------------------------------------------------- player
  updatePlayer(dt, input) {
    const p = this.player, tr = this.track, B0 = p.spec;
    p.safe = Math.max(0, p.safe - dt);
    if (p.dead) { p.v = damp(p.v, 0, 1.4, dt); p.s += p.v * dt; return; }
    let steer = input.steer, want = input.boost;
    if (this.mode === 'menu' || this.auto || p.done) { const a = this.autopilot(); steer = a.steer; want = a.boost; }
    p.steer = damp(p.steer, steer, 9, dt);
    p.boosting = want && p.boost > 0 && !p.dead && (p.boosting || p.boost > 6);
    if (p.boosting) { p.boost = Math.max(0, p.boost - 24 * B0.drain * dt); } else p.boost = Math.min(100, p.boost + 2.2 * dt);
    const top = this.event?.hold > 0 ? .01 : p.done ? 15 : p.boosting ? B0.boost : B0.cruise + Math.min(5, this.dist / 1800);
    const drag = clamp(p.v / top) ** 2, acc = (p.boosting ? 24 - 8 * drag : p.v > top ? 7 : 15 - 6 * drag) * B0.accel; if (!p.air) p.v -= Math.abs(p.steer) * Math.max(0, p.v - 22) * .10 * dt; p.v += clamp(top - p.v, -acc * dt, acc * dt);
    if (input.brake && !p.air) p.v = Math.max(12, p.v - 24 * dt);
    const grip = p.air ? .25 : 1, ds = this.helm(dt, grip, p.air ? .4 : 3.4, (vn, sd, w, fx, fz) => {
      this.audio.crash(clamp(vn / 14, .3, 1)); this.shake = Math.max(this.shake, vn * .045); this.damage(clamp((vn - 3) * 1.25, 1, 16), 'wall', sd, -.24); p.v *= 1 - clamp(vn * .022, 0, .4); this.fx.splash(w.x, w.z, clamp(vn * .09, .4, 1.3), fx * p.v * .5, fz * p.v * .5);
    }, 4.5);
    if (this.mode === 'run') { this.dist += ds; this.score += ds * 1.0; }
    const ev = this.vertical(p, p.v, dt);
    if (ev === 'launch') this.launch();
    if (ev === 'land') this.land();
    this.pose(dt, top, grip);
  }
  // The wheel turns the bow, the hull follows a moment later (at rate `follow`), and the quays stop both.
  // `hit` hears about anything harder into a wall than `hard` metres a second; the way made along the canal comes back.
  helm(dt, grip, follow, hit, hard, quick = 1) {
    const p = this.player, tr = this.track, B0 = p.spec, k = tr.curve(p.s), turn = 1.55 * B0.turn * quick * (1 - .22 * clamp((p.v - 30) / 15));
    p.psi += (p.steer * turn * grip - k * p.v) * dt - p.psi * (1.0 - Math.abs(p.steer) * .55) * 1.55 * dt * grip; p.psi = clamp(p.psi, -.85, .85);
    p.beta = damp(p.beta, p.psi, follow, dt); p.kick = damp(p.kick, 0, 2.6, dt);
    p.vd = p.v * Math.sin(p.beta) + p.kick; const ds = p.v * Math.cos(p.beta) * dt / Math.max(.3, 1 - k * p.d); p.s += ds; p.d += p.vd * dt;
    // canal walls
    const lim = tr.half(p.s) - B0.wid / 2 - .1;
    if (p.air) { // a boat in flight stays over its canal
      const e = Math.abs(p.d) - (lim - 1.6), sd = Math.sign(p.d); if (e > 0) { p.d = sd * Math.min(lim, Math.abs(p.d) - e * Math.min(1, dt * 7)); p.beta = damp(p.beta, 0, 7, dt); p.psi = damp(p.psi, 0, 5, dt); p.kick = 0; }
    } else if (Math.abs(p.d) > lim) {
      const sd = Math.sign(p.d), vn = p.vd * sd; p.d = sd * lim;
      if (vn > 0) {
        const w = tr.at(p.s, sd * (lim + 1), {}); const fx = Math.sin(w.th), fz = -Math.cos(w.th);
        if (vn > hard) hit(vn, sd, w, fx, fz);
        this.fx.scrape(w.x, .7, w.z, fx * p.v, fz * p.v, vn > hard ? 2 : .5); p.kick = -sd * Math.min(6, vn * .55); p.beta *= .2; p.psi = p.psi * sd > 0 ? -sd * .06 : p.psi; this.scrapeT = .15;
      }
    }
    return ds;
  }
  // attitude, buoyancy, engine and spray
  pose(dt, top, grip) {
    const p = this.player, B0 = p.spec;
    const accel = (p.boosting ? .055 : 0) + clamp((top - p.v) * .004, -.05, .05), chop = p.air ? 0 : Math.sin(this.time * 9.3) * .010 + Math.sin(this.time * 14.7) * .007;
    const pt = p.air ? clamp(p.vy * .030, -.34, .30) : p.ramp ? Math.atan(p.slope) : (.050 + accel) * B0.pitch + chop * clamp(p.v / 30) * (B0.lean > 1 ? 1.8 : 1);
    p.pitch = damp(p.pitch, pt, p.air ? 3.2 : 8, dt); p.roll = damp(p.roll, -p.steer * .24 * B0.lean * grip - p.kick * .02 + (p.air ? Math.sin(p.airT * 2) * .05 : Math.sin(this.time * 6.1) * .014), 6, dt);
    const fl = this.float(p, B0.len, B0.wid, .55 + B0.tough * .17, p.v, dt); this.place(p, .04); p.obj.rotation.set(p.pitch + fl.p, -(p.th + p.psi), p.roll + fl.r);
    const gear = p.obj.userData.body.userData.mats.u.uGear.value; gear.x = (gear.x + dt * (22 + p.v * 2.1 + (p.boosting ? 40 : 0) + (p.air ? 50 : 0))) % 6.28318; gear.y = damp(gear.y, -p.steer * .42, 10, dt);
    if (!p.air && !p.dry) { const h = p.th + p.psi; const X = Math.sin(h), Zz = -Math.cos(h); this.fx.wake(p.x, p.y, p.z, X, Zz, p.v, p.steer, dt, (p.ramp ? .4 : p.boosting ? 1.5 : this.mode === 'menu' ? .3 : 1) * (B0.spray || 1), 1, B0.wid / 2 - .03, B0.stern); if (B0.plume && !p.ramp) this.fx.plume(p.x - X * B0.stern, p.y, p.z - Zz * B0.stern, X, Zz, p.v, dt, B0.plume * (p.boosting ? 1.6 : this.mode === 'menu' ? .25 : .8)); }
    this.engineFx(p, B0, dt);
    if (p.hull < 35 && this.mode === 'run') { const h = p.th + p.psi; this.fx.smokeTrail(p.x - Math.sin(h) * 2.6, p.y + 1.1, p.z + Math.cos(h) * 2.6, Math.sin(h) * p.v, -Math.cos(h) * p.v, dt, 1.4 - p.hull / 35); }
  }
  // smoke from the tug's funnel, fire from the hydroplane's stub exhausts
  engineFx(p, b, dt) {
    const o = p.obj, q = this._v || (this._v = new THREE.Vector3()), vx = Math.sin(p.th) * p.v, vz = -Math.cos(p.th) * p.v;
    if (b.funnel) { o.updateMatrixWorld(); q.set(...b.funnel).applyMatrix4(o.matrixWorld); this.fx.funnel(q.x, q.y, q.z, vx, vz, dt, p.boosting ? 2.2 : 1); }
    if (b.stubs && (p.boosting || Math.random() < .10)) { o.updateMatrixWorld(); const n = dt * (p.boosting ? 170 : 26); for (let i = 0; i < Math.floor(n) + (Math.random() < n % 1); i++) { q.set((Math.random() < .5 ? -1 : 1) * .57, 1.11, -1.42 + .30 * Math.floor(Math.random() * 6)).applyMatrix4(o.matrixWorld); this.fx.stub(q.x, q.y, q.z, vx, vz); } }
  }
  launch() {
    const p = this.player, plan = this.track.plan(Math.floor((p.s + 16) / CHUNK)); this.audio.launch(); p.v = Math.max(p.v, 33); p.vy *= p.spec.fly;
    if (this.mode === 'run') {
      this.jumps++; const side = Math.sign(p.d) || 1, sb = plan.bridge ? plan.sb : p.s + 18;
      this.cine = { t: 0, s: sb + rnd(15, 18), d: clamp(p.d - side * 5.2, -6, 6), y: rnd(1.1, 1.5), at: sb - 9, side, live: false }; this.setSlow(.62, 9);
    }
  }
  land() {
    const p = this.player, k = clamp(p.landV / 11, .4, 1.4); this.audio.splash(k); this.shake = Math.max(this.shake, .55 * k); this.fx.splash(p.x, p.z, 1.6 * k, Math.sin(p.th) * p.v, -Math.cos(p.th) * p.v); this.water.addSplash(p.x, p.z, 3.4, .9 * k); this.water.addSplash(p.x + Math.sin(p.th) * 3, p.z - Math.cos(p.th) * 3, 2.6, .6 * k);
    if (p.airT > .7) { this.bestAir = Math.max(this.bestAir, p.airT); this.addBoost(22); this.award(500 + Math.round(p.airT * 200), 'Che volo!', true); }
    if (this.cine) { this.cine = null; this.setSlow(1, 0); this.cut = true; }
  }
  setSlow(k, t) { this.slowWant = k; this.slowT = t; }
  autopilot() {
    const p = this.player; if (p.air) return { steer: 0, boost: false }; const aim = this.event?.aim ?? null; let t = aim ?? Math.sin(this.time * .35) * 3.2, best = 1e9;
    for (const q of this.props) { const ds = q.s - p.s; if (ds < 2 || ds > 46) continue; if (q.pass || q.light) continue; if (q.pick) { if (ds < 40 && best > 1e8 && aim === null) t = q.d; continue; } if (q.kind === 'ramp') { if (this.auto) { t = q.d; best = 0; } else if (Math.abs(t - q.d) < 4.4) t = q.d + (q.d > 0 ? -5.4 : 5.4); continue; } if (Math.abs(q.d - t) < 3.6 && ds < best) { best = ds; t = q.d + (q.d > 0 ? -4.4 : 4.4); } }
    const lim = this.track.half(p.s + 14) - 2.2; t = clamp(t, -lim, lim);
    return { steer: clamp((t - p.d) * .30 - p.psi * 1.9 + this.track.curve(p.s + 6) * p.v * .6, -1, 1), boost: !!this.auto && !p.done && p.boost > 30 };
  }

  // ---------------------------------------------------------------- police
  spawnCop() {
    const p = this.player, ahead = R() < .45, s = ahead ? p.s + rnd(120, 150) : p.s - 30, lim = this.track.half(s) - 2;
    const c = { obj: this.take('cop', B.policeBoat), s, d: rnd(-lim, lim), vs: ahead ? 20 : p.v + 12, vd: 0, y: 0, vy: 0, air: false, ramp: null, yaw: 0, roll: 0, pitch: 0, stun: 0, hp: 2 + Math.floor(this.heat / 3), side: R() < .5 ? -1 : 1, st: ahead ? 'lead' : 'close', t: ahead ? 6 : 3, skill: rnd(.35, .8) + this.heat * .04, spin: 0, cool: 0, bumps: 0 };
    c.obj.userData.body.userData.mats.u.uChar.value = 0; this.cops.push(c);
  }
  updateCops(dt) {
    const p = this.player, tr = this.track, live = this.mode === 'run' && !p.dead;
    this.copT -= dt; const want = this.event?.police !== undefined && this.mode !== 'menu' ? this.event.police : this.mode === 'menu' ? 1 : Math.min(4, 1 + Math.floor((this.heat + 1) / 2));
    if (this.copT <= 0 && this.cops.length < want && !p.air) { this.spawnCop(); this.copT = Math.max(1.8, 6 - this.heat * .8); }
    for (let i = this.cops.length - 1; i >= 0; i--) {
      const c = this.cops[i], rel = c.s - p.s; c.t -= dt; c.cool -= dt; let wantRel = 10, wantD = c.d, latA = 9, latV = 7;
      if (c.stun > 0) { c.stun -= dt; c.vs = damp(c.vs, p.v * .8, .8, dt); c.vd = damp(c.vd, 0, .55, dt); c.spin = damp(c.spin, 0, 1.6, dt); }
      else {
        c.spin = damp(c.spin, 0, 4, dt);
        if (c.st === 'close') { wantRel = 6; wantD = p.d + c.side * 4.4; if (rel > -2.5 && rel < 14 || c.t < 0) { c.st = 'flank'; c.t = rnd(.8, 1.9); } }
        else if (c.st === 'flank') { wantRel = 2.0; wantD = p.d + c.side * 3.7; if (c.t < 0) { c.st = R() < .25 + this.heat * .11 ? 'ram' : 'lead'; c.t = c.st === 'ram' ? .95 : rnd(2.2, 4.5); } }
        else if (c.st === 'ram') { wantRel = 1.2; wantD = p.d; latA = 24; latV = 9.5; if (c.t < 0) { c.st = 'recover'; c.t = 1.3; c.side = Math.sign(c.d - p.d) || 1; } }
        else if (c.st === 'lead') { wantRel = 17; wantD = p.d + Math.sin(this.time * 1.1 + i * 2) * 2.4; latA = 6; latV = 4.6; if (c.t < 0 && rel < 40) { c.st = 'flank'; c.t = rnd(1, 2); c.side = Math.sign(c.d - p.d) || 1; } }
        else { wantRel = 12; wantD = p.d + c.side * 5; if (c.t < 0) { c.st = 'lead'; c.t = rnd(1.5, 3.5); } }
        if (!live && this.mode !== 'menu') { wantRel = 30; wantD = c.side * 4; } if (this.mode === 'menu') { wantRel = 19; wantD = -Math.sign(p.d || 1) * 2.6; }
        // steer round traffic, though not always in time
        for (const q of this.props) { const ds = q.s - c.s; if (q.pick || ds < -3 || ds > 14 + 22 * c.skill) continue; if (q.kind === 'ramp') { if (ds > 6 && Math.abs(c.d - q.d) < 4 && ds < 26) wantD = q.d; continue; } if (Math.abs(q.d - wantD) < 3.3) wantD = q.d + (q.d > 0 ? -3.9 : 3.9); }
        const lim = tr.half(c.s + 8) - 1.9; wantD = clamp(wantD, -lim, lim);
        const vT = p.v + clamp((wantRel - rel) * 1.15, -13, 15); c.vs += clamp(Math.max(8, vT) - c.vs, -17 * dt, 17 * dt);
        const vt = clamp((wantD - c.d) * 2.3, -latV, latV); c.vd += clamp(vt - c.vd, -latA * dt, latA * dt);
      }
      c.s += c.vs * dt; c.d += c.vd * dt;
      const lim = tr.half(c.s) - 1.25;
      if (Math.abs(c.d) > lim && c.y < 4.5) { const sd = Math.sign(c.d), vn = c.vd * sd; c.d = sd * lim; if (vn > 0) { const w = tr.at(c.s, sd * (lim + 1), {}); if (c.stun > 0 && vn > 5.2) { this.wreck(c, 'wall'); continue; } if (vn > 2.5) { this.fx.splash(w.x, w.z, .6, Math.sin(w.th) * c.vs * .4, -Math.cos(w.th) * c.vs * .4); this.fx.scrape(w.x, .7, w.z, Math.sin(w.th) * c.vs, -Math.cos(w.th) * c.vs, 1); } c.vd = -sd * vn * .3; } }
      const ev = this.vertical(c, c.vs, dt); if (ev === 'land') { this.fx.splash(c.x, c.z, 1.3, Math.sin(c.th) * c.vs, -Math.cos(c.th) * c.vs); this.water.addSplash(c.x, c.z, 3, .8); this.audio.splash(.4); } if (ev === 'launch') c.vs = Math.max(c.vs, 32);
      if (rel < -70 || rel > 260) { this.give('cop', c.obj); this.cops.splice(i, 1); continue; }
      const yaw = Math.atan2(c.vd, Math.max(10, c.vs)) * 1.25; c.yaw = damp(c.yaw, yaw + c.spin, 8, dt); c.roll = damp(c.roll, -c.vd * .022 - c.spin * .4, 6, dt); c.pitch = damp(c.pitch, c.air ? clamp(c.vy * .045, -.5, .75) : c.ramp ? Math.atan(c.slope) : .065 + Math.sin(this.time * 10 + i) * .012, c.air ? 3.4 : 8, dt);
      const fl = this.float(c, 7.8, 2.4, 1.1, c.vs, dt); this.place(c, .02); c.obj.rotation.set(c.pitch + fl.p, -(c.th + c.yaw), c.roll + fl.r); const gear = c.obj.userData.body.userData.mats.u.uGear.value; gear.x = (gear.x + dt * (24 + c.vs * 2.2)) % 6.28318; gear.y = damp(gear.y, clamp(-c.vd * .05, -.4, .4), 8, dt);
      if (!c.air) { const h = c.th + c.yaw; this.fx.wake(c.x, c.y, c.z, Math.sin(h), -Math.cos(h), c.vs, c.vd * .05, dt, rel > 60 ? .4 : .8); }
      if (live && !this.bump(c)) continue;
      // near miss
      if (live && c.prevRel !== undefined && Math.sign(c.prevRel) !== Math.sign(rel) && Math.abs(c.d - p.d) < 3.6 && Math.abs(c.vs - p.v) > 8 && c.cool <= 0) this.nearMiss();
      c.prevRel = rel;
    }
    // strongest light bar tints the walls and water
    let b = null, bd = 60; for (const c of this.cops) { const q = Math.abs(c.s - p.s - 8); if (q < bd) { bd = q; b = c; } }
    const on = b ? (Math.sin(U.uTime.value * 26) > 0 ? 1 : .15) * (Math.floor(U.uTime.value * 4.6) % 2 ? 1 : .55) : 0; if (b) U.uBlueP.value.set(b.x, b.y + 3, b.z, .045); U.uBlueC.value.set(.4 * on, .9 * on, 4.2 * on);
  }
  bump(c) { // returns false if the cop was destroyed
    const p = this.player, ds = c.s - p.s, dd = c.d - p.d; if (Math.abs(c.y - p.y) > 1.7) { if (p.air && Math.abs(ds) < 4 && Math.abs(dd) < 2.2 && p.vy < 0 && c.y < p.y && p.y < 2.8) { p.vy = 6; this.wreck(c, 'stomp'); return false; } return true; }
    const LEN = LONG(p.spec), WID = WIDE(p.spec), K = p.spec.shove; if (Math.abs(ds) > LEN || Math.abs(dd) > WID) return true;
    const penS = LEN - Math.abs(ds), penD = WID - Math.abs(dd), mid = { x: (c.x + p.x) / 2, z: (c.z + p.z) / 2 }, fx = Math.sin(p.th) * p.v, fz = -Math.cos(p.th) * p.v;
    const thump = k => { if (c.cool > 0) return; c.cool = .28; this.audio.crash(k); this.shake = Math.max(this.shake, k * .6); this.fx.scrape(mid.x, .9, mid.z, fx, fz, 2 * k); this.fx.splash(mid.x, mid.z, .7 * k, fx * .6, fz * .6); };
    if (penD < penS * .55) {
      const n = Math.sign(dd) || 1, mine = (p.vd * n + (p.boosting ? 3 : 0)) * K + (K - 1) * .8, theirs = -c.vd * n; c.d += n * penD * .65; p.d -= n * penD * .35;
      if (mine + theirs > .4) {
        if (mine >= theirs - .5) { // we win the shove
          const fresh = c.cool <= 0; thump(.7); if (fresh) { c.hp -= K > 1.5 ? 2 : 1; c.bumps++; this.dent(c.obj, -n * 1.22, clamp(ds, -2.8, 2.8), .45); this.dent(p.obj, n * p.spec.wid * .5, clamp(-ds, -.35 * p.spec.len, .35 * p.spec.len), .16); this.award(60, null, false, false); this.addBoost(4); }
          c.vd = n * (6.2 + Math.abs(p.vd) * .75 + (p.boosting ? 4 : 0)) * (.55 + .45 * K); c.stun = .85; c.spin = n * rnd(.25, .5) * (ds > 0 ? 1 : -1); p.kick -= n * 1.6; c.st = 'recover'; c.t = 1; if (c.hp <= 0) { this.wreck(c, 'ram'); return false; }
        } else { const fresh = c.cool <= 0; thump(.8); if (fresh) this.damage(4 + this.heat * .8, 'ram', n, 0); p.kick -= n * (4.5 + Math.abs(c.vd) * .45); c.vd = n * 2; c.st = 'recover'; c.t = 1.4; c.side = n; }
      }
    } else if (ds > 0) { // nose into their transom
      const rel = p.v - c.vs; c.s += penS * .8; p.s -= penS * .2;
      if (p.boosting && rel > 3) { thump(1); this.wreck(c, 'boost'); return false; }
      if (rel > .5) { thump(.65); this.dent(c.obj, rnd(-.7, .7), 3.7, .6); this.dent(p.obj, rnd(-.4, .4), -p.spec.len * .44, .25); c.vs += 7 + rel; c.stun = .7; c.vd += (R() < .5 ? -1 : 1) * rnd(4, 7.5); c.spin = rnd(-.6, .6); p.v -= 2.5; if (--c.hp <= 0) { this.wreck(c, 'ram'); return false; } }
    } else { c.s -= penS * .8; p.s += penS * .2; const rel = c.vs - p.v; if (rel > 1) { const fresh = c.cool <= 0; thump(.6); if (fresh) this.damage(3 + this.heat * .5, 'rear', rnd(-.6, .6), .46); p.v += 2; c.vs = p.v - 6; p.kick += rnd(-2, 2); c.st = 'recover'; c.t = 1; } }
    return true;
  }
  wreck(c, how) {
    const i = this.cops.indexOf(c); if (i >= 0) this.cops.splice(i, 1);
    const p = this.player, fx = Math.sin(c.th), fz = -Math.cos(c.th), rx = -fz, rz = fx, near = c.s - p.s < 80 && c.s - p.s > -20;
    const w = { obj: c.obj, pool: 'cop', x: c.x, y: Math.max(.6, c.y + .5), z: c.z, vx: fx * c.vs * .72 + rx * c.vd * .3, vy: rnd(6.5, 10), vz: fz * c.vs * .72 + rz * c.vd * .3, ax: rnd(2, 5) * (R() < .7 ? 1 : -1), ay: rnd(-2.5, 2.5), az: rnd(3, 6) * Math.sign(-c.vd || 1), t: 0, wet: 0, s: c.s };
    w.obj.userData.gone = true; w.obj.userData.body.userData.mats.u.uChar.value = .72; this.wrecks.push(w); this.boom(c.x, 1.0, c.z, 1.15, fx * c.vs * .5, fz * c.vs * .5);
    for (let k = 0; k < 2; k++) { const o = this.take('officer', () => solidMesh(this.offGeo)); this.bodies.push({ obj: o, pool: 'officer', x: c.x + rx * (k ? 1 : -1), y: 2.2, z: c.z + rz * (k ? 1 : -1), vx: fx * c.vs * .55 + rx * (k ? 5 : -5), vy: rnd(8, 12), vz: fz * c.vs * .55 + rz * (k ? 5 : -5), ax: rnd(-6, 6), ay: rnd(-3, 3), az: rnd(-4, 4), t: 0, float: true }); }
    for (let k = 0; k < 9; k++) { const v = k % 4; const o = this.take('bit' + v, () => solidMesh(B.debrisGeo(v))); this.bodies.push({ obj: o, pool: 'bit' + v, x: c.x, y: 1.2, z: c.z, vx: fx * c.vs * .5 + rnd(-9, 9), vy: rnd(5, 15), vz: fz * c.vs * .5 + rnd(-9, 9), ax: rnd(-9, 9), ay: rnd(-9, 9), az: rnd(-9, 9), t: 0 }); }
    if (this.mode === 'run' && near) {
      this.takedowns++; this.addBoost(35); p.hull = Math.min(100, p.hull + 6 * p.spec.hurt); const text = { wall: 'Affondato!', ram: 'Affondato!', boost: 'Speronato!', stomp: 'Dal cielo!', traffic: 'Che botto!', mine: 'Fuoco amico!' }[how]; this.award(how === 'stomp' ? 2500 : how === 'boost' ? 1500 : 1000, text, true);
      this.focus = { w, t: 1.25 }; if (!this.cine) this.setSlow(.38, .95); p.safe = Math.max(p.safe, 1.1); this.heatXP++; const need = 1 + this.heat; if (this.heatXP >= need && this.heat < 5) { this.heat++; this.heatXP = 0; this.hud.heat(this.heat); this.audio.alarm(); }
    }
  }
  boom(x, y, z, k, vx = 0, vz = 0) {
    this.fx.explode(x, y, z, k, vx, vz); this.water.addSplash(x, z, 3.6 * k, 1.1); U.uFlashP.value.set(x + vx * .1, y + 2.5, z + vz * .1, .0045); this.flash = 1; this.flashK = k;
    const p = this.player, d = Math.hypot(x - p.x, z - p.z); this.shake = Math.max(this.shake, clamp(1.1 - d / 60, 0, 1) * k); this.audio.explode(clamp(1.15 - d / 110, .15, 1) * k);
  }
  nearMiss() { this.near++; this.addBoost(12); this.award(150, 'Per un pelo!'); this.audio.whoosh(); }
  sinkPlayer() {
    const p = this.player; p.dead = true; this.endT = 0; this.boom(p.x, 1.2, p.z, 1.4, Math.sin(p.th) * 10, -Math.cos(p.th) * 10); this.setSlow(.4, 1.6); this.cine = null; this.audio.engineOff(); p.obj.userData.body.userData.mats.u.uChar.value = .55;
    this.wrecks.push({ obj: p.obj, pool: null, player: true, x: p.x, y: .8, z: p.z, vx: Math.sin(p.th) * p.v * .55, vy: 8.5, vz: -Math.cos(p.th) * p.v * .55, ax: 2.4, ay: 1.0, az: 3.2, t: 0, wet: 0, s: p.s });
    for (let k = 0; k < 10; k++) { const v = k % 2 ? 3 : 2, o = this.take('bit' + v, () => solidMesh(B.debrisGeo(v))); this.bodies.push({ obj: o, pool: 'bit' + v, x: p.x, y: 1.2, z: p.z, vx: rnd(-9, 9) + Math.sin(p.th) * 10, vy: rnd(5, 14), vz: rnd(-9, 9) - Math.cos(p.th) * 10, ax: rnd(-9, 9), ay: rnd(-9, 9), az: rnd(-9, 9), t: 0 }); }
  }

  // ---------------------------------------------------------------- traffic, pickups, mines
  updateProps(dt) {
    const p = this.player, tr = this.track, live = this.mode === 'run' && !p.dead, t = U.uTime.value;
    for (const q of this.props) {
      const rel = q.s - p.s;
      if (q.kind === 'ramp') { if (!q.set) { this.place(q); q.obj.rotation.set(0, -q.th, 0); q.set = true; } if (live && !p.air && !p.ramp) { const u = (p.s + 3 - (q.s - q.len / 2)) / q.len, dd = p.d - q.d; if (u > .32 && u < 1.15 && Math.abs(dd) < q.w + 1.1) { const n = Math.sign(dd) || 1; p.d = q.d + n * (q.w + 1.1); p.kick = Math.max(p.kick * n, 2) * n; } } q.prev = rel; continue; }
      if (q.pass) { if (!q.set) { this.place(q); q.obj.position.y = 0; q.obj.rotation.set(0, -q.th, 0); q.set = true; } continue; }
      if (q.fall) { q.y += q.vy * dt; q.vy -= GRAV * dt; if (q.y <= 0) { q.y = 0; q.fall = false; this.place(q); const k = q.mass > 3 ? 2 : 1; this.fx.splash(q.x, q.z, .9 * k); this.water.addSplash(q.x, q.z, 1.8 * k, .7); if (k > 1 && Math.abs(rel) < 60) { this.audio.splash(.7); this.shake = Math.max(this.shake, .3); } } }
      if (q.hit > 0) { q.vd = damp(q.vd, 0, 1.3, dt); q.vs = damp(q.vs, 0, 1.1, dt); q.yawV = damp(q.yawV, 0, 1.0, dt); q.roll = damp(q.roll, 0, 1.2, dt); }
      else if (q.moving) { const lim = tr.half(q.s + Math.sign(q.vs) * 8) - 2.1; if (Math.abs(q.d) > lim) q.d = damp(q.d, Math.sign(q.d) * lim, 1.5, dt); if (Math.abs(rel) < 120) this.fx.wake(q.x || 0, 0, q.z || 0, Math.sin((q.th || 0) + q.yaw), -Math.cos((q.th || 0) + q.yaw), Math.abs(q.vs) + 6, 0, dt, .25); }
      q.s += q.vs * dt; q.d += q.vd * dt; q.yaw += q.yawV * dt; if (q.vy2) { q.y += q.vy2 * dt; q.vy2 -= GRAV * dt; if (q.y < 0) { q.y = 0; q.vy2 = 0; this.fx.splash(q.x, q.z, .8); this.water.addSplash(q.x, q.z, 2, .5); } }
      const lim = tr.half(q.s) - q.wid / 2; if (q.hit && Math.abs(q.d) > lim) { q.d = Math.sign(q.d) * lim; q.vd *= -.4; }
      this.place(q); const bob = Math.sin(t * 1.7 + q.ph) * .03;
      if (q.pick) { q.obj.rotation.set(0, t * 1.6 + q.ph, 0); q.obj.position.y += .1 + Math.sin(t * 2.4 + q.ph) * .10; const s = 1.15 + Math.sin(t * 5) * .03; q.obj.scale.setScalar(s); } else q.obj.rotation.set(bob, -(q.th + q.yaw), bob * 1.4 + q.roll);
      if (!live && this.mode !== 'menu') continue;
      if (q.pick) { if (Math.abs(rel) < 4.6 && Math.abs(q.d - p.d) < (q.reach || 2.7) && p.y < 2) { if (q.take) { if (live) q.take(q); continue; } q.gone = true; if (q.kind === 'bottle') { this.addBoost(45); if (live) this.hud.callout('Prosecco!', 'boost', false); this.audio.pop(); for (let k = 0; k < 22; k++) this.fx.add(q.x, 1.4, q.z, Math.sin(p.th) * p.v * .7 + rnd(-3, 3), rnd(2, 8), -Math.cos(p.th) * p.v * .7 + rnd(-3, 3), rnd(.5, 1), .1, .4, 1, .93, .62, .9, { frame: 4, grav: 9, stretch: .03 }); } else { p.hull = Math.min(100, p.hull + 30); if (live) this.hud.callout('Salvagente!', 'hull repaired', false); this.audio.chime(); } } continue; }
      if (q.kind === 'mine') {
        const go = (e, isP) => { q.gone = true; this.boom(q.x, .8, q.z, .75); if (isP) { this.damage(15, 'mine'); p.kick += (Math.sign(p.d - q.d) || 1) * 6; p.v *= .8; } else this.wreck(e, 'mine'); };
        if (!q.fall) { if (Math.abs(rel) < 4.2 && Math.abs(q.d - p.d) < 1.9 && p.y < 1.2) { go(p, true); continue; } for (const c of this.cops) if (Math.abs(q.s - c.s) < 4.2 && Math.abs(q.d - c.d) < 1.8 && c.y < 1.2) { go(c, false); break; } }
        continue;
      }
      if (q.fall && q.y > 2.2) continue;
      // solid traffic
      const hit = (e, vs, vd, isP) => {
        const b = isP ? p.spec : LAUNCH, ds = q.s - e.s, dd = q.d - e.d, L = (b.len - .6 + q.len) / 2 - .4, Wd = (b.wid + .05 + q.wid) / 2 - .1; if (Math.abs(ds) > L || Math.abs(dd) > Wd || e.y > 1.3 + q.wid * .2) return false;
        const penS = L - Math.abs(ds), penD = Wd - Math.abs(dd), n = Math.sign(dd) || 1, rel = Math.abs(vs - q.vs), fresh = !q.cool || this.time - q.cool > .5; q.cool = this.time; const mx = (q.x + e.x) / 2, mz = (q.z + e.z) / 2, X = Math.sin(e.th) * vs, Z = -Math.cos(e.th) * vs, heavy = q.mass > 3;
        const side = penD < penS * .5 || Math.abs(dd) > Wd * .62; const f = 1 / (1 + q.mass * .5);
        if (heavy) { e.d -= n * penD; if (!side) e.s -= Math.min(penS, .6); } else { q.d += n * penD * .8; e.d -= n * penD * .2; }
        q.hit = 1; q.moving = false; q.vd += n * (5 + rel * .16) * f; q.vs += (vs - q.vs) * (side ? .25 : .62) * f; q.yawV += rnd(1.2, 2.6) * (ds > 0 ? n : -n) * f * 1.6; if (!heavy && !side) q.vy2 = rnd(3, 6) * f * 1.4; q.roll += n * .4 * f;
        if (fresh) { const k = clamp(rel / 32, .25, 1) * (heavy ? 1 : .6); this.audio.crash(k * (isP ? 1 : .4)); this.fx.splash(mx, mz, 1.0 * k + .3, X * .6, Z * .6); this.fx.scrape(mx, .8, mz, X, Z, 2 * k); this.water.addSplash(mx, mz, 2.2, .6); if (q.kind === 'barge') for (let j = 0; j < 26; j++) { const c = [[.95, .5, .12], [.9, .7, .15], [.8, .15, .12], [.45, .7, .2]][j % 4]; this.fx.add(q.x + rnd(-1, 1), 1.2, q.z + rnd(-2, 2), X * .5 + rnd(-5, 5), rnd(4, 11), Z * .5 + rnd(-5, 5), rnd(1, 1.7), .13, .12, ...c, 1, { frame: 5, grav: 13, drag: .3 }); }
          if (q.kind === 'gondola') { const h = q.th + q.yaw, o = this.take('officer', () => solidMesh(this.offGeo)); this.bodies.push({ obj: o, pool: 'officer', x: q.x - Math.sin(h) * 3, y: 1.6, z: q.z + Math.cos(h) * 3, vx: X * .3 + rnd(-3, 3), vy: 8, vz: Z * .3 + rnd(-3, 3), ax: 4, ay: 2, az: 1, t: 0, float: true }); }
          if (isP) { this.shake = Math.max(this.shake, .75 * k); this.damage(q.light ? 2 : side ? (heavy ? 7 : 3) : heavy ? 24 : 7, 'traffic'); p.v *= q.light ? .95 : side ? .93 : heavy ? .5 : .84; p.kick -= n * (heavy ? 6 : q.light ? .8 : 2.5); } }
        return true;
      };
      if (Math.abs(rel) < 14) { if (hit(p, p.v, p.vd, true)) q.touched = true; if (live && !q.light && q.prev > 0 && rel <= 0 && !q.touched && p.y < 2 && p.v > 24) { const gap = Math.abs(q.d - p.d) - (p.spec.wid + .05 + q.wid) / 2; if (gap < 1.35 && (q.kind !== 'row' || gap < .7)) this.nearMiss(); } }
      q.prev = rel; for (const c of this.cops) if (Math.abs(q.s - c.s) < 12 && !c.air) { if (hit(c, c.vs, c.vd, false)) { if (q.mass > 3 || c.stun > 0) { this.wreck(c, 'traffic'); break; } c.stun = Math.max(c.stun, .5); } }
    }
  }
  updateBodies(dt) {
    const t = U.uTime.value;
    for (let i = this.wrecks.length - 1; i >= 0; i--) {
      const w = this.wrecks[i]; w.t += dt; const o = w.obj;
      if (!w.wet) { w.vy -= GRAV * dt; w.x += w.vx * dt; w.y += w.vy * dt; w.z += w.vz * dt; o.rotation.x += w.ax * dt; o.rotation.y += w.ay * dt; o.rotation.z += w.az * dt; const c = this.track.locate(w.x, w.z, w.s); w.s = c.s; const lim = this.track.half(c.s) - 1.5; if (Math.abs(c.d) > lim) { const a = this.track.at(c.s, Math.sign(c.d) * lim, {}); w.x = a.x; w.z = a.z; const nx = Math.cos(a.th) * Math.sign(c.d), nz = Math.sin(a.th) * Math.sign(c.d), vn = w.vx * nx + w.vz * nz; if (vn > 0) { w.vx -= nx * vn * 1.4; w.vz -= nz * vn * 1.4; } }
        if (w.y < 0 && w.vy < 0) { w.wet = 1; this.fx.splash(w.x, w.z, 2.0, w.vx * .5, w.vz * .5); this.water.addSplash(w.x, w.z, 4, 1); this.audio.splash(.7); if (!w.player && R() < .55) this.boom(w.x, .8, w.z, .9, w.vx * .3, w.vz * .3); } }
      else { w.vx = damp(w.vx, 0, 2, dt); w.vz = damp(w.vz, 0, 2, dt); w.x += w.vx * dt; w.z += w.vz * dt; w.y = damp(w.y, w.t > 3 ? -3.2 : -.1, w.t > 3 ? .5 : 3, dt); o.rotation.x = damp(o.rotation.x, w.t > 3 ? Math.round(o.rotation.x / Math.PI) * Math.PI + .5 : Math.round(o.rotation.x / Math.PI) * Math.PI, 2, dt); o.rotation.z = damp(o.rotation.z, Math.round(o.rotation.z / Math.PI) * Math.PI + .15, 2, dt); }
      o.position.set(w.x, w.y, w.z); if (w.t < 6) this.fx.burn(w.x, Math.max(.3, w.y + .4), w.z, w.vx, w.vz, dt, w.wet ? .7 : 1);
      if (!w.player && (w.t > 9 || w.s < this.player.s - 45)) { this.give('cop', o); this.wrecks.splice(i, 1); }
    }
    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const b = this.bodies[i]; b.t += dt; const o = b.obj;
      if (!b.wet) { b.vy -= GRAV * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; o.rotation.x += b.ax * dt; o.rotation.y += b.ay * dt; o.rotation.z += b.az * dt; if (b.y < 0 && b.vy < 0) { b.wet = 1; this.fx.splash(b.x, b.z, b.float ? .7 : .35, b.vx * .3, b.vz * .3); this.water.addSplash(b.x, b.z, b.float ? 1.5 : 1, .4); } }
      else if (b.float) { b.vx = damp(b.vx, 0, 2.5, dt); b.vz = damp(b.vz, 0, 2.5, dt); b.x += b.vx * dt; b.z += b.vz * dt; b.y = -.25 + swell(b.x, b.z, t) + Math.sin(t * 3 + i) * .06; o.rotation.x = damp(o.rotation.x, 0, 3, dt); o.rotation.z = damp(o.rotation.z, 0, 3, dt); } else b.y -= dt * .5;
      o.position.set(b.x, b.y, b.z); if (b.t > (b.float ? 7 : 3.4)) { b.pool ? this.give(b.pool, o) : this.kill(o); this.bodies.splice(i, 1); }
    }
  }
  updateHeli(dt) {
    const h = this.heli, p = this.player, t = U.uTime.value; const ws = p.s + 52 + Math.sin(t * .31) * 14, wd = Math.sin(t * .43) * 8; const od = h.d; h.s = damp(h.s, ws, 1.2, dt); h.d = damp(h.d, wd, .8, dt); const w = this.track.at(h.s, h.d, h); h.bank = damp(h.bank, clamp((h.d - od) / Math.max(dt, 1e-3) * -.09, -.5, .5), 2, dt);
    h.obj.rotation.order = 'YXZ'; h.obj.position.set(w.x, 23 + Math.sin(t * .7) * 1.6, w.z); h.obj.rotation.set(-.16, -(w.th + Math.sin(t * .37) * .5), h.bank); h.obj.userData.rotor.rotation.y = t * 31; h.obj.userData.tail.rotation.x = t * 47;
    if (this.mode !== 'run' || p.dead || this.heat < 3) return; this.mineT -= dt; if (this.mineT < 0) { this.mineT = rnd(8.5, 12) - this.heat; const s = h.s + 6, lim = this.track.half(s) - 2.4; this.prop('mine', B.mineGeo(), s, clamp(p.d + rnd(-3.5, 3.5), -lim, lim), { y: 20, vy: 0, fall: true, len: 1, wid: 1 }); this.audio.beep(); }
  }

  // ---------------------------------------------------------------- frame
  update(real, input) {
    // time dilation eases in fast and out gently
    if (this.slowT > 0) { this.slowT -= real; if (this.slowT <= 0) this.slowWant = 1; } this.slow = damp(this.slow, this.slowWant, this.slowWant < this.slow ? 14 : 5, real);
    let dt = Math.min(real, .05) * this.slow; this.simDt = dt; this.time += dt; U.uTime.value += dt; this.cut = false;
    const p = this.player, n = dt > .02 ? 2 : 1;
    if (this.fleeing) this.esc.update(dt, input, real);
    else { this.populate(); for (let k = 0; k < n; k++) { this.updatePlayer(dt / n, input); this.updateCops(dt / n); } this.updateProps(dt); }
    this.event?.step(dt, real); this.updateBodies(dt); this.updateHeli(dt);
    if (this.cine?.live) for (const q of [...this.props, ...this.cops]) if (q.obj.visible && Math.abs(q.s - this.cine.s) < (q.len || 7) / 2 + 1.6 && Math.abs(q.d - this.cine.d) < (q.wid || 2.4) / 2 + 1.1 && q.y < 3) { q.obj.visible = false; (this.veiled ||= []).push(q.obj); } // nothing may sit on the lens
    if (!this.cine && this.veiled) { for (const o of this.veiled) o.visible = true; this.veiled = null; }
    if (this.cine && !this.cine.live && p.air && p.s > this.cine.at) { this.cine.live = true; this.setSlow(.3, 9); }
    if (this.cine) { if (this.cine.live) this.cine.t += real; if (p.s > this.cine.s + 24 || this.cine.t > 5) { this.cine = null; this.setSlow(1, 0); this.cut = true; } }
    if (this.focus) { this.focus.t -= real; if (this.focus.t < 0) this.focus = null; }
    this.comboT -= dt; if (this.comboT < 0 && this.combo > 1) this.combo = 1;
    this.flash = Math.max(0, this.flash - dt * 1.25); const f = this.flash * this.flash * (.8 + .2 * Math.sin(this.time * 60)) * (this.flashK || 1); U.uFlashC.value.set(12 * f, 3.6 * f, .2 * f);
    this.shake = damp(this.shake, 0, 4.2, real); this.hurt = damp(this.hurt, 0, 2.2, real);
    if (p.dead) { this.endT += real; const w = this.wrecks.find(q => q.player); if (w) { p.x = w.x; p.z = w.z; } if (this.endT > 3 && this.mode === 'run') { this.mode = 'over'; this.hud.over(this); } }
    if (this.auto) { p.hull = 100; }
    // wakes for the water simulation
    const L = []; const h = p.th + p.psi; if (!p.dead) L.push({ id: p, x: p.x, z: p.z, fx: Math.sin(h), fz: -Math.cos(h), len: p.spec.len, wid: p.spec.wid, speed: p.air || p.ramp ? 0 : p.v, trail: p.boosting || p.dip > .2 ? 1.3 : 1 });
    for (const c of this.cops) if (Math.abs(c.s - p.s) < 90) { const a = c.th + c.yaw; L.push({ id: c, x: c.x, z: c.z, fx: Math.sin(a), fz: -Math.cos(a), len: 7.8, wid: 2.4, speed: c.air || c.ramp ? 0 : c.vs, trail: 1 }); }
    for (const q of this.props) if (q.moving && Math.abs(q.s - p.s) < 80 && L.length < 9) { const a = q.th + q.yaw; L.push({ id: q, x: q.x, z: q.z, fx: Math.sin(a), fz: -Math.cos(a), len: q.len, wid: q.wid, speed: Math.abs(q.vs), trail: .7 }); }
    this.wakes = L; this.copGap = this.cops.reduce((a, c) => Math.min(a, Math.abs(c.s - p.s)), 200);
    return dt;
  }
}
