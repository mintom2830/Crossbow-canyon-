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
  // kicks: side = the leg that kicks. aim: head can be ducked or blocked high; body is blocked low; leg is checked with a low guard
  high:     { start: .330, hold: .04, rec: .46, dmg: 13.0, sta: 15,  reach: 1.42, kind: 'round', leak: .42, side: 1, kick: 'head' },
  low:      { start: .235, hold: .03, rec: .36, dmg: 5.6,  sta: 8.0, reach: 1.40, kind: 'round', leak: .38, side: 1, kick: 'leg' },
  push:     { start: .225, hold: .05, rec: .36, dmg: 4.6,  sta: 7.5, reach: 1.62, kind: 'push',  leak: .20, side: 1, kick: 'body' },
  // blades: cuts are blocked high, low cuts (Shift) are blocked low; thrusts go past a late guard
  cut:      { start: .270, hold: .05, rec: .34, dmg: 27,  sta: 8.0, reach: 1.98, kind: 'cut',    leak: 0,   side: 1, blade: true },
  back:     { start: .250, hold: .05, rec: .34, dmg: 24,  sta: 7.5, reach: 1.94, kind: 'cut',    leak: 0,   side: 1, blade: true },
  over:     { start: .390, hold: .05, rec: .46, dmg: 42,  sta: 14,  reach: 2.00, kind: 'cut',    leak: .12, side: 1, blade: true },
  thrust:   { start: .230, hold: .05, rec: .36, dmg: 23,  sta: 8.5, reach: 2.18, kind: 'thrust', leak: 0,   side: 1, blade: true },
  lunge:    { start: .420, hold: .08, rec: .60, dmg: 74,  sta: 0,   reach: 2.55, kind: 'thrust', leak: .25, side: 1, blade: true },
};
// where a clean punch lands on the head, by type of punch: [zone, share]
const ZONES = { straight: [['nose', .34], ['eye', .26], ['brow', .22], ['jaw', .18]], hook: [['jaw', .40], ['temple', .30], ['eye', .30]], upper: [['jaw', .62], ['nose', .22], ['brow', .16]], round: [['jaw', .42], ['temple', .40], ['eye', .18]] };
/** index 0 = the fighter's own left, 1 = own right. flow = bleeding now, wet = blood on the skin: [nose, left brow, right brow, mouth] */
export const newInjuries = () => ({ nose: 0, noseB: false, noseDir: 1, eye: [0, 0], cut: [0, 0], jaw: 0, jawB: false, skull: 0, skullB: false, rib: [0, 0], ribB: [false, false], leg: [0, 0], sl: [], flow: [0, 0, 0, 0], wet: [0, 0, 0, 0] });
const SIDE = ['left', 'right'], cap = s => s[0].toUpperCase() + s.slice(1);
/** plain-language list, worst first */
export function injuryList(I) {
  const o = []; for (const [k, n] of [['arm', 'Cut arm'], ['chest', 'Cut chest'], ['belly', 'Cut side'], ['thigh', 'Cut leg']]) if (I.sl.includes(k)) o.push(n); if (I.skullB) o.push('Cracked skull'); if (I.jawB) o.push('Broken jaw'); if (I.noseB) o.push('Broken nose'); for (const k of [0, 1]) { if (I.ribB[k]) o.push(`Cracked ${SIDE[k]} rib`); if (I.eye[k] > .9) o.push(`${cap(SIDE[k])} eye shut`); else if (I.eye[k] > .55) o.push(`${cap(SIDE[k])} eye closing`); if (I.leg[k] > .9) o.push(`${cap(SIDE[k])} leg gone`); else if (I.leg[k] > .55) o.push(`Bad ${SIDE[k]} leg`); if (I.cut[k] > .7) o.push(`Deep cut ${SIDE[k]} brow`); else if (I.cut[k] > 0) o.push(`Cut ${SIDE[k]} brow`); } return o;
}
export const SLIP = { dur: .44, from: .05, to: .34 }, DUCK = { dur: .54, from: .07, to: .42 };

export class Boxer {
  constructor(spec, idx) {
    this.spec = spec; this.idx = idx; this.gear = spec.gear || {};
    const s = spec.stats || {};
    this.pow = s.power ?? 1; this.spd = s.speed ?? 1; this.chin = s.chin ?? 1; this.wind = s.stamina ?? 1; this.reach = s.reach ?? 1;
    this.hp = 100; this.body = 100; this.sta = 100; this.adr = 0; this.daze = 0; this.rocked = 0;
    this.x = idx ? 1.0 : -1.0; this.z = 0; this.vx = this.vz = 0; this.kx = this.kz = 0; this.face = 0;
    this.act = null; this.block = 0; this.blockT = 9; this.counterT = 0; this.sinceHit = 9; this.combo = 0; this.lastPunch = null; this.lastSide = 1;
    this.buf = null; this.bufT = 0; this.kds = 0; this.kdRound = 0; this.down = false; this.pid = 0; this.safe = 0; this.moving = 0; this.strafe = 0; this.history = [];
    this.inj = newInjuries(); this.brain = 0; this.tears = 0;
    this.total = { thrown: 0, landed: 0, dmg: 0, power: 0, evades: 0 };
  }
  get maxSta() { return 45 + 55 * this.body / 100 - 7 * (this.inj.ribB[0] + this.inj.ribB[1]); }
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
  /** weapon fights rename the four punch buttons and the special */
  nm(p) { return p; }
  get special() { return 'haymaker'; }
  get minDist() { return .92; }
  newStats() { return { thrown: [0, 0], landed: [0, 0], dmg: [0, 0], kd: [0, 0], power: [0, 0] }; }
  emit(type, o = {}) { this.events.push({ type, ...o }); }
  bleed(m, dt) { const I = m.inj; for (let k = 0; k < 4; k++) if (I.flow[k] > 0) { I.wet[k] = Math.min(1, I.wet[k] + I.flow[k] * dt * .05); I.flow[k] *= Math.exp(-dt * .014); if (I.flow[k] < .03) I.flow[k] = 0; } }
  face() { for (const i of [0, 1]) { const m = this.f[i], o = this.f[1 - i]; m.face = Math.atan2(o.x - m.x, o.z - m.z); } }
  get dist() { const [a, b] = this.f; return Math.hypot(a.x - b.x, a.z - b.z); }

  /** advance one tick; intents = [{mx,mz,block,low,punch,body,slip,duck,special}, ...] */
  step(intents, dt = TICK) {
    this.now += dt; this.pt += dt; for (const m of this.f) this.bleed(m, dt);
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
    m.daze = Math.max(0, m.daze - 7.5 * m.chin * dt); m.brain = Math.max(0, m.brain - (m.inj.skullB ? .12 : .42) * dt); m.tears = Math.max(0, m.tears - dt); if (m.sinceHit > 1) m.combo = 0;
    // ---- buffered actions
    const want = I.special && m.adr >= 100 ? { p: this.special, body: false } : I.punch ? { p: I.punch === 'kick' ? (I.body ? 'low' : 'high') : I.punch, body: !!I.body } : null;
    if (want) { want.p = this.nm(want.p); m.buf = want; m.bufT = .22; }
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
    let sp = 1.65 * (.8 + .2 * m.spd) * (.72 + .28 * m.sta / 100); if (p) sp *= .3; else if (m.act?.type === 'stagger') sp *= .25; else if (m.act) sp *= .55; if (m.block) sp *= .6; if (m.rocked) sp *= .5; sp *= 1 - .30 * Math.max(m.inj.leg[0], m.inj.leg[1]);
    let mx = clamp(I.mx || 0, -1, 1), mz = clamp(I.mz || 0, -1, 1); const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    if (mx < 0) mx *= .86; m.moving = mx; m.strafe = mz;
    // z intent > 0 = circle to the fighter's own left
    let tx = (fx * mx + fz * mz) * sp, tz = (fz * mx - fx * mz) * sp;
    if (p && p.t < p.start && this.dist > p.want) { const k = p.name === 'haymaker' ? 1.9 : p.name === 'lunge' ? 3.4 : 1.75; tx += fx * k; tz += fz * k; }
    const k = 1 - Math.exp(-dt * 13); m.vx += (tx - m.vx) * k; m.vz += (tz - m.vz) * k;
    // ---- stamina
    const idle = !m.act && !m.block; const rate = (idle ? 13 : m.block ? 6 : 2.5) * m.wind * (m.sinceHit < .7 ? .6 : 1) * (m.inj.noseB ? .84 : 1) * (m.inj.ribB[0] || m.inj.ribB[1] ? .90 : 1);
    m.sta = clamp(m.sta + rate * dt, 0, m.maxSta);
  }

  punch(m, o, w) {
    const P = PUNCH[w.p], tired = m.sta < 14 ? 1.28 : 1; let side = P.side; if (P.kick) w.body = P.kick !== 'head';
    // hooks and uppercuts alternate hands naturally inside combinations
    if ((w.p === 'hook' || w.p === 'upper') && m.act?.type === 'punch' && m.lastSide === side) side = 1 - side;
    const spd = m.spd / tired / (m.rocked ? 1.25 : 1);
    if (w.p === this.special) m.adr = 0;
    m.act = { type: 'punch', name: w.p, body: w.body && w.p !== 'haymaker', leg: P.kick === 'leg', side, t: 0, start: P.start / spd, hold: P.hold, rec: P.rec / spd, id: ++m.pid, done: false, res: null, want: P.reach * m.reach * .80,
      weak: m.sta < 6 ? .55 : 1, countering: m.counterT > 0 };
    m.sta = Math.max(0, m.sta - P.sta / Math.sqrt(m.wind)); m.lastPunch = w.p; m.lastSide = side; m.buf = null; m.block = 0;
    this.rs.thrown[m.idx]++; m.total.thrown++; m.history.push(w.p + (w.body && !P.kick ? '_b' : '')); if (m.history.length > 9) m.history.shift();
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
    if (!a.body && e?.type === 'slip' && e.t > SLIP.from && e.t < SLIP.to && P.kind !== 'hook' && P.kind !== 'round') { this.evaded(m, o); return miss('slip'); }
    if (a.name === 'push' && e?.type === 'slip' && e.t > SLIP.from && e.t < SLIP.to) { this.evaded(m, o); return miss('slip'); }
    if (!a.body && e?.type === 'duck' && e.t > DUCK.from && e.t < DUCK.to) { if (P.kind !== 'upper') { this.evaded(m, o); return miss('duck'); } mult *= 1.4; }
    let dmg = P.dmg * DMG * m.pow * (.55 + .45 * m.sta / 100) * a.weak * (.9 + this.rnd() * .2);
    if (o.block && !e) {
      const right = (o.block === 2) === !!a.body;
      if (right) {
        if (o.blockT < .15 && a.name !== 'haymaker') {       // perfectly timed guard
          a.res = 'parry'; a.rec += .24; o.counterT = .75; o.adr = clamp(o.adr + 18, 0, 100); m.sta = Math.max(0, m.sta - 6); this.emit('parry', { who: i, name: a.name, side: a.side }); return;
        }
        const leak = P.leak; o.sta = Math.max(0, o.sta - dmg * 2.1 * (P.kick === 'leg' ? .3 : 1)); if (P.kick === 'leg') m.inj.leg[a.side ? 1 : 0] = clamp(m.inj.leg[a.side ? 1 : 0] + .03); a.res = 'block'; o.sinceHit = 0; o.adr = clamp(o.adr + 1.5, 0, 100);
        this.hurt(m, o, a, dmg * leak, true); this.push(m, o, (P.kind === 'push' ? 1.7 : .5) + dmg * .05); this.emit('blocked', { who: i, name: a.name, side: a.side, body: a.body, leg: a.leg, dmg });
        if (o.sta <= 0) { o.act = { type: 'stagger', t: 0, dur: .75, broken: true }; o.block = 0; this.emit('guardbreak', { who: o.idx }); }
        return;
      }
    }
    let counter = false;
    if (a.countering || m.counterT > 0) { mult *= 1.5; counter = true; m.counterT = 0; } else if (e?.type === 'punch' && e.t < e.start) { mult *= 1.22; counter = true; }
    if (o.rocked > 0) mult *= 1.18; if (o.moving > .5) mult *= 1.08; else if (o.moving < -.5) mult *= .9;
    dmg *= mult / o.chin; if (o.combo > 3) dmg *= .7; if (o.gear.gum && !a.body && !a.leg) dmg *= .9;
    const hs = a.side ? 0 : 1; let zone; if (a.leg) zone = 'leg'; else if (a.body) zone = P.kind === 'hook' ? (hs ? 'liver' : 'ribs') : 'solar'; else { let r = this.rnd(); zone = 'jaw'; for (const [z, w] of ZONES[P.kind]) if ((r -= w) < 0) { zone = z; break; } }
    if (a.body && (o.inj.ribB[hs] || o.inj.ribB[1 - hs] && zone === 'solar')) dmg *= 1.18;
    a.res = 'hit'; o.sinceHit = 0; o.combo++;
    this.rs.landed[i]++; m.total.landed++; m.total.dmg += dmg; this.rs.dmg[i] += dmg; if (heavy) { this.rs.power[i]++; m.total.power++; }
    m.adr = clamp(m.adr + dmg * 1.15, 0, 100); o.adr = clamp(o.adr + dmg * .8, 0, 100);
    this.push(m, o, a.name === 'push' ? 2.9 : a.leg ? .2 : .35 + dmg * .24);
    // interrupt + stagger
    const inPunch = e?.type === 'punch' && e.t < e.start;
    if (!(inPunch && dmg < 2.2) && !(e?.name === 'haymaker' && dmg < 4.5 && inPunch)) { const dur = clamp((.10 + dmg * .042) * (o.combo > 2 ? .6 : 1), .1, .42); o.act = { type: 'stagger', t: 0, dur }; o.block = 0; o.buf = null; }
    const was = o.rocked > 0; if (!a.body) o.daze += dmg * (o.inj.jawB ? 1.25 : 1); else o.daze += dmg * .25;
    this.emit('hit', { who: i, name: a.name, side: a.side, body: a.body, leg: a.leg, dmg, counter, heavy, zone, hs });
    if (o.daze > 15 && !was && o.hp > 0) { o.rocked = 1.9; o.daze = 4; this.emit('rocked', { who: o.idx }); }
    const cold = this.injure(m, o, a, dmg, zone, hs);
    if (cold) o.hp = Math.min(o.hp, dmg * .5);
    this.hurt(m, o, a, dmg, false, zone, cold);
  }
  /** what the punch did to the body. Returns true when it switches the lights off whatever health is left */
  injure(m, o, a, dmg, z, hs) {
    const I = o.inj, r = this.rnd, say = (what, side = hs) => this.emit('injury', { who: o.idx, what, side }), head = !a.body;
    if (z === 'leg') { const was = I.leg[0]; I.leg[0] = clamp(was + dmg * (o.gear.shin ? .026 : .052)); if (was <= .55 && I.leg[0] > .55) say('leg', 0); if (was <= .9 && I.leg[0] > .9) say('legout', 0); return false; }
    if (head) o.brain = clamp(o.brain + dmg * (z === 'jaw' || z === 'temple' ? .85 : .40), 0, 100);
    if (z === 'nose') {
      I.nose += dmg * .040; if (I.nose > .25 && I.flow[0] < .25 && r() < .25) I.flow[0] = .3;
      if (!I.noseB && dmg > 1.6 && I.nose > .36 && r() < (I.nose - .36) * .5 + (dmg - 1.6) * .05) { I.noseB = true; I.noseDir = a.side ? -1 : 1; I.flow[0] = 1; I.wet[0] = Math.max(I.wet[0], .18); o.tears = 4.5; say('nose'); } else if (I.noseB) { I.flow[0] = Math.min(1, I.flow[0] + .3); o.tears = Math.max(o.tears, 1.2); }
    }
    if (z === 'eye' || z === 'temple') { const was = I.eye[hs]; I.eye[hs] = clamp(was + dmg * (z === 'eye' ? .030 : .008)); if (was <= .55 && I.eye[hs] > .55) say('eye'); if (was <= .9 && I.eye[hs] > .9) say('shut'); }
    if (z === 'brow' || z === 'eye') {
      if (I.cut[hs] > 0) { const was = I.cut[hs]; I.cut[hs] = clamp(was + dmg * (o.gear.cream ? .018 : .035)); I.flow[1 + hs] = Math.min(1, I.flow[1 + hs] + .25); if (was <= .7 && I.cut[hs] > .7) say('deep'); }
      else if (dmg > 2 && r() < (.02 + (dmg - 2) * .02 + (z === 'brow' ? .05 : 0)) * (o.gear.cream ? .5 : 1)) { I.cut[hs] = .3; I.flow[1 + hs] = .8; I.wet[1 + hs] = .12; say('cut'); }
    }
    if (z === 'jaw') { I.jaw += dmg * .030; if (dmg > 2.4 && r() < .10) I.flow[3] = Math.max(I.flow[3], .4); if (!I.jawB && dmg > 3.4 && I.jaw > .7 && r() < .20) { I.jawB = true; I.flow[3] = 1; say('jaw'); } }
    if (z === 'temple') { I.skull += dmg * .038; if (!I.skullB && dmg > 4 && I.skull > .55 && r() < .28) { I.skullB = true; o.rocked = Math.max(o.rocked, 2.4); o.brain = Math.max(o.brain, 70); say('skull'); return dmg > 8; } }
    if (z === 'liver' || z === 'ribs') {
      I.rib[hs] += dmg * .042; if (!I.ribB[hs] && dmg > 2.2 && I.rib[hs] > .6 && r() < .25) { I.ribB[hs] = true; o.sta *= .7; say('rib'); }
      if (z === 'liver' && dmg > 3 && r() < .06 + (1 - o.body / 100) * .22) { o.act = { type: 'stagger', t: 0, dur: 1.05, fold: true }; o.block = 0; o.buf = null; o.sta *= .45; this.emit('liver', { who: o.idx }); }
    }
    // one-punch knockout: a big clean shot on the chin or temple of a badly shaken fighter, or any solid one on a cracked skull
    return head && ((z === 'jaw' || z === 'temple') && dmg + o.brain * .06 > 14.5 || I.skullB && dmg > 5.5);
  }
  evaded(m, o) { o.counterT = .8; o.adr = clamp(o.adr + 11, 0, 100); o.total.evades++; this.emit('slipped', { who: o.idx }); }
  push(m, o, k) { const fx = Math.sin(m.face), fz = Math.cos(m.face); o.kx += fx * k; o.kz += fz * k; }
  hurt(m, o, a, dmg, blocked, zone, cold) {
    if (a.leg) o.hp -= dmg * .38; else if (a.body) { o.body = clamp(o.body - dmg * 1.25, 0, 100); o.hp -= dmg * .5; o.sta = Math.max(0, o.sta - dmg * 1.1); } else o.hp -= dmg;
    if (blocked) { o.hp = Math.max(1, o.hp); return; }
    if (o.body <= 0) { o.hp = 0; o.body = 18; }
    if (o.hp <= 0) this.knockdown(m, o, a, zone, cold, dmg);
  }
  knockdown(m, o, a, zone, cold, dmg = 0) {
    o.hp = 0; o.kds++; o.kdRound++; o.down = true; o.act = null; o.block = 0; o.rocked = 0; this.rs.kd[m.idx]++; m.act = m.act && { ...m.act };
    this.phase = 'down'; this.pt = 0;
    const tko = o.kdRound >= 3;
    const grit = .97 - .24 * (o.kds - 1) - (1 - o.body / 100) * .22 - (a.name === 'haymaker' ? .18 : 0) + (o.chin - 1) * .35;
    // unconscious, or just off his feet? The player always comes round, unless the skull has gone
    const I = o.inj, man = this.manual[o.idx], out = !a.body && (cold || this.rnd() < clamp((o.brain - 40) / 110, 0, .45) + (a.name === 'haymaker' ? .15 : 0)), gone = out && (!man || I.skullB && dmg > 4.6 && o.kds > 1);
    if (!a.body) o.brain = clamp(o.brain + 12, 0, 100);
    this.downInfo = { out, gone, wake: out ? 1.4 + o.brain * .016 : 0, zone, who: o.idx, count: 0, t: -1.15, meter: 0, need: 1, decay: .10 + .05 * o.kds, gain: .115 / (1 + .36 * (o.kds - 1)) * (1 - (100 - o.body) * .0022), last: 0, tko,
      riseAt: man || gone ? null : this.rnd() < grit ? 3.5 + this.rnd() * 5 + (o.kds - 1) * .7 : null, risen: false, how: a.name, body: a.body };
    this.emit('knockdown', { who: o.idx, name: a.name, body: a.body, side: a.side, tko, out, gone, zone });
  }
  count(I, dt) {
    const D = this.downInfo, o = this.f[D.who], m = this.f[1 - D.who]; D.t += dt;
    // the other fighter goes to a neutral corner
    const cx = o.x > 0 ? -2.2 : 2.2, cz = o.z > 0 ? -2.2 : 2.2, dx = cx - m.x, dz = cz - m.z, l = Math.hypot(dx, dz);
    if (!D.risen && l > .1 && this.pt > .9) { m.vx = dx / l * 1.1; m.vz = dz / l * 1.1; m.x += m.vx * dt; m.z += m.vz * dt; m.walk = true; m.act = null; } else m.walk = false;
    if (D.tko && this.pt > 2.4) return this.finish(m.idx, 'TKO');
    if (D.gone && this.pt > 3.1) return this.finish(m.idx, 'KO', { out: true });   // no count over an unconscious man
    if (D.risen) { if ((D.up += dt) > 1.9) { this.phase = 'ready'; this.pt = .4; this.downInfo = null; o.down = false; this.emit('resume'); } return; }
    const n = Math.floor(D.t / .95); if (n > D.count && n <= 10) { D.count = n; this.emit('count', { n }); }
    if (this.manual[D.who]) {
      const i = I[D.who] || {}; const k = i.mashL ? 1 : i.mashR ? 2 : 0; if (k && D.t > Math.max(0, D.wake - 1.15)) { D.meter += D.gain * (k !== D.last ? 1 : .35); D.last = k; }
      D.meter = clamp(D.meter - D.decay * dt); if (D.meter >= .995 && D.t > .9) this.rise(D, o);
    } else if (!D.gone) { D.meter = D.riseAt ? clamp(D.t / D.riseAt / .95) : clamp(Math.sin(D.t * .8) * .35); if (D.riseAt && D.t > D.riseAt * .95 && D.count < 10) this.rise(D, o); }
    if (D.count >= 10 && !D.risen) this.finish(m.idx, 'KO');
  }
  rise(D, o) { D.risen = true; D.up = 0; o.hp = clamp(58 - 9 * o.kds, 20, 58); o.sta = Math.max(o.sta, 55); o.safe = .5; o.daze = 0; o.brain = Math.max(0, o.brain - 14); if (D.out) o.rocked = 1.2; o.adr = clamp(o.adr + 20, 0, 100); this.emit('rise', { who: o.idx, count: D.count }); }
  move(dt) {
    const [a, b] = this.f;
    for (const m of this.f) {
      m.x += (m.vx + m.kx) * dt; m.z += (m.vz + m.kz) * dt; const d = Math.exp(-dt * 7); m.kx *= d; m.kz *= d;
      m.rope = 0; for (const c of ['x', 'z']) { const v = Math.abs(m[c]) - RING; if (v > 0) { m.rope = Math.max(m.rope, v); m[c] -= Math.sign(m[c]) * v * Math.min(1, dt * 14); m[c] = clamp(m[c], -RING - .16, RING + .16); } }
    }
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1e-3, min = this.minDist;
    if (d < min) { const s = (min - d) / 2 / d; a.x -= dx * s; a.z -= dz * s; b.x += dx * s; b.z += dz * s; }
    for (const i of [0, 1]) { const m = this.f[i], o = this.f[1 - i], t = Math.atan2(o.x - m.x, o.z - m.z); let e = t - m.face; e = Math.atan2(Math.sin(e), Math.cos(e)); m.face += e * Math.min(1, dt * 11); }
  }
  endRound() {
    const r = this.rs, m = (r.dmg[0] - r.dmg[1]) + (r.landed[0] - r.landed[1]) * .9 + (r.power[0] - r.power[1]) * .6;
    this.cards.forEach((c, j) => { const v = m + this.bias[j] + (this.rnd() - .5) * 5; const s = v >= 0 ? [10, 9] : [9, 10]; for (const i of [0, 1]) s[i] = Math.max(6, s[i] - r.kd[1 - i]); if (r.kd[0] !== r.kd[1] && s[0] === s[1]) s[r.kd[0] > r.kd[1] ? 0 : 1] = 10; c.push(s); });
    this.log.push(r); this.phase = 'roundEnd'; this.pt = 0; for (const f of this.f) { f.act = null; f.block = 0; } this.emit('bell', { n: 3 }); const hurt = this.f.map(f => this.unfit(f)); if (hurt[0] !== hurt[1]) return this.finish(hurt[0] ? 1 : 0, 'Doctor’s stoppage', { stop: true });
    this.emit('roundEnd', { round: this.round }); if (this.round >= this.rounds) this.decision();
  }
  /** the ringside doctor looks at both fighters between rounds */
  unfit(f) { const I = f.inj; return I.cut[0] >= 1 || I.cut[1] >= 1 || I.eye[0] > .97 && I.eye[1] > .97; }
  decision() {
    const t = this.cards.map(c => c.reduce((s, r) => [s[0] + r[0], s[1] + r[1]], [0, 0])); let w = [0, 0]; t.forEach(s => { if (s[0] > s[1]) w[0]++; else if (s[1] > s[0]) w[1]++; });
    const win = w[0] === w[1] ? (this.f[0].total.dmg >= this.f[1].total.dmg ? 0 : 1) : w[0] > w[1] ? 0 : 1; const how = w[win] === 3 ? 'Unanimous decision' : w[1 - win] ? 'Split decision' : 'Majority decision';
    this.totals = t; this.finish(win, how);
  }
  finish(winner, how, x = {}) { this.phase = 'over'; this.pt = 0; this.result = { ...x, winner, how, round: this.round, time: this.roundLen - Math.max(0, this.time) }; this.emit('over', this.result); }
  /** corner = 'ice' | 'cut' | 'water' | 'body' for each fighter */
  nextRound(corner = ['ice', 'ice']) {
    this.f.forEach((f, i) => {
      const c = corner[i]; f.hp = clamp(f.hp + 16 + (c === 'ice' ? 20 : 0), 1, 100); f.body = clamp(f.body + 10 + (c === 'body' ? 32 : 0), 0, 100); f.sta = f.maxSta; if (c === 'water') { f.adr = clamp(f.adr + 45, 0, 100); }
      const I = f.inj; f.brain *= c === 'ice' ? .5 : .65; f.tears = 0; for (const k of [0, 1]) { I.eye[k] *= c === 'ice' ? .62 : .94; I.cut[k] *= c === 'cut' ? .45 : 1; I.leg[k] *= c === 'body' ? .45 : .8; } for (let k = 0; k < 4; k++) { I.wet[k] *= .3; I.flow[k] *= c === 'cut' ? .05 : .5; } if (c === 'cut') f.hp = Math.min(100, f.hp + 8);
      f.kdRound = 0; f.daze = 0; f.rocked = 0; f.act = null; f.block = 0; f.vx = f.vz = f.kx = f.kz = 0; f.x = i ? 1.0 : -1.0; f.z = 0; f.down = false;
    });
    this.face(); this.round++; this.time = this.roundLen; this.rs = this.newStats(); this.phase = 'ready'; this.pt = 0; this.events.length = 0; this.emit('ready', { round: this.round });
  }
}
