// Fight simulation. No rendering in here, so it also runs headless (see test/).
export const TICK = 1 / 60;
export const RING = 2.62;
const DMG = .50;   // overall damage scale, tuned with test/balance.mjs
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;

export const PUNCH = {
  jab:      { start: .130, hold: .03, rec: .20, dmg: 3.0, sta: 3.2, reach: 1.46, kind: 'straight', leak: .06, side: 0 },
  cross:    { start: .185, hold: .03, rec: .29, dmg: 6.4, sta: 7.5, reach: 1.46, kind: 'straight', leak: .14, side: 1 },
  hook:     { start: .200, hold: .03, rec: .30, dmg: 7.4, sta: 8.5, reach: 1.18, kind: 'hook', leak: .24, side: 0 },
  upper:    { start: .220, hold: .03, rec: .34, dmg: 8.6, sta: 9.5, reach: 1.08, kind: 'upper', leak: .42, side: 1 },
  haymaker: { start: .440, hold: .05, rec: .55, dmg: 30,  sta: 0,   reach: 1.36, kind: 'hook', leak: .40, side: 1 },
};
export const SLIP = { dur: .44, from: .05, to: .34 }, DUCK = { dur: .54, from: .07, to: .42 };

export class Boxer {
  constructor(spec, idx) {
    this.spec = spec; this.idx = idx;
    const s = spec.stats || {};
    this.pow = s.power ?? 1; this.spd = s.speed ?? 1; this.chin = s.chin ?? 1; this.wind = s.stamina ?? 1; this.reach = s.reach ?? 1;
    this.hp = 100; this.body = 100; this.sta = 100; this.adr = 0; this.daze = 0; this.rocked = 0;
    this.x = idx ? 1.0 : -1.0; this.z = 0; this.vx = this.vz = 0; this.kx = this.kz = 0; this.face = 0;
    this.act = null; this.block = 0; this.blockT = 9; this.counterT = 0; this.sinceHit = 9; this.combo = 0; this.lastPunch = null; this.lastSide = 1;
    this.buf = null; this.bufT = 0; this.kds = 0; this.kdRound = 0; this.down = false; this.pid = 0; this.safe = 0; this.moving = 0; this.strafe = 0; this.history = [];
    this.total = { thrown: 0, landed: 0, dmg: 0, power: 0, evades: 0 };
  }
  get maxSta() { return 45 + 55 * this.body / 100; }
  get busy() { return !!this.act; }
  get punching() { return this.act?.type === 'punch' ? this.act : null; }
  canDefend() { const a = this.act; return !a || (a.type === 'punch' && a.t > a.start + a.hold + a.rec * .55) || (a.type === 'stagger' && a.t > a.dur * .7); }
}

export class Fight {
  constructor(a, b, opt = {}) {
    this.f = [new Boxer(a, 0), new Boxer(b, 1)];
    this.rounds = opt.rounds ?? 3; this.roundLen = opt.roundLen ?? 75; this.rnd = opt.rng ?? Math.random;
    this.round = 1; this.time = this.roundLen; this.phase = 'ready'; this.pt = 0; this.events = []; this.now = 0;
    this.cards = [[], [], []]; this.rs = this.newStats(); this.log = []; this.result = null; this.downInfo = null; this.manual = opt.manual ?? [true, false];
    this.bias = [0, 1, 2].map(() => (this.rnd() - .5) * 5); this.face();
  }
  newStats() { return { thrown: [0, 0], landed: [0, 0], dmg: [0, 0], kd: [0, 0], power: [0, 0] }; }
  emit(type, o = {}) { this.events.push({ type, ...o }); }
  face() { for (const i of [0, 1]) { const m = this.f[i], o = this.f[1 - i]; m.face = Math.atan2(o.x - m.x, o.z - m.z); } }
  get dist() { const [a, b] = this.f; return Math.hypot(a.x - b.x, a.z - b.z); }

  /** advance one tick; intents = [{mx,mz,block,low,punch,body,slip,duck,special}, ...] */
  step(intents, dt = TICK) {
    this.now += dt; this.pt += dt;
    if (this.phase === 'fight') {
      this.time -= dt;
      for (const i of [0, 1]) this.control(this.f[i], this.f[1 - i], intents[i] || {}, dt);
      for (const i of [0, 1]) this.advance(this.f[i], this.f[1 - i], dt);
      this.move(dt);
      if (this.phase === 'fight' && this.time <= 0) this.endRound();
    } else {
      for (const m of this.f) { m.vx *= .9; m.vz *= .9; m.kx *= .9; m.kz *= .9; m.block = 0; m.strafe = m.moving = 0; if (m.act && !m.down) { m.act.t += dt; if (m.act.t > (m.act.dur ?? 1)) m.act = null; } }
      if (this.phase === 'ready' && this.pt > 1.6) { this.phase = 'fight'; this.emit('box'); if (this.time === this.roundLen) this.emit('bell', { n: 1 }); }
      if (this.phase === 'down') this.count(intents, dt);
    }
  }

  control(m, o, I, dt) {
    m.sinceHit += dt; m.counterT = Math.max(0, m.counterT - dt); m.rocked = Math.max(0, m.rocked - dt); m.safe = Math.max(0, m.safe - dt); m.bufT -= dt; m.blockT += dt;
    m.daze = Math.max(0, m.daze - 7.5 * m.chin * dt); if (m.sinceHit > 1) m.combo = 0;
    // ---- buffered actions
    const want = I.special && m.adr >= 100 ? { p: 'haymaker', body: false } : I.punch ? { p: I.punch, body: !!I.body } : null;
    if (want) { m.buf = want; m.bufT = .22; }
    const canDef = m.canDefend(), a = m.act;
    if ((I.slip || I.duck) && canDef && m.sta > 4 && m.rocked < .9) {
      m.act = I.duck ? { type: 'duck', t: 0, dur: DUCK.dur } : { type: 'slip', t: 0, dur: SLIP.dur, dir: I.slip }; m.sta -= 3.5; m.buf = null; this.emit('evade', { who: m.idx, kind: m.act.type });
    }
    // ---- guard
    const blk = I.block && canDef && !(m.act && m.act.type !== 'stagger') ? (I.low ? 2 : 1) : 0;
    if (blk && !m.block) m.blockT = 0; if (blk && m.act?.type === 'stagger') m.act = null; m.block = blk;
    // ---- punches: new one, or chained out of the recovery of the last
    if (m.buf && m.bufT > 0) {
      const chain = a?.type === 'punch' && a.t > a.start + a.hold + a.rec * (a.name === 'haymaker' ? .9 : .42);
      const evadeOut = (a?.type === 'slip' || a?.type === 'duck') && a.t > .20;
      if (!m.act || (chain && m.act === a) || (evadeOut && m.act === a)) this.punch(m, o, m.buf);
    } else m.buf = null;
    // ---- footwork (forward/back + circling, relative to the opponent)
    const fx = Math.sin(m.face), fz = Math.cos(m.face), p = m.punching;
    let sp = 1.65 * (.8 + .2 * m.spd) * (.72 + .28 * m.sta / 100); if (p) sp *= .3; else if (m.act?.type === 'stagger') sp *= .25; else if (m.act) sp *= .55; if (m.block) sp *= .6; if (m.rocked) sp *= .5;
    let mx = clamp(I.mx || 0, -1, 1), mz = clamp(I.mz || 0, -1, 1); const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    if (mx < 0) mx *= .86; m.moving = mx; m.strafe = mz;
    // z intent > 0 = circle to the fighter's own left
    let tx = (fx * mx + fz * mz) * sp, tz = (fz * mx - fx * mz) * sp;
    if (p && p.t < p.start && this.dist > p.want) { const k = p.name === 'haymaker' ? 1.9 : 1.75; tx += fx * k; tz += fz * k; }
    const k = 1 - Math.exp(-dt * 13); m.vx += (tx - m.vx) * k; m.vz += (tz - m.vz) * k;
    // ---- stamina
    const idle = !m.act && !m.block; const rate = (idle ? 13 : m.block ? 6 : 2.5) * m.wind * (m.sinceHit < .7 ? .6 : 1);
    m.sta = clamp(m.sta + rate * dt, 0, m.maxSta);
  }

  punch(m, o, w) {
    const P = PUNCH[w.p], tired = m.sta < 14 ? 1.28 : 1; let side = P.side;
    // hooks and uppercuts alternate hands naturally inside combinations
    if ((w.p === 'hook' || w.p === 'upper') && m.act?.type === 'punch' && m.lastSide === side) side = 1 - side;
    const spd = m.spd / tired / (m.rocked ? 1.25 : 1);
    if (w.p === 'haymaker') m.adr = 0;
    m.act = { type: 'punch', name: w.p, body: w.body && w.p !== 'haymaker', side, t: 0, start: P.start / spd, hold: P.hold, rec: P.rec / spd, id: ++m.pid, done: false, res: null, want: P.reach * m.reach * .80,
      weak: m.sta < 6 ? .55 : 1, countering: m.counterT > 0 };
    m.sta = Math.max(0, m.sta - P.sta / Math.sqrt(m.wind)); m.lastPunch = w.p; m.lastSide = side; m.buf = null; m.block = 0;
    this.rs.thrown[m.idx]++; m.total.thrown++; m.history.push(w.p + (w.body ? '_b' : '')); if (m.history.length > 9) m.history.shift();
    this.emit('punch', { who: m.idx, name: w.p, side, body: m.act.body });
  }

  advance(m, o, dt) {
    const a = m.act; if (!a) return; a.t += dt;
    if (a.type === 'punch') {
      if (!a.done && a.t >= a.start) { a.done = true; this.resolve(m, o, a); if (this.phase !== 'fight') return; }
      if (m.act === a && a.t >= a.start + a.hold + a.rec) m.act = null;
    } else if (a.t >= a.dur) m.act = null;
  }

  resolve(m, o, a) {
    const P = PUNCH[a.name], d = this.dist, heavy = a.name !== 'jab', i = m.idx;
    const miss = why => { a.res = 'miss'; m.sta = Math.max(0, m.sta - P.sta * .35); if (heavy) a.rec *= 1.18; this.emit('miss', { who: i, why, name: a.name, side: a.side }); };
    if (d > P.reach * m.reach || o.down || o.safe > 0) return miss('range');
    const e = o.act; let mult = 1;
    if (!a.body && e?.type === 'slip' && e.t > SLIP.from && e.t < SLIP.to && P.kind !== 'hook') { this.evaded(m, o); return miss('slip'); }
    if (!a.body && e?.type === 'duck' && e.t > DUCK.from && e.t < DUCK.to) { if (P.kind !== 'upper') { this.evaded(m, o); return miss('duck'); } mult *= 1.4; }
    let dmg = P.dmg * DMG * m.pow * (.55 + .45 * m.sta / 100) * a.weak * (.9 + this.rnd() * .2);
    if (o.block && !e) {
      const right = (o.block === 2) === !!a.body;
      if (right) {
        if (o.blockT < .15 && a.name !== 'haymaker') {       // perfectly timed guard
          a.res = 'parry'; a.rec += .24; o.counterT = .75; o.adr = clamp(o.adr + 18, 0, 100); m.sta = Math.max(0, m.sta - 6); this.emit('parry', { who: i, name: a.name, side: a.side }); return;
        }
        const leak = P.leak; o.sta = Math.max(0, o.sta - dmg * 2.1); a.res = 'block'; o.sinceHit = 0; o.adr = clamp(o.adr + 1.5, 0, 100);
        this.hurt(m, o, a, dmg * leak, true); this.push(m, o, .5 + dmg * .05); this.emit('blocked', { who: i, name: a.name, side: a.side, body: a.body, dmg });
        if (o.sta <= 0) { o.act = { type: 'stagger', t: 0, dur: .75, broken: true }; o.block = 0; this.emit('guardbreak', { who: o.idx }); }
        return;
      }
    }
    let counter = false;
    if (a.countering || m.counterT > 0) { mult *= 1.5; counter = true; m.counterT = 0; } else if (e?.type === 'punch' && e.t < e.start) { mult *= 1.22; counter = true; }
    if (o.rocked > 0) mult *= 1.18; if (o.moving > .5) mult *= 1.08; else if (o.moving < -.5) mult *= .9;
    dmg *= mult / o.chin; if (o.combo > 3) dmg *= .7;
    a.res = 'hit'; o.sinceHit = 0; o.combo++;
    this.rs.landed[i]++; m.total.landed++; m.total.dmg += dmg; this.rs.dmg[i] += dmg; if (heavy) { this.rs.power[i]++; m.total.power++; }
    m.adr = clamp(m.adr + dmg * 1.15, 0, 100); o.adr = clamp(o.adr + dmg * .8, 0, 100);
    this.push(m, o, .35 + dmg * .24);
    // interrupt + stagger
    const inPunch = e?.type === 'punch' && e.t < e.start;
    if (!(inPunch && dmg < 2.2) && !(e?.name === 'haymaker' && dmg < 4.5 && inPunch)) { const dur = clamp((.10 + dmg * .042) * (o.combo > 2 ? .6 : 1), .1, .42); o.act = { type: 'stagger', t: 0, dur }; o.block = 0; o.buf = null; }
    const was = o.rocked > 0; if (!a.body) o.daze += dmg; else o.daze += dmg * .25;
    this.emit('hit', { who: i, name: a.name, side: a.side, body: a.body, dmg, counter, heavy });
    if (o.daze > 15 && !was && o.hp > 0) { o.rocked = 1.9; o.daze = 4; this.emit('rocked', { who: o.idx }); }
    this.hurt(m, o, a, dmg, false);
  }
  evaded(m, o) { o.counterT = .8; o.adr = clamp(o.adr + 11, 0, 100); o.total.evades++; this.emit('slipped', { who: o.idx }); }
  push(m, o, k) { const fx = Math.sin(m.face), fz = Math.cos(m.face); o.kx += fx * k; o.kz += fz * k; }
  hurt(m, o, a, dmg, blocked) {
    if (a.body) { o.body = clamp(o.body - dmg * 1.25, 0, 100); o.hp -= dmg * .5; o.sta = Math.max(0, o.sta - dmg * 1.1); } else o.hp -= dmg;
    if (blocked) { o.hp = Math.max(1, o.hp); return; }
    if (o.body <= 0) { o.hp = 0; o.body = 18; }
    if (o.hp <= 0) this.knockdown(m, o, a);
  }
  knockdown(m, o, a) {
    o.hp = 0; o.kds++; o.kdRound++; o.down = true; o.act = null; o.block = 0; o.rocked = 0; this.rs.kd[m.idx]++; m.act = m.act && { ...m.act };
    this.phase = 'down'; this.pt = 0;
    const tko = o.kdRound >= 3;
    const grit = .97 - .24 * (o.kds - 1) - (1 - o.body / 100) * .22 - (a.name === 'haymaker' ? .18 : 0) + (o.chin - 1) * .35;
    this.downInfo = { who: o.idx, count: 0, t: -1.15, meter: 0, need: 1, decay: .10 + .05 * o.kds, gain: .115 / (1 + .36 * (o.kds - 1)) * (1 - (100 - o.body) * .0022), last: 0, tko,
      riseAt: this.manual[o.idx] ? null : this.rnd() < grit ? 3.5 + this.rnd() * 5 + (o.kds - 1) * .7 : null, risen: false, how: a.name, body: a.body };
    this.emit('knockdown', { who: o.idx, name: a.name, body: a.body, side: a.side, tko });
  }
  count(I, dt) {
    const D = this.downInfo, o = this.f[D.who], m = this.f[1 - D.who]; D.t += dt;
    // the other fighter goes to a neutral corner
    const cx = o.x > 0 ? -2.2 : 2.2, cz = o.z > 0 ? -2.2 : 2.2, dx = cx - m.x, dz = cz - m.z, l = Math.hypot(dx, dz);
    if (!D.risen && l > .1 && this.pt > .9) { m.vx = dx / l * 1.1; m.vz = dz / l * 1.1; m.x += m.vx * dt; m.z += m.vz * dt; m.walk = true; m.act = null; } else m.walk = false;
    if (D.tko && this.pt > 2.4) return this.finish(m.idx, 'TKO');
    if (D.risen) { if ((D.up += dt) > 1.9) { this.phase = 'ready'; this.pt = .4; this.downInfo = null; o.down = false; this.emit('resume'); } return; }
    const n = Math.floor(D.t / .95); if (n > D.count && n <= 10) { D.count = n; this.emit('count', { n }); }
    if (this.manual[D.who]) {
      const i = I[D.who] || {}; const k = i.mashL ? 1 : i.mashR ? 2 : 0; if (k && D.t > 0) { D.meter += D.gain * (k !== D.last ? 1 : .35); D.last = k; }
      D.meter = clamp(D.meter - D.decay * dt); if (D.meter >= .995 && D.t > .9) this.rise(D, o);
    } else { D.meter = D.riseAt ? clamp(D.t / D.riseAt / .95) : clamp(Math.sin(D.t * .8) * .35); if (D.riseAt && D.t > D.riseAt * .95 && D.count < 10) this.rise(D, o); }
    if (D.count >= 10 && !D.risen) this.finish(m.idx, 'KO');
  }
  rise(D, o) { D.risen = true; D.up = 0; o.hp = clamp(58 - 9 * o.kds, 20, 58); o.sta = Math.max(o.sta, 55); o.safe = .5; o.daze = 0; o.adr = clamp(o.adr + 20, 0, 100); this.emit('rise', { who: o.idx, count: D.count }); }
  move(dt) {
    const [a, b] = this.f;
    for (const m of this.f) {
      m.x += (m.vx + m.kx) * dt; m.z += (m.vz + m.kz) * dt; const d = Math.exp(-dt * 7); m.kx *= d; m.kz *= d;
      m.rope = 0; for (const c of ['x', 'z']) { const v = Math.abs(m[c]) - RING; if (v > 0) { m.rope = Math.max(m.rope, v); m[c] -= Math.sign(m[c]) * v * Math.min(1, dt * 14); m[c] = clamp(m[c], -RING - .16, RING + .16); } }
    }
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1e-3, min = .80;
    if (d < min) { const s = (min - d) / 2 / d; a.x -= dx * s; a.z -= dz * s; b.x += dx * s; b.z += dz * s; }
    for (const i of [0, 1]) { const m = this.f[i], o = this.f[1 - i], t = Math.atan2(o.x - m.x, o.z - m.z); let e = t - m.face; e = Math.atan2(Math.sin(e), Math.cos(e)); m.face += e * Math.min(1, dt * 11); }
  }
  endRound() {
    const r = this.rs, m = (r.dmg[0] - r.dmg[1]) + (r.landed[0] - r.landed[1]) * .9 + (r.power[0] - r.power[1]) * .6;
    this.cards.forEach((c, j) => { const v = m + this.bias[j] + (this.rnd() - .5) * 5; const s = v >= 0 ? [10, 9] : [9, 10]; for (const i of [0, 1]) s[i] = Math.max(6, s[i] - r.kd[1 - i]); if (r.kd[0] !== r.kd[1] && s[0] === s[1]) s[r.kd[0] > r.kd[1] ? 0 : 1] = 10; c.push(s); });
    this.log.push(r); this.phase = 'roundEnd'; this.pt = 0; for (const f of this.f) { f.act = null; f.block = 0; } this.emit('bell', { n: 3 }); this.emit('roundEnd', { round: this.round });
    if (this.round >= this.rounds) this.decision();
  }
  decision() {
    const t = this.cards.map(c => c.reduce((s, r) => [s[0] + r[0], s[1] + r[1]], [0, 0])); let w = [0, 0]; t.forEach(s => { if (s[0] > s[1]) w[0]++; else if (s[1] > s[0]) w[1]++; });
    const win = w[0] === w[1] ? (this.f[0].total.dmg >= this.f[1].total.dmg ? 0 : 1) : w[0] > w[1] ? 0 : 1; const how = w[win] === 3 ? 'Unanimous decision' : w[1 - win] ? 'Split decision' : 'Majority decision';
    this.totals = t; this.finish(win, how);
  }
  finish(winner, how) { this.phase = 'over'; this.pt = 0; this.result = { winner, how, round: this.round, time: this.roundLen - Math.max(0, this.time) }; this.emit('over', this.result); }
  /** corner = 'ice' | 'water' | 'body' for each fighter */
  nextRound(corner = ['ice', 'ice']) {
    this.f.forEach((f, i) => {
      const c = corner[i]; f.hp = clamp(f.hp + 16 + (c === 'ice' ? 20 : 0), 1, 100); f.body = clamp(f.body + 10 + (c === 'body' ? 32 : 0), 0, 100); f.sta = f.maxSta; if (c === 'water') { f.adr = clamp(f.adr + 45, 0, 100); }
      f.kdRound = 0; f.daze = 0; f.rocked = 0; f.act = null; f.block = 0; f.vx = f.vz = f.kx = f.kz = 0; f.x = i ? 1.0 : -1.0; f.z = 0; f.down = false;
    });
    this.face(); this.round++; this.time = this.roundLen; this.rs = this.newStats(); this.phase = 'ready'; this.pt = 0; this.events.length = 0; this.emit('ready', { round: this.round });
  }
}
