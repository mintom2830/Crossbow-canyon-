// Opponent brain: footwork, combinations, reactions with human-like delay, and pattern reading.
import { PUNCH } from './combat.js';
const BLADES = [['jab'], ['cross'], ['upper'], ['jab', 'cross'], ['cross', 'jab'], ['jab', 'hook'], ['upper', 'jab'], ['jab_b'], ['cross_b', 'jab'], ['hook'], ['push', 'hook'], ['jab', 'cross', 'upper']];
const COMBOS = {
  long: [['jab'], ['jab', 'jab'], ['jab', 'cross'], ['jab', 'jab', 'cross'], ['cross'], ['jab', 'cross_b']],
  close: [['jab', 'cross', 'hook'], ['hook', 'cross'], ['cross', 'hook'], ['upper', 'hook'], ['jab', 'upper'], ['hook', 'hook'], ['jab', 'cross', 'hook', 'cross']],
  kick: [['low'], ['jab', 'low'], ['push'], ['jab', 'cross', 'low'], ['high'], ['cross', 'high'], ['jab', 'push']],
  body: [['hook_b', 'hook'], ['jab', 'cross_b', 'hook'], ['cross_b', 'hook_b'], ['jab_b', 'cross'], ['hook_b', 'upper'], ['cross_b', 'hook_b', 'upper']],
};
export class Brain {
  constructor(style, rng = Math.random) {
    this.s = { aggression: .5, range: 1.45, block: .4, evade: .15, counter: .3, react: .17, body: .2, close: .5, circle: .5, read: .2, tempo: 1, kick: .1, ...style };
    this.r = rng; this.queue = []; this.next = .8; this.seen = 0; this.resp = null; this.dir = rng() < .5 ? 1 : -1; this.dirT = 1; this.blockT = 0; this.low = false; this.t = 0; this.wantRange = this.s.range; this.gap = 0;
  }
  pick(a) { return a[Math.floor(this.r() * a.length)]; }
  think(m, o, fight, dt) {
    const s = this.s, r = this.r, I = { mx: 0, mz: 0 }; this.t += dt; const dist = fight.dist, p = o.punching;
    const tired = m.sta < 24, hurt = m.hp < 28 || m.rocked > 0, fresh = m.sta > 55;
    // ---- see a punch coming -> decide once, act after the reaction delay
    if (p && p.id !== this.seen && p.t < p.start) {
      this.seen = p.id; const key = p.name + (p.body ? '_b' : ''), same = o.history.filter(h => h === key).length / Math.max(6, o.history.length);
      const read = s.read * Math.max(0, same - .3) * 2.2 + (o.combo ? 0 : 0) + (m.combo > 1 ? .25 : 0);
      const hs = p.side ? 0 : 1, blind = Math.max(m.inj.eye[hs], m.inj.wet[1 + hs] * .5, m.tears > 0 ? .5 : 0);   // a closed or bloody eye does not see it coming
      const x = r(), eb = (s.block + read + (hurt ? .12 : 0) + (fight.mode === 'sword' ? .14 : 0)) * (1 - .55 * blind), ee = (s.evade + read * .5) * (m.sta > 20 ? 1 : .3) * (1 - .65 * blind), P = PUNCH[p.name];
      let what = null; if (dist < P.reach * o.reach + .25) { if (x < ee && (!p.body || p.name === 'push')) what = P.kind === 'hook' || P.kind === 'round' || P.kind === 'cut' && p.name !== 'over' ? 'duck' : P.kind === 'upper' ? 'back' : 'slip'; else if (x < ee + eb) what = p.body ? 'low' : 'high'; else if (x < ee + eb + .1) what = 'back'; }
      if (what) this.resp = { what, at: this.t + s.react * (.8 + r() * .5) * (p.name === 'haymaker' ? 1.3 : 1) };
    }
    if (this.resp && this.t >= this.resp.at) {
      const w = this.resp.what; this.resp = null;
      if (w === 'slip') I.slip = r() < .5 ? -1 : 1; else if (w === 'duck') I.duck = true; else if (w === 'back') this.backT = .28; else { this.blockT = .34 + r() * .35; this.low = w === 'low'; }
      if (w !== 'back') this.queue.length = 0;
    }
    // ---- punish openings
    if (m.counterT > .1 && !this.queue.length && r() < s.counter * dt * 14) { this.queue = r() < .5 ? ['cross', 'hook'] : ['hook', 'cross']; this.blockT = 0; }
    if (o.rocked > .2 && !this.queue.length && !tired && r() < s.aggression * dt * 9) this.queue = [...this.pick(COMBOS.close)];
    if (m.adr >= 100 && !this.queue.length && dist < (fight.mode === 'sword' ? 2.3 : 1.4) && r() < dt * (o.rocked > 0 ? 3 : .45) * s.aggression * 1.6) { I.special = true; this.next = 1; return I; }
    // ---- start a combination
    this.next -= dt * (hurt ? .7 : 1);
    if (this.next <= 0 && !this.queue.length && this.blockT <= 0) {
      const armed = fight.mode === 'sword', long = dist > 1.2, b = r() < s.body, set = armed ? BLADES : r() < s.kick ? COMBOS.kick : b ? COMBOS.body : (long && r() > s.close) ? COMBOS.long : r() < s.close ? COMBOS.close : COMBOS.long;
      if (!tired || r() < .25) this.queue = [...this.pick(set)]; if (r() < s.tempo - 1 && fresh) this.queue.push('hook');
      this.next = (armed ? 1.6 + r() * 1.9 : .55 + r() * 1.5) * (1.55 - s.aggression) / s.tempo + (tired ? 1.1 : 0); this.wantRange = s.range * (.92 + r() * .2) * (armed ? 1.42 : 1);
    }
    if (this.queue.length) {
      const [n, body] = this.queue[0].split('_'), P = PUNCH[fight.nm(n)], reach = (P.kick ? P.reach - .12 : P.reach) * m.reach * .97, free = !m.act || (m.act.type === 'punch' && m.act.t > m.act.start + m.act.hold + m.act.rec * .45);
      if (dist < reach + .16) { if (free && this.gap <= 0) { I.punch = n; I.body = !!body; this.queue.shift(); this.gap = .05 + r() * .06 / s.tempo; } } else { I.mx = 1; if ((this.chase = (this.chase || 0) + dt) > .9) { this.queue.length = 0; this.chase = 0; } }
      if (m.act?.type === 'stagger') { if (m.act.fold || r() < .5) this.queue.length = 0; }
    } else this.chase = 0;
    this.gap -= dt;
    // ---- footwork
    if (!this.queue.length) {
      const want = hurt || tired ? this.wantRange + .35 : this.wantRange, e = dist - want; if (Math.abs(e) > .07) I.mx = Math.max(-1, Math.min(1, e * 3));
      if ((this.dirT -= dt) < 0) { this.dirT = .8 + r() * 1.8; this.dir = r() < s.circle ? (r() < .5 ? -1 : 1) : 0; }
      I.mz = this.dir * .7; if (Math.max(Math.abs(m.x), Math.abs(m.z)) > 2.15) { I.mz = this.dir || 1; if (I.mx < 0) I.mx *= .3; }
    }
    if (this.backT > 0) { this.backT -= dt; I.mx = -1; }
    if (this.blockT > 0) { this.blockT -= dt; if (!this.queue.length) { I.block = true; I.low = this.low; } }
    else if (hurt && !this.queue.length && dist < 1.5 && m.sta > 12) { I.block = true; I.low = false; }
    return I;
  }
}
