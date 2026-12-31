// Things that happen: four games with goals of their own, and the surprises that interrupt a chase or an escape.
import { U, clamp, lerp, damp, smooth } from './core.js';
import { CHUNK } from './track.js';
import * as B from './boats.js';
import { FLEET, takeOut } from './fleet.js';

const R = Math.random, rnd = (a, b) => a + (b - a) * R(), pick = a => a[Math.floor(R() * a.length)];
const clock = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const nth = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th');
// green bridges need their run-up and landing left clear, the others only their arch
const blocked = (g, s, near = 12) => { for (let i = Math.max(0, Math.floor((s - 60) / CHUNK)); i <= Math.floor((s + 60) / CHUNK); i++) { const P = g.track.plan(i); if (P.bridge && s > P.sb - (P.ramp ? 46 : near) && s < P.sb + (P.ramp ? 34 : near)) return true; } return false; };

// ---------------------------------------------------------------- another helmsman on the same water
function sail(g, e, dt, vT, dT, latA = 11, latV = 8) {
  const tr = g.track, b = e.spec; if (e.stun > 0) { e.stun -= dt; vT *= .72; e.vd = damp(e.vd, 0, .8, dt); e.spin = damp(e.spin, 0, 1.6, dt); }
  else { e.spin = damp(e.spin, 0, 4, dt); for (const q of g.props) { const ds = q.s - e.s; if (q.pick || q.loose || ds < -4 || ds > 34) continue; if (q.kind === 'ramp') { if (ds < 30 && Math.abs(dT - q.d) < 4.6) dT = Math.abs(e.d - q.d) < 3 || e.bold ? q.d : q.d - Math.sign(q.d) * 5.6; continue; } if (Math.abs(q.d - dT) < q.wid / 2 + b.wid / 2 + 1) dT = q.d - Math.sign(q.d || 1) * (q.wid / 2 + b.wid / 2 + 1.3); } const lim = tr.half(e.s + 9) - b.wid / 2 - .6; dT = clamp(dT, -lim, lim); e.vd += clamp(clamp((dT - e.d) * 2.2, -latV, latV) - e.vd, -latA * dt, latA * dt); }
  e.vs += clamp(vT - e.vs, -17 * dt, 13 * (b.accel || 1) * dt); e.s += e.vs * dt; e.d += e.vd * dt; const lim = tr.half(e.s) - b.wid / 2 - .1; if (Math.abs(e.d) > lim && e.y < 4.5) { const n = Math.sign(e.d); if (e.vd * n > 3) g.fx.scrape(e.x, .7, e.z, Math.sin(e.th) * e.vs, -Math.cos(e.th) * e.vs, 1); e.d = n * lim; e.vd *= -.3; }
  const ev = g.vertical(e, e.vs, dt); if (ev === 'launch') e.vs = Math.max(e.vs, 32); if (ev === 'land') { g.fx.splash(e.x, e.z, 1.2, Math.sin(e.th) * e.vs, -Math.cos(e.th) * e.vs); g.water.addSplash(e.x, e.z, 3, .8); }
  const curve = tr.curve(e.s); e.yaw = damp(e.yaw, Math.atan2(e.vd, Math.max(10, e.vs)) * 1.2 + e.spin, 8, dt); e.roll = damp(e.roll, (-e.vd * .026 - curve * e.vs * .15) * (b.lean || 1) - e.spin * .4, 6, dt); e.pitch = damp(e.pitch, e.air ? clamp(e.vy * .03, -.34, .3) : e.ramp ? Math.atan(e.slope || 0) : (.05 + clamp((vT - e.vs) * .006, -.03, .05)) * (b.pitch || 1) * clamp(e.vs / 14), e.air ? 3.2 : 8, dt);
  const f = g.float(e, b.len, b.wid, .55 + (b.tough || 3) * .17, e.vs, dt); g.place(e, .04); e.obj.rotation.set(e.pitch + f.p, -(e.th + e.yaw), e.roll + f.r); const gear = e.obj.userData.body.userData.mats.u.uGear.value; gear.x = (gear.x + dt * (20 + e.vs * 2.1)) % 6.28318; gear.y = damp(gear.y, clamp(-e.vd * .05, -.4, .4), 8, dt);
  if (!e.air && Math.abs(e.s - g.player.s) < 110) { const h = e.th + e.yaw; g.fx.wake(e.x, e.y, e.z, Math.sin(h), -Math.cos(h), e.vs, e.vd * .05, dt, .6 * (b.spray || 1), 1, b.wid / 2, b.stern); }
}
// hull against hull; tells who hit whom and how: 'rear', 'side' or nothing
function rub(g, e, rest = .32) {
  const p = g.player; if (p.dead || Math.abs(e.y - p.y) > 1.6) return null; const L = (p.spec.len + e.spec.len) / 2 - .5, W = (p.spec.wid + e.spec.wid) / 2 + .05, ds = e.s - p.s, dd = e.d - p.d; if (Math.abs(ds) > L || Math.abs(dd) > W) return null;
  const a = L - Math.abs(ds), b = W - Math.abs(dd), n = Math.sign(dd) || 1, fresh = g.time - (e.rubT ?? -9) > rest, fx = Math.sin(p.th) * p.v, fz = -Math.cos(p.th) * p.v, mx = (e.x + p.x) / 2, mz = (e.z + p.z) / 2; let how;
  if (b < a * .6) { how = 'side'; e.d += n * b * .6; p.d -= n * b * .4; const push = (p.vd - e.vd) * n; if (push > 0) { e.vd += n * (push * .7 + (p.boosting ? 3 : 1)); p.kick -= n * push * .3; } }
  else if (ds > 0) { how = 'rear'; const rel = p.v - e.vs; e.s += a * .8; p.s -= a * .2; if (rel > 0) { e.vs += rel * .7 + 2; p.v -= rel * .35 + 1; } e.stun = Math.max(e.stun || 0, .35); e.spin += rnd(-.25, .25); }
  else { how = 'front'; p.s += a * .2; e.s -= a * .8; const rel = e.vs - p.v; if (rel > 0) { e.vs -= rel * .8 + 2; p.v += 1; } }
  if (!fresh) return null; e.rubT = g.time; g.audio.crash(.55); g.shake = Math.max(g.shake, .4); g.fx.scrape(mx, .9, mz, fx, fz, 1.6); g.fx.splash(mx, mz, .6, fx * .6, fz * .6); g.dent(e.obj, -n * e.spec.wid * .5, clamp(ds, -2.6, 2.6), .35); return how;
}
const crewed = (id, s, d) => { const o = takeOut(id), spec = o.userData.spec; o.visible = true; o.userData.gone = false; o.rotation.order = 'YXZ'; return { obj: o, spec, s, d, vs: 0, vd: 0, y: 0, vy: 0, air: false, ramp: null, yaw: 0, roll: 0, pitch: 0, spin: 0, stun: 0 }; };

// ---------------------------------------------------------------- the games
class Game_ {
  constructor(g) { this.g = g; this.t = 0; this.police = 0; this.few = .55; this.boats = []; this.result = null; this.out = 0; this.left = 0; g.hud.event(this.name || '', ''); }
  add(id, s, d) { const e = crewed(id, s, d); this.g.scene.add(e.obj); this.g.mend(e.obj); this.boats.push(e); return e; }
  shed(e) { const o = e.obj, u = o.userData.body.userData.mats.u; u.uTint.value.set(1, 1, 1); u.uChar.value = 0; for (const c of o.children) if (c.userData.hush) { c.visible = true; c.userData.hush = false; } this.g.mend(o); if (o !== this.g.player.obj) this.g.scene.remove(o); this.boats = this.boats.filter(b => b !== e); }
  end() { for (const e of this.boats) this.shed(e); this.g.esc.coins.clear(); this.g.hud.event(''); }
  finish(title, rows, win) { if (this.result) return; const g = this.g; this.result = { title, rows }; g.player.done = true; g.hud.callout(title, '', true); win ? g.audio.fanfare() : g.audio.caught(); g.hud.event(''); }
  step(dt, real) { this.t += dt; const g = this.g; if (this.result) { this.out += real; if (this.out > 2.8 && g.mode === 'run') { g.mode = 'over'; g.hud.over(g); } } else if (g.mode === 'run' && !g.player.dead) this.play(dt); this.coins(dt); }
  // gold also lies about in some of these; it goes in the same purse
  coins(dt) { const g = this.g, p = g.player, E = g.esc; if (!E.coins.list.length && !E.coins.mesh.count) return; let n = 0; E.coins.update(p, dt, null, (c, rel) => { if (p.dead || Math.abs(rel) > 3 + p.v * dt * .5 || Math.abs(c.d - p.d) > 2.1 || Math.abs(c.y - p.y - .9) > 2) return false; n++; return true; }); if (n) { E.earn(n); g.score += n * 10; this.run = g.time - (this.runT || 0) < 1 ? (this.run || 0) + n : n; this.runT = g.time; g.audio.coin(this.run); } }
  time(dt) { this.left -= dt; if (this.left < 5.2 && Math.ceil(this.left) !== this.tick && this.left > 0) { this.tick = Math.ceil(this.left); this.g.audio.beep(); } return this.left <= 0; }
}

export class Regatta extends Game_ {
  name = 'Boat race';
  constructor(g) {
    super(g); const p = g.player, ids = FLEET.map(b => b.id).filter(i => i !== p.spec.id); this.len = 1650; this.few = .42; this.hold = 3.6; const lanes = [-5.4, 0, 5.4]; p.s = 24; p.d = lanes[1]; p.v = 0; p.boost = 60;
    ids.sort(() => R() - .5).forEach((id, i) => { const k = i < 3 ? i : i - 3; const e = this.add(id, i < 3 ? 48 : 36, i < 3 ? lanes[k] : [-5.4, 5.4][k]); e.skill = .93 + .035 * i + rnd(-.01, .01); e.line = rnd(-1, 1); e.wave = rnd(0, 6); e.bold = R() < .5; });
    this.fin = p.s + this.len; g.stopAt = null;
  }
  play(dt) {
    const g = this.g, p = g.player; if (this.hold > 0) { const was = Math.ceil(this.hold - .6); this.hold -= dt; const n = Math.ceil(this.hold - .6); p.v = 0; if (n !== was && n > 0) { g.hud.callout(String(n), '', true, 800); g.audio.beep(); } if (this.hold <= 0) { g.hud.callout('Go!', '', true, 900); g.audio.launch(); this.from = g.time; p.v = 9; } }
    if (!this.arch && p.s > this.fin - 320) { const w = Math.min(g.track.base(this.fin) - .7, 13); this.arch = g.prop('finish', B.finishGeo(w), this.fin, 0, { len: .1, wid: .1, loose: true, still: true, pass: true }); }
    const place = 1 + this.boats.filter(e => e.done || e.s > p.s).length, left = Math.max(0, this.fin - p.s); this.place = place; g.hud.event(`${nth(place)} of 6`, `${Math.round(left)} m to go`, 1 - left / this.len);
    if (p.s >= this.fin) { const time = g.time - this.from, prize = [0, 3000, 2000, 1400, 1000, 700, 400][place], bonus = Math.max(0, Math.round((70 - time) * 40)); g.score += prize + bonus; for (let k = 0; k < 90; k++) { const w = g.track.at(this.fin + rnd(-2, 14), rnd(-11, 11), {}); g.fx.add(w.x, rnd(4, 9), w.z, rnd(-2, 2), rnd(-1, 3), rnd(-2, 2), rnd(1.4, 3), .10, .10, ...pick([[.95, .2, .15], [.95, .75, .15], [.2, .6, .9], [.3, .8, .4], [.95, .95, .9]]), 1, { frame: 5, grav: 2.2, drag: 1.6 }); } this.finish(place === 1 ? 'You won!' : `${nth(place)} place`, [[clock(time), 'on the water'], [nth(place), 'of 6'], [prize + bonus, 'prize points'], [g.near, g.near === 1 ? 'near miss' : 'near misses']], place < 4); if (place < 4) g.esc.earn([0, 60, 35, 20][place]); }
  }
  step(dt, real) {
    super.step(dt, real); const g = this.g, p = g.player; for (const e of this.boats) {
      if (this.hold > 0) { sail(g, e, dt, 0, e.d); continue; } const gap = e.s - p.s, band = clamp(-gap / 60, -.16, .20), late = smooth(.55, 1, e.s / this.fin) * .03, v = lerp(e.spec.cruise, 32, .55) * (e.skill + .06 + band + late) + (Math.sin(g.time * .23 + e.wave) > .7 ? 7 : 0); let d = (e.line * .55 + Math.sin(e.s / 70 + e.wave) * .45) * (g.track.half(e.s + 10) - 3);
      for (const o of this.boats) if (o !== e && Math.abs(o.s - e.s) < 9 && Math.abs(o.d - e.d) < 3.2) d = e.d + Math.sign(e.d - o.d || e.wave - o.wave) * 3; if (gap < -2 && gap > -14 && Math.abs(p.d - d) < 3) d = p.d + Math.sign(e.d - p.d || 1) * 3.6; if (e.s > this.fin) e.done = true; sail(g, e, dt, e.s > this.fin + 25 ? 14 : v, d); if (rub(g, e) && g.mode === 'run' && !p.done) g.damage(1.5, 'ram', Math.sign(e.d - p.d) || 1, 0);
    }
  }
  get aim() { return null; }
}

export class Smugglers extends Game_ {
  name = 'Smugglers';
  constructor(g) { super(g); this.few = .5; this.left = 65; this.n = 0; this.wait = 1.6; g.player.boost = 80; }
  next() { const g = this.g, p = g.player, id = pick(FLEET.map(b => b.id).filter(i => i !== p.spec.id && i !== 'nonna' && i !== 'zanzara' && i !== this.was)); this.was = id; const e = this.e = this.add(id, p.s + 62, rnd(-4, 4)); this.n++; e.vs = p.v + 4; e.hp = e.full = 5 + Math.min(5, this.n); e.dropT = 2.4; e.weave = rnd(0, 6); e.obj.userData.body.userData.mats.u.uTint.value.set(.20, .21, .24); for (const c of e.obj.children) if (c.material?.uniforms?.t) { c.visible = false; c.userData.hush = true; } g.hud.callout(this.n > 1 ? 'Another one!' : 'There they are!', '', false); g.audio.alarm(); }
  play(dt) {
    const g = this.g, p = g.player, e = this.e; if (this.time(dt)) { this.finish('Time is up', [[this.n - (e && e.hp > 0 ? 1 : 0), 'smugglers stopped'], [(g.dist / 1000).toFixed(2) + ' km', 'of canal'], [g.near, g.near === 1 ? 'near miss' : 'near misses']], this.n > 1); return; }
    if (!e) { if ((this.wait -= dt) < 0) this.next(); g.hud.event('Smugglers', `${clock(this.left)} left`, null); return; }
    g.hud.event(`Smuggler ${this.n}`, `${clock(this.left)} left`, e.hp / e.full);
  }
  step(dt, real) {
    super.step(dt, real); const g = this.g, p = g.player; for (const e of [...this.boats]) {
      if (e.hp <= 0) { sail(g, e, dt, 0, e.d); g.fx.smokeTrail(e.x, 1.4, e.z, Math.sin(e.th) * e.vs, -Math.cos(e.th) * e.vs, dt, 1.5); if (R() < dt * 12) g.fx.burn(e.x, 1.2, e.z, 0, 0, dt, .4); if (e.s < p.s - 40) this.shed(e); continue; }
      const rel = e.s - p.s, want = 17 + Math.sin(g.time * .55 + e.weave) * 11, pace = Math.min(p.v, p.spec.cruise), v = Math.min(e.spec.boost - 6, pace + clamp((want - rel) * .45, -8, 6)) * (rel > 55 ? .8 : 1); sail(g, e, dt, Math.max(16, v), Math.sin(g.time * .9 + e.weave) * (g.track.half(e.s + 10) - 3.4), 14, 9);
      if (!this.result) { e.dropT -= dt; if (e.dropT < 0 && rel > 8 && rel < 60) { e.dropT = rnd(2.2, 3.8) - Math.min(1, this.n * .15); g.prop(R() < .3 && this.n > 1 ? 'mine' : 'crate', R() < .3 && this.n > 1 ? B.mineGeo() : B.crateGeo(), e.s - 5, e.d, { len: 1.8, wid: 1.8, mass: .25, light: true, vs: 3 }); g.fx.splash(e.x, e.z, .6); } }
      const how = rub(g, e, .7); if (how && !this.result && how !== 'front') { const n = how === 'rear' && p.boosting ? 2 : 1; e.hp -= n; e.obj.userData.body.userData.mats.u.uChar.value = clamp(.5 * (1 - e.hp / e.full)); g.award(120 * n, how === 'rear' ? 'Good hit!' : 'Side swipe!', false); g.addBoost(9); if (e.hp <= 0) { e.hp = 0; this.e = null; this.wait = 2.2; this.left += Math.max(9, 22 - this.n * 3); g.boom(e.x, 1, e.z, .8, Math.sin(e.th) * e.vs * .4, -Math.cos(e.th) * e.vs * .4); g.award(1500, 'Stopped!', true); g.audio.chime(); g.esc.earn(25); g.addBoost(30); } }
    }
  }
  get aim() { return this.e?.d ?? null; }
  get chasing() { return this.e && !this.result ? this.e : null; }
}

export class Rescue extends Game_ {
  name = 'Rescue';
  constructor(g) { super(g); this.few = .6; this.left = 24; this.saved = 0; this.lost = 0; this.next = 120; this.row = 0; this.last = 0; g.player.boost = 60; }
  play(dt) {
    const g = this.g, p = g.player; while (this.next < p.s + 260) { let s = this.next; if (!blocked(g, s, 6)) { const lim = g.track.half(s) - 3.2, d = clamp(this.last + rnd(4, 10) * (this.last > 0 ? -1 : 1), -lim, lim); this.last = d; if (!g.props.some(q => !q.pick && Math.abs(q.s - s) < q.len / 2 + 4 && Math.abs(q.d - d) < q.wid / 2 + 2.6)) { const q = g.prop('swim', B.swimmerGeo(this.row++ % 4), s, d, { len: 1.4, wid: 1.4, pick: true, loose: true, reach: 3.1 }); q.take = () => this.save(q); } } this.next += rnd(52, 84); }
    for (const q of g.props) if (q.kind === 'swim') { const rel = q.s - p.s; if (rel > -5 && rel < 170 && R() < dt * 16) g.fx.add(q.x + rnd(-.1, .1), 1.0, q.z + rnd(-.1, .1), rnd(-.4, .4), rnd(3, 4.6), rnd(-.4, .4), rnd(1.6, 2.8), .35, rnd(1.8, 2.8), 1.0, .34, .05, .75, { drag: .35, grav: -.3 }); if (rel < -6 && !q.lost && !q.gone) { q.lost = true; this.lost++; g.combo = 1; g.hud.callout('Missed one', '', false); } }
    if (this.time(dt)) { this.finish('Time is up', [[this.saved, this.saved === 1 ? 'person saved' : 'people saved'], [this.lost, 'missed'], [(g.dist / 1000).toFixed(2) + ' km', 'of canal']], this.saved > 5); return; } g.hud.event(`${this.saved} saved`, `${clock(this.left)} left`, clamp(this.left / 30));
  }
  save(q) { const g = this.g; if (this.result) return; this.saved++; const t = 1.9 + 2.7 * Math.exp(-this.saved / 15); this.left = Math.min(40, this.left + t); q.gone = true; g.fx.splash(q.x, q.z, .8); g.audio.chime(); g.award(200, 'Got you!', false); g.addBoost(8); if (this.saved % 5 === 0) { g.esc.earn(10); g.hud.callout(`${this.saved} people saved!`, '', true); } }
  get chasing() { const p = this.g.player; let b = null; if (!this.result) for (const q of this.g.props) if (q.kind === 'swim' && !q.gone && q.s > p.s && (!b || q.s < b.s)) b = q; return b; }
  get aim() { const q = this.chasing; return q && q.s - this.g.player.s < 90 ? q.d : null; }
}

export class Slalom extends Game_ {
  name = 'Slalom';
  constructor(g) { super(g); this.few = .0; this.left = 14; this.n = 0; this.miss = 0; this.next = 110; this.gates = []; this.side = R() < .5 ? 1 : -1; g.player.boost = 60; }
  play(dt) {
    const g = this.g, p = g.player; while (this.next < p.s + 270) { const s = this.next, k = clamp(s / 3200); if (blocked(g, s, 7)) { this.next += 12; continue; } const w = lerp(4.3, 3.1, k), lim = g.track.half(s) - w - 1.2, d = this.side * rnd(.35, 1) * lim * lerp(.7, 1, k); this.side *= R() < .85 ? -1 : 1; const from = this.gates.at(-1); for (const e of [-1, 1]) g.prop('buoy', B.buoyGeo(e < 0), s, d + e * w, { len: 1.1, wid: 1.1, mass: .3, light: true }); this.gates.push({ s, d, w }); if (from && s - from.s < 90) for (let i = 1; i < 6; i++) { const u = i / 6; if (i % 2) g.esc.coins.add(lerp(from.s, s, u), lerp(from.d, d, smooth(0, 1, u)), .95); } for (const x of [-1.2, 1.2]) g.esc.coins.add(s + x, d, .95); this.next += lerp(66, 54, k); }
    while (this.gates.length && this.gates[0].s < p.s) { const q = this.gates.shift(); if (Math.abs(p.d - q.d) < q.w + .2 || p.air) { this.n++; const t = 1.5 + 1.25 * Math.exp(-this.n / 24); this.left = Math.min(30, this.left + t); g.audio.power(); g.award(100, this.n % 10 ? 'Gate!' : `${this.n} gates!`, this.n % 10 === 0); g.addBoost(6); } else { this.miss++; this.left -= 2.5; g.combo = 1; g.hud.callout('Missed the gate', '2 seconds lost', false); g.audio.fade(); } }
    if (this.time(dt)) { this.finish('Time is up', [[this.n, this.n === 1 ? 'gate' : 'gates'], [this.miss, 'missed'], [(g.dist / 1000).toFixed(2) + ' km', 'of canal']], this.n > 15); return; } g.hud.event(`Gate ${this.n + 1}`, `${clock(this.left)} left`, clamp(this.left / 20));
  }
  get chasing() { const q = this.gates[0]; return q && !this.result ? this.g.track.at(q.s, q.d, { y: -.6 }) : null; }
  get aim() { return this.gates[0] && this.gates[0].s - this.g.player.s < 90 ? this.gates[0].d : null; }
}
export const GAMES = { regatta: Regatta, smugglers: Smugglers, rescue: Rescue, slalom: Slalom };

// ---------------------------------------------------------------- weather with a temper
export class Storm {
  constructor(g, secs = 24) { this.g = g; this.t = 0; this.secs = secs; this.bolt = rnd(2.5, 4); this.zap = 0; this.keep = {}; for (const k of ['uSunC', 'uAmbT', 'uAmbB', 'uBounce', 'uHazeC', 'uSkyA', 'uSkyB']) this.keep[k] = U[k].value.clone(); for (const k of ['uSkyK', 'uSea', 'uRain', 'uAurora']) this.keep[k] = U[k].value; this.snow = g.map.weather === 'snow'; g.weather.set(this.snow ? 'snow' : 'rain'); g.weather.heavy(); }
  step(dt) {
    const g = this.g, K = this.keep, k = smooth(0, 3.5, this.t) * smooth(this.secs, this.secs - 4, this.t); this.t += dt; this.bolt -= dt; if (this.bolt < 0 && !this.snow) { this.bolt = rnd(3, 6.5); this.zap = 1; g.audio.explode(.22); } this.zap = Math.max(0, this.zap - dt * 2.6); const z = this.zap > .72 || this.zap > .35 && this.zap < .5 ? 1.7 * k : 0;
    U.uSunC.value.copy(K.uSunC).multiplyScalar(1 - .86 * k); U.uAmbT.value.copy(K.uAmbT).multiplyScalar(1 - .38 * k).addScalar(z * .9); U.uAmbB.value.copy(K.uAmbB).multiplyScalar(1 - .4 * k).addScalar(z * .4); U.uBounce.value.copy(K.uBounce).multiplyScalar(1 - .8 * k); const h = K.uHazeC, grey = (h.x + h.y + h.z) / 3 * .5; U.uHazeC.value.set(lerp(h.x, grey, k), lerp(h.y, grey * 1.04, k), lerp(h.z, grey * 1.1, k), lerp(h.w, Math.max(h.w, .95), k)); const n = g.map.light.night, A = K.uSkyA, B = K.uSkyB, c = [lerp(.44, .030, n), lerp(.50, .036, n), lerp(.58, .050, n)], j = smooth(0, .8, k); U.uSkyA.value.set(lerp(A.x, c[0] * .62, j), lerp(A.y, c[1] * .62, j), lerp(A.z, c[2] * .62, j)); U.uSkyB.value.set(lerp(B.x, c[0], j), lerp(B.y, c[1], j), lerp(B.z, c[2], j), lerp(B.w, 1, j)); U.uAurora.value = K.uAurora * (1 - j); U.uStorm.value = .92 * k; U.uSkyK.value = lerp(K.uSkyK, lerp(.62, .8, n), k) + z * .5; U.uSea.value = K.uSea + (1.75 - Math.min(1.5, K.uSea) * .55) * k * .8; U.uRain.value = this.snow ? K.uRain : Math.max(K.uRain, k); return this.t < this.secs;
  }
  end() { this.g.relight(); }
}
// ---------------------------------------------------------------- night-time bangs over the roofs
export class Fireworks {
  constructor(g, secs = 16) { this.g = g; this.t = 0; this.secs = secs; this.n = .2; this.up = []; }
  step(dt) {
    const g = this.g, p = g.player; this.t += dt; this.n -= dt; if (this.n < 0 && this.t < this.secs - 1.5) { this.n = rnd(.35, .9); const w = g.track.at(p.s + rnd(55, 120), rnd(-14, 14), {}); this.up.push({ x: w.x, z: w.z, y: 6, h: rnd(20, 34), c: pick([[2.2, .5, .3], [.5, 1.2, 2.4], [2.2, 1.6, .4], [1.7, .45, 2.1], [.5, 2.0, .8]]) }); }
    for (let i = this.up.length - 1; i >= 0; i--) { const u = this.up[i]; u.y += 34 * dt; g.fx.add(u.x, u.y, u.z, rnd(-.6, .6), -3, rnd(-.6, .6), .5, .16, .03, 1.8, 1.4, .7, 1, { fire: true, frame: 6, drag: .5 }); if (u.y > u.h) { this.up.splice(i, 1); g.audio.explode(.13); for (let k = 0; k < 96; k++) { const a = R() * 6.283, e = Math.asin(rnd(-1, 1)), v = rnd(15, 22); g.fx.add(u.x, u.y, u.z, Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v, rnd(1.3, 2.3), .36, .12, ...u.c, 1, { fire: true, frame: 6, grav: 4, drag: 1.5, stretch: .055 }); } } } return this.t < this.secs;
  }
  end() { }
}

// ---------------------------------------------------------------- surprises in the free chase
const bonus = (g, n, text) => g.award(n, text, true);
const SURPRISE = {
  block: { say: 'Roadblock ahead', hint: 'Find the gap', w: () => 3, make: g => {
    const p = g.player; let s = p.s + 170; while (blocked(g, s, 14)) s += 8; const hw = g.track.half(s), gap = rnd(-1, 1) * (hw - 4); const list = []; for (let d = -hw + 3.4; d < hw - 2; d += 7.6) for (const q of [d]) { let x = q; if (Math.abs(x - gap) < 7.2) { const n = Math.sign(x - gap) || 1; x = gap + n * 7.4; if (Math.abs(x) > hw - 2.5) continue; } if (list.some(e => Math.abs(e.d - x) < 6.5)) continue; const e = g.prop('block', null, s + rnd(-.6, .6), x, { obj: g.take('cop', B.policeBoat), pool: 'cop', len: 2.8, wid: 7.4, mass: 6, yaw: Math.PI / 2 * (R() < .5 ? 1 : -1) }); list.push(e); }
    for (const e of [-1, 1]) g.prop('buoy', B.buoyGeo(e < 0), s, gap + e * 3.1, { len: 1.1, wid: 1.1, mass: .3, light: true }); return { step: () => { if (p.s > s + 6) { bonus(g, 600, 'Slipped through!'); return false; } return true; } }; } },
  raid: { say: 'Helicopter raid', hint: 'Watch for falling mines', w: () => 3, make: g => { let t = 0, n = 0; return { step: dt => { t += dt; if (t > .75 && n < 11) { t = 0; n++; const p = g.player, s = p.s + rnd(58, 76), lim = g.track.half(s) - 2.4; g.prop('mine', B.mineGeo(), s, clamp(p.d + rnd(-5.5, 5.5), -lim, lim), { y: 19, vy: 0, fall: true, len: 1, wid: 1 }); if (n % 3 === 1) g.audio.beep(); } if (n >= 11 && t > 3.2) { bonus(g, 800, 'You beat the raid!'); return false; } return true; } }; } },
  storm: { say: 'A storm is coming', hint: 'Hold on', w: () => 2, make: g => { const s = new Storm(g, 26); return { step: dt => { if (s.step(dt)) return true; bonus(g, 500, 'Through the storm!'); return false; }, end: () => s.end() }; } },
  gold: { say: 'Gold in the water', hint: 'Follow the coins', w: () => 2.4, make: g => { const p = g.player, s0 = p.s + 70, a = rnd(0, 6); let n = 0; for (let i = 0; i < 90; i++) { const s = s0 + i * 2.6; if (blocked(g, s, 5)) continue; g.esc.coins.add(s, Math.sin(s / 21 + a) * (g.track.half(s) - 3.6), .95); n++; } return { step: () => p.s < s0 + 240 }; } },
  smuggler: { say: 'A smuggler!', hint: 'Ram it for 2,000 points', w: () => 2.4, make: g => { const p = g.player, id = pick(FLEET.map(b => b.id).filter(i => i !== p.spec.id && i !== 'nonna' && i !== 'zanzara')), base = new Smugglers(g); base.next(); const e = base.e; base.play = () => { g.hud.event('Smuggler', `${Math.ceil(26 - base.t)} s`, e.hp / e.full); }; return { step: (dt, real) => { base.step(dt, real); if (e.hp <= 0 && !e.paid) { e.paid = true; bonus(g, 500, 'Smuggler stopped!'); base.play = () => g.hud.event(''); base.t = 21; base.next = () => { }; } return base.t < 26; }, end: () => base.end(), get chasing() { return e.hp > 0 ? e : null; }, get aim() { return e.hp > 0 ? e.d : null; } }; } },
  rocks: { say: g => g.city.town.rocks === 'ice' ? 'Ice is breaking off' : 'Falling rocks', hint: 'Keep moving', w: g => g.city.town.rocks ? 4 : 0, make: g => { let t = 0, n = 0; return { step: dt => { t += dt; if (t > .62 && n < 14) { t = 0; n++; const p = g.player, s = p.s + rnd(52, 80), side = R() < .5 ? -1 : 1, lim = g.track.half(s) - 2; if (!blocked(g, s, 6)) { const q = g.prop('rock', B.boulderGeo(g.city.town.rocks === 'ice'), s, side * lim * rnd(.2, 1), { y: rnd(13, 20), vy: 0, fall: true, len: 2.6, wid: 2.4, mass: 4, yaw: rnd(0, 6) }); q.obj.scale.setScalar(rnd(1, 1.5)); } } if (n >= 14 && t > 3) { bonus(g, 800, 'Not a scratch!'); return false; } return true; } }; } },
  show: { say: 'Fireworks', hint: 'The whole town is watching. Points count double', w: g => g.map.light.night ? 3 : 0, make: g => { const f = new Fireworks(g, 18), was = g.score; return { step: dt => { if (f.step(dt)) return true; g.score += Math.max(0, g.score - was); g.hud.callout('Points doubled!', '', true); return false; } }; } },
};
// One at a time, with quiet water in between. Missing one never ends the run.
export class Surprises {
  constructor(g) { this.g = g; this.t = rnd(20, 28); this.now = null; this.was = null; this.seen = 0; }
  launch(id) { const g = this.g, S = SURPRISE[id], say = typeof S.say === 'function' ? S.say(g) : S.say; this.was = id; this.now = S.make(g); this.id = id; this.seen++; g.hud.callout(say, S.hint, false, 2600); g.audio.alarm(); }
  step(dt, real) {
    const g = this.g, p = g.player; if (g.mode !== 'run') return; const E = g.esc; if (this.now) { if (!this.now.step(dt, real)) { this.now.end?.(); this.now = null; this.t = rnd(26, 44); } }
    else if (!p.dead && !p.air && (this.t -= dt) < 0) { const L = Object.keys(SURPRISE).filter(k => k !== this.was).map(k => [k, SURPRISE[k].w(g)]); let x = R() * L.reduce((a, l) => a + l[1], 0); for (const [k, w] of L) if ((x -= w) < 0) { this.launch(k); break; } }
    if (this.id !== 'smuggler' || !this.now) Game_.prototype.coins.call(this, dt);
  }
  get chasing() { return this.now?.chasing || null; }
  get aim() { return this.now?.aim ?? null; }
  end() { this.now?.end?.(); this.now = null; this.g.esc.coins.clear(); this.g.hud.event(''); }
}
