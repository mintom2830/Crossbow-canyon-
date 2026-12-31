// Sword fight: the same ring, clock and footwork as boxing, but steel. One man falls and it is over.
import { Fight, PUNCH, SLIP, DUCK } from './combat.js';
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const NAME = { jab: 'cut', cross: 'back', hook: 'over', upper: 'thrust', kick: 'high', haymaker: 'lunge' };
/** dmg, spd and reach multiply; two hands on every grip */
export const SWORDS = {
  long:  { name: 'Longsword', note: 'Straight, quick and honest.', dmg: 1, spd: 1, reach: 1, price: 0 },
  katana:{ name: 'Katana', note: 'Lighter and faster. Cuts 8% deeper.', dmg: 1.08, spd: 1.13, reach: .97, price: 400000 },
  great: { name: 'Greatsword', note: 'Longest reach and the heaviest cut, but slow.', dmg: 1.42, spd: .88, reach: 1.12, price: 1500000 },
};
export class SwordFight extends Fight {
  constructor(a, b, opt = {}) { super(a, b, { ...opt, rounds: opt.rounds ?? 3 }); this.mode = 'sword'; [a, b].forEach((s, i) => { const w = SWORDS[s.sword] || SWORDS.long, f = this.f[i]; f.sword = w; f.x = i ? 1.35 : -1.35; }); this.face(); }
  nm(p) { return NAME[p] ?? p; }
  get special() { return 'lunge'; }
  get minDist() { return 1.22; }
  punch(m, o, w) { const P = PUNCH[w.p]; super.punch(m, o, w); const a = m.act; if (P.blade) { const k = m.sword.spd; a.start /= k; a.rec /= k; a.want = P.reach * m.sword.reach * .86; a.body = w.body && w.p !== 'lunge' && w.p !== 'over'; } }
  resolve(m, o, a) {
    const P = PUNCH[a.name]; if (!P.blade) return super.resolve(m, o, a);
    const d = this.dist, i = m.idx, e = o.act, heavy = a.name === 'over' || a.name === 'lunge';
    const miss = why => { a.res = 'miss'; m.sta = Math.max(0, m.sta - P.sta * .3); if (heavy) a.rec *= 1.2; this.emit('miss', { who: i, why, name: a.name, side: a.side }); };
    if (d > P.reach * m.sword.reach * m.reach || o.down || o.safe > 0) return miss('range');
    if (e?.type === 'slip' && e.t > SLIP.from && e.t < SLIP.to && (P.kind === 'thrust' || a.name === 'over')) { this.evaded(m, o); return miss('slip'); }
    if (e?.type === 'duck' && e.t > DUCK.from && e.t < DUCK.to && !a.body && P.kind === 'cut' && a.name !== 'over') { this.evaded(m, o); return miss('duck'); }
    let dmg = P.dmg * .33 * m.pow * m.sword.dmg * (.6 + .4 * m.sta / 100) * a.weak * (.9 + this.rnd() * .2);
    // two blades meeting in the middle
    if (e?.type === 'punch' && PUNCH[e.name].blade && !e.done && e.start - e.t < .07 && !heavy) { a.res = 'block'; e.done = true; e.res = 'block'; m.sta = Math.max(0, m.sta - 5); o.sta = Math.max(0, o.sta - 5); this.push(m, o, .9); this.push(o, m, .9); this.emit('clash', { who: i, name: a.name, k: 1, both: true }); return; }
    if (o.block && !e && (o.block === 2) === !!a.body) {
      if (o.blockT < .16 && a.name !== 'lunge') { a.res = 'parry'; a.rec += .32; o.counterT = .95; o.adr = clamp(o.adr + 20, 0, 100); m.sta = Math.max(0, m.sta - 7); this.emit('parry', { who: i, name: a.name, side: a.side, steel: true }); return; }
      a.res = 'block'; o.sta = Math.max(0, o.sta - dmg * (heavy ? 1.35 : .85)); o.adr = clamp(o.adr + 3, 0, 100); this.push(m, o, heavy ? 1.6 : .7); this.emit('clash', { who: i, name: a.name, k: heavy ? 1.4 : .8 });
      if (P.leak) { o.hp = Math.max(1, o.hp - dmg * P.leak); } if (o.sta <= 0) { o.act = { type: 'stagger', t: 0, dur: .8, broken: true }; o.block = 0; this.emit('guardbreak', { who: o.idx }); } return;
    }
    let mult = 1, counter = false; if (a.countering || m.counterT > 0) { mult *= 1.4; counter = true; m.counterT = 0; } if (o.rocked > 0) mult *= 1.15; if (o.moving < -.5) mult *= .9;
    dmg *= mult / o.chin; const r = this.rnd(), zone = a.body ? (r < .5 ? 'thigh' : 'belly') : P.kind === 'thrust' ? (r < .7 ? 'chest' : 'arm') : r < .5 ? 'chest' : r < .85 ? 'arm' : 'face';
    a.res = 'hit'; o.sinceHit = 0; o.combo++; this.rs.landed[i]++; m.total.landed++; m.total.dmg += dmg; this.rs.dmg[i] += dmg; if (heavy) { this.rs.power[i]++; m.total.power++; }
    m.adr = clamp(m.adr + dmg * .9, 0, 100); o.adr = clamp(o.adr + dmg * .7, 0, 100); this.push(m, o, .6 + dmg * .05); o.act = { type: 'stagger', t: 0, dur: clamp(.20 + dmg * .010, .2, .45) }; o.block = 0; o.buf = null; o.safe = .28;
    const I = o.inj, was = I.sl.includes(zone); this.emit('hit', { who: i, name: a.name, side: a.name === 'back' ? 0 : 1, body: a.body, steel: true, dmg: dmg * .45, counter, heavy, zone, hs: a.name === 'back' ? 1 : 0 });
    if (zone === 'face') { const k = a.name === 'back' ? 1 : 0; if (!(I.cut[k] > 0)) { I.cut[k] = .5; I.wet[1 + k] = .15; this.emit('injury', { who: o.idx, what: 'cut', side: k }); } I.flow[1 + k] = 1; }
    else { if (!was) { I.sl.push(zone); this.emit('injury', { who: o.idx, what: 's_' + zone, side: 0 }); } if (zone === 'thigh') I.leg[0] = clamp(I.leg[0] + .22); if (zone === 'arm' && !was) o.pow *= .93; }
    o.hp -= dmg; if (o.hp <= 0) this.knockdown(m, o, a, zone, false, dmg);
  }
  /** nobody beats the count with a sword in him */
  knockdown(m, o, a, zone, cold, dmg) { this.kdOut = true; super.knockdown(m, o, a, zone, cold, dmg); const D = this.downInfo; D.gone = true; D.out = false; D.tko = false; D.riseAt = null; const e = this.events[this.events.length - 1]; e.gone = true; e.steel = !!PUNCH[a.name].blade; }
  count(I, dt) { const D = this.downInfo, m = this.f[1 - D.who]; D.t += dt; m.walk = false; if (this.pt > 2.3) this.finish(m.idx, 'KO', { cut: true }); }
  nextRound(c) { super.nextRound(c); for (const i of [0, 1]) this.f[i].x = i ? 1.35 : -1.35; this.face(); }
}
