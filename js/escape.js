// The escape: three lanes, one boat, the water police right behind it. It ends when they have you.
// Everything lives in canal space; a "row" is one decision (change lane, hop, duck or ride a roof).
import { U, rng, clamp, lerp, damp, smooth } from './core.js';
import { CHUNK } from './track.js';
import * as B from './boats.js';
import { solidMesh } from './city.js';
import { Coins } from './coins.js';
import { keep } from './save.js';
import { Storm, Fireworks } from './events.js';

export const LANE = 5.2;
const G = 24, HOP = 10.6, R = Math.random, rnd = (a, b) => a + (b - a) * R(), SEE = 235;
const slope = (h, u) => h * (.55 * u + .45 * u * u);
// lo..hi is the height it fills; soft things break and cost a stumble, the rest stop a boat dead
const KIND = {
  boom: { geo: B.boomGeo, hw: 2.0, len: .7, lo: -1, hi: .82, soft: 1 },
  gate: { geo: B.gateGeo, hw: 2.1, len: .4, lo: 1.35, hi: 4, soft: 1 },
  row: { geo: v => B.rowGeo(v % 4), hw: .8, len: 4.5, lo: -1, hi: .8, soft: 1, wob: .1 },
  mine: { geo: B.mineGeo, hw: .55, len: 1.0, lo: -1, hi: .85, soft: 1 },
  gondola: { geo: v => B.gondolaGeo(v % 2), hw: .75, len: 9.4, lo: -1, hi: 2.4, soft: 1, wob: .08 },
  sampan: { geo: v => B.sampanGeo(v % 4), hw: .8, len: 6, lo: -1, hi: 2.2, soft: 1, wob: .1 },
  barge: { geo: v => B.bargeGeo(v % 3), hw: 1.35, len: 9.0, lo: -1, hi: 1.7, wob: .05 },
  taxi: { geo: B.taxiGeo, hw: 1.15, len: 8.2, lo: -1, hi: 1.9, wob: .04 },
  rock: { geo: v => B.boulderGeo(v % 2), hw: 1.7, len: 3.4, lo: -1, hi: 2, scale: 1.75, still: 1 },
  bus: { geo: v => B.busGeo(v % 3), hw: B.BUS.hw, len: B.BUS.len, lo: -1, hi: B.BUS.h, deck: B.BUS.h, still: .35 },
  slip: { geo: () => B.rampGeo(11, 1.95, 3.0), hw: 1.95, len: 11, h: 3.0, ramp: 1, still: 1 },
  leap: { geo: () => B.rampGeo(17, 2.25, 3.1), hw: 2.25, len: 17, h: 3.1, ramp: 1, leap: 1, still: 1 },
  police: { make: () => B.policeBoat(), hw: 2.75, len: 2.7, lo: -1, hi: 2.4, wob: 0 },
  magnet: { geo: B.magnetGeo, pick: 1 }, star: { geo: B.starGeo, pick: 1 }, ring: { geo: B.lifeGeo, pick: 1 }, jet: { geo: B.bottleGeo, pick: 1 },
};
export const POWER = { magnet: { name: 'Magnet', t: 11, say: 'Coins fly to you' }, star: { name: 'Double score', t: 13, say: 'Everything counts twice' }, ring: { name: 'Life ring', t: 0, say: 'Saves you from one crash' }, jet: { name: 'Prosecco power', t: 5.5, say: 'Smash through everything' } };
// three small jobs at a time; finish them and every metre is worth more from then on
const JOBS = [['coins', n => `Collect ${n} coins`, [40, 90, 160, 260, 400]], ['hops', n => `Hop over ${n} barriers`, [5, 10, 18, 28, 40]], ['dist', n => `Get ${n} metres away`, [600, 1200, 2000, 3000, 4500]], ['ducks', n => `Duck under ${n} beams`, [4, 9, 15, 24, 35]], ['roofs', n => `Drive over ${n} water buses`, [2, 5, 9, 14, 22]], ['powers', n => `Grab ${n} power-ups`, [2, 4, 7, 10, 14]], ['leaps', n => n > 1 ? `Jump over ${n} bridges` : 'Jump over a bridge', [1, 2, 3, 5, 7]], ['clean', n => `Go ${n} metres without a hit`, [400, 800, 1300, 2000, 3000]], ['near', n => `Slip past ${n} boats at the last moment`, [3, 6, 10, 16, 24]]];

export class Escape {
  constructor(g) { this.g = g; this.items = []; this.pool = {}; this.coins = new Coins(g.scene, g.track); this.bank = keep.num('coins'); this.level = keep.num('jobs'); this.done = keep.get('jobsdone', '000').split('').map(Number); this.trail = Array.from({ length: 64 }, () => [0, 0]); }
  get mult() { return Math.min(20, 1 + this.level); }
  jobs() { return [0, 1, 2].map(i => { const n = this.level * 3 + i, [key, say, tiers] = JOBS[n % JOBS.length], want = tiers[Math.min(tiers.length - 1, Math.floor(n / JOBS.length))]; return { key, want, text: say(want.toLocaleString('en-US')), done: !!this.done[i], have: Math.min(want, Math.floor(this.tally?.[key] || 0)) }; }); }
  speed(s) { const b = this.g.player.spec; return (24.5 + 19.5 * (1 - Math.exp(-Math.max(0, s - 60) / 2600))) * Math.pow(b.cruise / 30, .6); }

  clear() { this.mood?.end(); this.mood = null; for (const q of this.items) this.drop(q); this.items.length = 0; this.coins.clear(); }
  begin() {
    const g = this.g, p = g.player; this.clear(); this.r = rng(g.track.seed * 13 + 77); this.next = 112; this.end = 40; this.lane = 0; this.guide = []; this.decor = 1; this.sincePower = 0; this.t = 0; this.fines = 0;
    this.tally = { coins: 0, hops: 0, ducks: 0, roofs: 0, powers: 0, leaps: 0, dist: 0, clean: 0, near: 0 }; this.cleanFrom = 0; this.power = {}; this.shield = false; this.strike = 0; this.near = 3.4; this.gap = -8.6; this.view = 1; this.streak = 0; this.streakT = 0; this.jobsWon = 0; this.banked = 0; this.notes = []; this.moodT = rnd(17, 24); this.want = null; this.last = null;
    Object.assign(p, { lane: 0, from: 0, s: 24, d: 0, dv: 0, v: 20, y: 0, vy: 0, g: G, duck: 0, dip: 0, hopQ: 0, caught: false, on: null, side: 0, safe: 0, boosting: false, spun: 0 }); this.over = 0; for (const t of this.trail) t[0] = t[1] = 0; this.lesson = +keep.get('taught', '0') ? 9 : 0; this.told = -1;
    for (let i = 0; i < 2; i++) { const c = { obj: g.take('cop', B.policeBoat), s: p.s - 8 - i * 4, d: i ? 3.3 : -3.3, vs: 20, vd: 0, y: 0, air: false, ramp: null, yaw: 0, roll: 0, pitch: 0, side: i ? 1 : -1, stun: 0, cool: 0 }; c.obj.userData.body.userData.mats.u.uChar.value = 0; g.cops.push(c); }
  }

  // ---------------------------------------------------------------- laying out the canal
  put(kind, lane, s, o = {}) { // s is the near end, except for pick-ups and things with no length to speak of
    const K = KIND[kind], T = this.g.city.town, v = o.v ?? (kind === 'rock' ? +(T.rocks === 'ice') : this.r.int(0, 11)), key = K.make ? kind : kind + v, obj = this.pool[key]?.pop() || (K.make ? K.make() : solidMesh(K.geo(v)));
    obj.rotation.order = 'YXZ'; obj.visible = true; obj.rotation.set(0, 0, 0); obj.scale.setScalar(K.scale || 1); this.g.scene.add(obj); const len = K.len || 1.6, q = { kind, K, key, obj, lane, len, s: s + (K.pick ? 0 : len / 2), d: lane * LANE + (o.off || 0), y: 0, yaw: o.yaw || 0, ph: R() * 6, run: 0, ...o }; q.s0 = q.s; this.items.push(q); return q;
  }
  drop(q) { this.g.scene.remove(q.obj); (this.pool[q.key] ||= []).push(q.obj); q.gone = true; }
  // clear water is kept round every bridge; the green ones get a take-off ramp instead
  zone(s) { for (let i = Math.max(0, Math.floor((s - 60) / CHUNK)); ; i++) { const P = this.g.track.plan(i); if (!P.bridge) { if (P.s0 > s + 260) return { a: 1e9, b: 1e9 }; continue; } const iron = P.bridge === 'iron', a = P.sb - (iron ? 43 + this.speed(P.sb) * .85 : 11), b = P.sb + (iron ? 36 : 8); if (b > s) return { a, b, P, iron }; } }
  heavy(lane, s, lvl) { const T = this.g.city.town, wild = T.rocks ? .5 : 0, k = this.r.chance(wild) ? 'rock' : this.r.chance(.10 + lvl * .16) ? 'police' : this.r.chance(.5) ? 'barge' : 'taxi'; return this.put(k, lane, s + (k === 'police' ? 2 : k === 'rock' ? 2 : 0), { yaw: k === 'police' ? Math.PI / 2 * (this.r.chance(.5) ? 1 : -1) : k === 'taxi' && this.r.chance(.4) ? Math.PI : 0 }); }
  row() {
    const r = this.r, s = this.next, v = this.speed(s), lvl = clamp((s - 200) / 2600), z = this.zone(s - 2), room = z.a - s, L = [-1, 0, 1];
    if (room < 12) return this.bridge(z);
    if (this.want && this.lesson > 2 && room > 48) return this.scene(s, v, Math.min(room - 4, 125), lvl);
    const near = L.filter(l => Math.abs(l - this.lane) <= (lvl < .08 ? 1 : 2)), G1 = [], add = (at, lane, act, end = at) => G1.push({ s: at, lane, act, end }); let t = r.pick(near), len = 1, extra = 0;
    const soft = () => r.chance(.5) ? 'boom' : 'gate', act = k => k === 'gate' ? 'd' : 'u', bar = (k, lane, at) => this.put(k, lane, at);
    // the first run teaches one move at a time
    if (this.lesson < 3) { const k = this.lesson++; if (k === 0) { this.heavy(this.lane, s, 0); t = this.lane ? 0 : r.pick([-1, 1]); len = 9; add(s, t, null, s + 9); } else { const w = k === 1 ? 'boom' : 'gate'; for (const l of L) bar(w, l, s); add(s, t = this.lane, act(w)); } extra = 14; }
    else {
      const W = [['wall', 3, 10], ['bar', lvl > .03 ? 2.2 : .8, 3], ['hall', lvl > .04 ? 1.6 : .5, 30], ['roof', 1.9, 40], ['taxis', lvl > .06 ? 1.2 : 0, 12], ['mines', lvl > .1 ? .9 : 0, 26], ['block', lvl > .12 ? .8 : 0, 8], ['stairs', lvl > .2 ? 1 : 0, 34]].filter(w => w[2] < room && w[0] !== this.was); let x = r() * W.reduce((a, w) => a + w[1], 0), k = W.at(-1)[0]; for (const w of W) { if ((x -= w[1]) <= 0) { k = w[0]; break; } } this.was = k;
      if (k === 'wall') { const o = L.filter(l => l !== t); let n = 0; for (const l of o) if (r.chance(.5 + lvl * .4) || (l === o[1] && !n)) { this.heavy(l, s, lvl); n++; } let a = null; if (r.chance(.12 + lvl * .4)) { const w = soft(); bar(w, t, s + 3); a = act(w); } add(s + (a ? 3 : 0), t, a, s + 9); len = 9.5; }
      else if (k === 'bar') { const one = r.chance(.45) ? soft() : 0; let a; for (const l of L) { const w = one || soft(); bar(w, l, s); if (l === t) a = act(w); } add(s, t, a); }
      else if (k === 'hall') { const n = Math.min(3, 1 + r.int(0, Math.round(lvl * 2.4)), Math.floor(room / 25)), o = L.filter(l => l !== t); if (lvl < .12 && r.chance(.6)) o.splice(r.int(0, 1), 1); for (const l of o) for (let i = 0; i < n; i++) this.put('bus', l, s + i * 24.6); len = n * 24.6; add(s, t, null, s + 2); for (let q = s + v * .95; q < s + len - 3; q += v * 1.08) if (r.chance(.75)) { const w = r.chance(.3) ? 'row' : soft(); bar(w, t, q); add(q, t, act(w), q); } this.gold(s + 4, s + len - 2, t, t, G1, true); G1.at(-1).end = Math.max(G1.at(-1).end, s + len); }
      else if (k === 'roof') { const n = Math.min(3, 1 + r.int(0, 1 + Math.round(lvl)), Math.floor((room - 12) / 25)); this.put('slip', t, s); const s1 = s + 11; for (let i = 0; i < n; i++) this.put('bus', t, s1 + i * 24.6); len = 11 + n * 24.6; let last = t; add(s, t, null, s + 9);
        const o = L.filter(l => l !== t); if (n > 1 && lvl > .10 && r.chance(.45)) { const u = t === 0 ? r.pick([-1, 1]) : 0, m = Math.floor(n / 2) + 1; for (let i = m; i <= n; i++) if (s1 + (i + 1) * 24.6 < z.a) { this.put('bus', u, s1 + i * 24.6 - 12); len = Math.max(len, 11 + (i + 1) * 24.6 - 12); last = u; } if (last === u) { G1[0].end = s1 + (m - 1) * 24.6 + 13; add(s1 + (m - 1) * 24.6 + 16, u, null, s + len - 3); } }
        if (lvl > .16 && n > 1 && last === t && r.chance(.5)) { const q = s1 + 24.6 + r.range(2, 8); this.put('boom', t, q, { y: 3 }); add(q, t, 'u'); }
        for (const l of o) if (l !== last && r.chance(.35 + lvl * .4)) { this.heavy(l, s + r.range(4, 14), lvl); if (r.chance(lvl) && len > 54) this.heavy(l, s + r.range(34, len - 14), lvl); }
        for (let i = 0, c = s + 2; c < s + len - 3; c += 2.3, i++) { const g1 = G1.filter(q => q.s <= c + 6).at(-1) || G1[0], u = (c - s) / 11; if (i % 14 < 10) this.coins.add(c, g1.lane * LANE, u < 1 ? slope(3, u) + .95 : 3.95); } t = last; extra = v * .42; G1.at(-1).end = s + len + 2; }
      else if (k === 'taxis') { const o = L.filter(l => l !== t); if (r.chance(.5 - lvl * .3)) o.splice(r.int(0, 1), 1); for (const l of o) this.put('taxi', l, s, { yaw: Math.PI, come: .5 }); add(s, t, null, s + 9); len = 9; extra = 24; }
      else if (k === 'mines') { len = 26; for (const l of L) if (l !== t) { for (let q = s + r.range(0, 4); q < s + len; q += r.range(7, 12)) this.put('mine', l, q, { off: r.range(-1.1, 1.1) }); } add(s, t, null, s + len); }
      else if (k === 'block') { const w = soft(); for (const l of L) if (l !== t) this.put('police', l, s, { yaw: Math.PI / 2 * (l > t ? 1 : -1) }); bar(w, t, s + 1); add(s + 1, t, act(w), s + 3); len = 4; }
      else { let l = t; for (let i = 0, q = s; i < 3 && q < z.a - 10; i++, q += Math.max(15, v * .62)) { for (const x of L) if (x !== l && (x !== this.lane || i) && r.chance(.8)) this.put(this.boat(), x, q); add(q, l, null, q + 7); len = q - s + 8; t = l; l = l === 0 ? r.pick([-1, 1]) : 0; } }
    }
    this.gold(this.end + 3, s - 2, this.lane, G1[0].lane, G1); this.treat(this.end, s, G1[0].lane, v); this.guide.push(...G1); this.lane = t; this.end = s + len; this.next = s + len + v * lerp(1.28, .86, lvl) + extra;
  }
  // Set pieces: a stretch of nothing but gold, or things dropping out of the sky one lane at a time.
  scene(s, v, len, lvl) {
    const r = this.r, kind = this.want, T = this.g.city.town; this.want = null; const G1 = []; let l = this.lane;
    if (kind === 'gold') { this.notes.push([s - 45, 'Gold rush!', 'Take it all']); const L = r.pick([[0, 1, 0, -1], [0, -1, 0, 1], [1, 0, -1, 0]]); for (let i = 0; i * 2.3 < len; i++) { const x = i * 2.3, k = Math.floor(x / 26), u = smooth(17, 26, x % 26), d = lerp(L[k % 4], L[(k + 1) % 4], u); this.coins.add(s + x, d * LANE, .95); if (k % 2 && x % 26 < 17) this.coins.add(s + x, -d * LANE || (L[(k + 1) % 4] || 1) * -LANE, .95); } G1.push({ s, lane: L[0], act: null, end: s + 14 }); for (let k = 1; k * 26 < len; k++) G1.push({ s: s + k * 26 - 6, lane: L[k % 4], act: null, end: Math.min(s + len, s + k * 26 + 14) }); l = G1.at(-1).lane; }
    else { const rock = !!T.rocks; this.notes.push([s - 62, rock ? T.rocks === 'ice' ? 'Ice is breaking off!' : 'Falling rocks!' : 'Helicopter raid!', 'Watch the sky']); for (let q = s; q < s + len; q += Math.max(17, v * .68)) { const n = clamp(l + r.pick([-1, 0, 1]), -1, 1), o = [-1, 0, 1].filter(x => x !== n); if (!r.chance(.35 + lvl * .5)) o.splice(r.int(0, 1), 1); for (const x of o) this.put(rock ? 'rock' : 'mine', x, q, { sky: r.range(15, 22), yaw: r.range(0, 6) }); G1.push({ s: q, lane: n, act: null, end: q + (rock ? 3 : 1) }); l = n; } }
    this.guide.push(...G1); this.lane = l; this.end = s + len; this.next = s + len + v * lerp(1.1, .85, lvl);
  }
  boat() { const T = this.g.city.town; return T.sampans ? 'sampan' : this.r.chance(.5) ? 'gondola' : 'row'; }
  bridge(z) {
    const r = this.r, P = z.P, s0 = this.end, v = this.speed(z.a);
    if (z.iron && P.ramp) { const lane = Math.sign(P.ramp.d) || 1, q = this.put('leap', lane, P.ramp.s - 8.5); q.sb = P.sb; this.gold(s0 + 3, q.s - 11, this.lane, lane, []); for (let i = 0; i < 7; i++) { const u = i / 6; this.coins.add(q.s - 8.5 + 17 * u, lane * LANE, slope(3.1, u) + .95); } for (let i = 1; i < 15; i++) { const u = i / 15, x = P.sb - 24.5 + 55.5 * u; this.coins.add(x, lane * LANE, this.arc(x - (P.sb - 24.5)) + .95); } if (r.chance(.6)) this.treat(P.sb - 40, P.sb + 28, lane ? 0 : 1, v, true); this.guide.push({ s: q.s - 8, lane, act: null, end: P.sb + 32 }); this.lane = lane; }
    else { this.gold(s0 + 3, z.b - 4, this.lane, this.lane, []); if (r.chance(.25)) this.treat(z.a, z.b, this.lane, v, true); }
    this.end = z.b; this.next = Math.max(this.next, z.b + v * (z.iron && P.ramp ? .82 : .4));
  }
  // the flight over a green bridge is shaped by distance, so it always peaks above the deck and lands in clear water
  arc(x) { return x < 24.5 ? 2.9 + 4.7 * (1 - Math.pow(1 - x / 24.5, 2)) : Math.max(0, 7.6 - 7.6 * Math.pow((x - 24.5) / 31, 2)); }
  gold(a, b, la, lb, rows, sure) { // a line of coins that shows the way, sometimes
    const r = this.r; if (b - a < 10 || !sure && !r.chance(.8)) return; const n = Math.min(r.int(6, 12), Math.floor((b - a) / 2.3)), s0 = r.range(a, Math.max(a, b - n * 2.3)), m = (a + b) / 2;
    for (let i = 0; i < n; i++) { const s = s0 + i * 2.3, d = lerp(la, lb, la === lb ? 0 : smooth(m - 5, m + 5, s)) * LANE; let y = .95; for (const q of rows) if (q.act === 'u' && Math.abs(q.s - s) < 9 && q.lane === lb) y = .95 + 2.2 * (1 - Math.pow((s - q.s) / 9, 2)); if (rows.some(q => q.act === 'd' && Math.abs(q.s - s) < 2 && q.lane === lb)) y = .6; this.coins.add(s, d, y); }
    const hop = rows.find(q => q.act === 'u' && q.lane === lb && q.s > b - 4); if (hop) for (let i = -3; i <= 3; i++) this.coins.add(hop.s + .3 + i * 2.6, lb * LANE, .95 + 2.1 * (1 - i * i / 12));
  }
  treat(a, b, path, v, force) { // power-ups, one every few hundred metres, not always on the easy line
    this.sincePower += b - a; if (!force && this.sincePower < 120 || b - a < 18) return; if (!this.r.chance(force ? 1 : .6)) return; this.sincePower = 0; const m = (a + b) / 2, lane = this.r.chance(.72) ? path : this.r.pick([-1, 0, 1]); if (this.items.some(q => !q.gone && q.d === lane * LANE && Math.abs(q.s - m) < q.len / 2 + 5)) return; this.put(this.r.pick(['magnet', 'star', 'ring', 'jet', 'magnet']), lane, m);
  }
  fill() {
    const g = this.g, p = g.player; while (this.next < p.s + SEE) this.row();
    const T = g.city.town; for (; this.decor * CHUNK < p.s + SEE; this.decor++) { const r = this.r; for (let k = r.int(0, 2); k > 0; k--) { const s = this.decor * CHUNK + r.range(3, 58), side = r.chance(.5) ? 1 : -1, P = g.track.plan(this.decor); if (P.bridge && Math.abs(s - P.sb) < 9) continue; const kind = T.sampans && r.chance(.7) ? 'sampan' : 'row', q = this.put(kind, 0, s, { idle: true }); q.d = side * (g.track.half(q.s) - 1.0); } }
    let j = 0; for (const q of this.items) { if (!q.gone && q.s < p.s - 26) this.drop(q); if (!q.gone) this.items[j++] = q; } this.items.length = j; while (this.guide.length > 1 && this.guide[0].end < p.s - 4) this.guide.shift();
  }

  // ---------------------------------------------------------------- one step
  update(dt, input, real) {
    const g = this.g, p = g.player, acts = input.take ? input.take() : []; this.t += dt; this.fill();
    if (g.auto) this.bot(acts); if (!p.caught) for (const a of acts) this.act(a);
    this.drive(dt); this.police(dt); this.props(dt); if (!p.caught) this.gather(dt); else { this.coins.update(p, dt, null, () => false); this.over += real; if (this.over > 2.9 && g.mode === 'run') { this.cash(); g.mode = 'over'; g.hud.over(g); } }
  }
  act(a) {
    const p = this.g.player, g = this.g;
    if (a === 'l' || a === 'r') { const n = p.lane + (a === 'l' ? -1 : 1); if (Math.abs(n) > 1) { p.dv += (n < 0 ? -1 : 1) * 5; return; } p.from = p.lane; p.lane = n; p.movedAt = this.t; g.audio.swish(); }
    else if (a === 'u') { if (!p.air) this.hop(); else p.hopQ = .24; }
    else if (a === 'd') { if (p.air) { p.vy = Math.min(p.vy, -24); p.g = G; p.slam = true; } this.duck(); }
  }
  hop() { const g = this.g, p = g.player; p.air = true; p.airT = 0; p.leap = false; p.vy = HOP; p.g = G; p.duck = 0; p.on = null; p.ramp = null; p.hopQ = 0; g.audio.hop(); if (p.y < .5) g.fx.splash(p.x, p.z, .55, Math.sin(p.th) * p.v * .7, -Math.cos(p.th) * p.v * .7); }
  duck() { const g = this.g, p = g.player; p.duck = .82; if (!p.air && p.y < .5) { g.fx.splash(p.x + Math.sin(p.th) * 2.4, p.z - Math.cos(p.th) * 2.4, .9, Math.sin(p.th) * p.v * .9, -Math.cos(p.th) * p.v * .9); g.audio.splash(.28); } else g.audio.swish(); }
  // what is under the keel here: water, a ramp or a roof
  floor(s, d, y) {
    let h = 0, on = null; for (const q of this.items) { if (q.gone || q.fly || !(q.K.deck || q.K.ramp)) continue; const u = (s - (q.s - q.len / 2)) / q.len; if (u < -.03 || u > 1.04 || Math.abs(d - q.d) > q.K.hw + .6) continue; const t = q.K.deck || slope(q.K.h, clamp(u)); if (y > t - 1.05 && t > h) { h = t; on = q; } } return [h, on];
  }
  drive(dt) {
    const g = this.g, p = g.player, B0 = p.spec, jet = this.power.jet > 0; p.safe = Math.max(0, p.safe - dt); p.duck = Math.max(0, p.duck - dt); p.hopQ = Math.max(0, p.hopQ - dt);
    if (p.caught) { p.v = damp(p.v, 0, p.crash ? 3.4 : 1.5, dt); }
    else { let top = this.speed(p.s) + (jet ? 13 : 0) + g.track.curve(p.s) * 0; if (p.stag > 0) { p.stag -= dt; top *= .78; } p.v += clamp(top - p.v, -16 * dt, (jet ? 22 : 9) * dt); } p.boosting = jet;
    const ds = p.v * dt / Math.max(.4, 1 - g.track.curve(p.s) * p.d); p.s += ds; if (!p.caught && g.mode === 'run') { g.dist += ds; this.tally.dist = g.dist; this.tally.clean = Math.max(this.tally.clean, g.dist - this.cleanFrom); g.score += ds * this.mult * (this.power.star > 0 ? 2 : 1); }
    // across: a firm spring to the middle of the chosen lane
    const w = 10.4 * Math.pow(B0.turn, .4), want = p.caught ? p.d : p.lane * LANE; p.dv += ((want - p.d) * w * w - p.dv * w * 1.86) * dt; if (p.caught) p.dv = damp(p.dv, 0, 5, dt); p.d += p.dv * dt; p.vd = p.dv;
    // up and down
    const at = p.s + 1.2, [h, on] = this.floor(at, p.d, p.y);
    if (!p.air) {
      if (h > p.y - .55) { const up = h > p.y; p.y = up ? Math.min(h, damp(p.y, h, 26, dt) + (h - p.y) * .4) : h; if (on && on !== p.on && on.K.deck && !on.rode && !p.caught) { on.rode = true; this.tally.roofs++; } p.slope = on?.K.ramp ? on.K.h / on.K.len * (.55 + .9 * clamp((at - on.s + on.len / 2) / on.len)) : 0; p.on = on; p.ramp = on; }
      else { p.air = true; p.airT = 0; p.leap = false; p.g = G; p.vy = 0; if (p.on?.K.leap) { const T = 24.5 / Math.max(14, p.v); p.g = 2 * 4.7 / (T * T); p.vy = p.g * T; p.leap = true; g.audio.launch(); this.tally.leaps++; g.jumps++; } else if (p.on?.K.ramp) p.vy = 5; p.on = null; p.ramp = null; }
      if (p.on?.K.leap && at > p.on.s + p.on.len / 2 - .3) { const T = 24.5 / Math.max(14, p.v); p.air = true; p.airT = 0; p.g = 2 * 4.7 / (T * T); p.vy = p.g * T; p.y = Math.max(p.y, 2.9); p.leap = true; p.on = p.ramp = null; g.audio.launch(); this.tally.leaps++; g.jumps++; }
    } else {
      p.airT += dt; if (p.leap && p.vy < 0 && p.vyWas >= 0) p.g = 2 * 7.6 / Math.pow(31 / Math.max(14, p.v), 2); p.vyWas = p.vy; p.vy -= p.g * dt; p.y += p.vy * dt; if (p.vy < 0 && p.y <= h) { const v = -p.vy; p.y = h; p.vy = 0; p.air = false; p.on = on; p.ramp = on; this.touch(v, h, on); }
    }
    if (!p.air && p.hopQ > 0) this.hop();
    // how she sits: the same water, weight and spray as everywhere else, plus the dive
    const v0 = Math.atan2(p.dv, Math.max(14, p.v)); p.psi = p.caught ? damp(p.psi, p.crash ? p.spun : 0, 3, dt) : v0 * .95; p.steer = damp(p.steer, clamp(p.dv / 13, -1, 1), 14, dt); p.kick = 0; const deep = Math.max(.5, .62 + B0.high * 1.4); p.dip = damp(p.dip, p.duck > 0 && !p.air && p.y < .4 ? deep : 0, p.duck > 0 ? 15 : 9, dt); p.dry = !!p.on; g.pose(dt, p.boosting ? p.v + 4 : p.v, 1); p.obj.position.y -= p.dip; p.obj.rotation.x -= (p.duck > 0 ? .10 : 0) * clamp(p.dip * 2) + 0; if (p.dip > .2 && R() < dt * 26) g.fx.splash(p.x + Math.sin(p.th) * 2, p.z - Math.cos(p.th) * 2, .34, Math.sin(p.th) * p.v * .8, -Math.cos(p.th) * p.v * .8);
    if (p.on && !p.on.K.ramp && R() < dt * 34) g.fx.scrape(p.x - Math.sin(p.th) * 2.6 + rnd(-.7, .7), p.y + .05, p.z + Math.cos(p.th) * 2.6, Math.sin(p.th) * p.v * .7, -Math.cos(p.th) * p.v * .7, .5);
    const q = this.trail[((Math.floor(p.s) % 64) + 64) % 64]; q[0] = p.d; q[1] = p.air && p.leap ? Math.min(p.y, 1) : p.y;
  }
  touch(v, h, on) {
    const g = this.g, p = g.player, k = clamp(v / 15, .25, 1.2); g.shake = Math.max(g.shake, .42 * k);
    if (on) { g.audio.crash(.25 * k); g.fx.scrape(p.x, p.y + .1, p.z, Math.sin(p.th) * p.v, -Math.cos(p.th) * p.v, 2); }
    else { g.audio.splash(.6 * k); g.fx.splash(p.x, p.z, 1.15 * k, Math.sin(p.th) * p.v * .8, -Math.cos(p.th) * p.v * .8); g.water.addSplash(p.x, p.z, 2.6, .7 * k); }
    if (p.leap) { p.leap = false; this.say('Over the bridge!', 100, true); } p.slam = false;
  }
  say(text, pts = 0, big = false) { const g = this.g; if (g.mode !== 'run') return; pts *= this.mult * (this.power.star > 0 ? 2 : 1); g.score += pts; g.hud.callout(text, pts ? '+' + pts.toLocaleString('en-US') : '', big); }

  // ---------------------------------------------------------------- the things in the way
  props(dt) {
    const g = this.g, p = g.player, t = U.uTime.value, half = p.spec.len * .38, pw = Math.min(1.0, p.spec.wid * .36), top = p.y + (p.duck > 0 || p.dip > .3 ? 1.1 : 1.95), jet = this.power.jet > 0;
    for (const q of this.items) {
      if (q.gone) continue; const K = q.K; if (q.come) q.s = q.s0 + q.come * clamp(q.s0 - p.s - 2, -30, 62); const rel = q.s - p.s;
      if (q.fly) { const f = q.fly; f.t += dt; q.s += f.vs * dt; q.d += f.vd * dt; f.vy -= 13 * dt; q.y += f.vy * dt; if (q.y < 0 && f.vy < 0 && !f.wet) { f.wet = true; g.place(q); g.fx.splash(q.x, q.z, 1.2); g.water.addSplash(q.x, q.z, 2.6, .8); f.vs *= .3; f.vd *= .2; f.vy = -1.2; f.r *= .2; f.w *= .3; } const lim = g.track.half(q.s) - .8; if (Math.abs(q.d) > lim) { q.d = Math.sign(q.d) * lim; f.vd *= -.3; } q.roll = (q.roll || 0) + f.r * dt; q.yaw += f.w * dt; g.place(q); q.obj.rotation.set(q.roll * .6, -(q.th + q.yaw), q.roll); if (f.t > 3.2) this.drop(q); continue; }
      if (K.pick) { g.place(q); const s = 1.2 + Math.sin(t * 5) * .04; q.obj.position.y += .15 + Math.sin(t * 2.4 + q.ph) * .10; q.obj.rotation.set(0, t * 2 + q.ph, 0); q.obj.scale.setScalar(s); if (!p.caught && Math.abs(rel) < half + 1 && Math.abs(q.d - p.d) < 2 && p.y < 2.6) { this.grab(q.kind); this.burst(q, 1.4); this.drop(q); } continue; }
      if (q.sky !== undefined) { const h = clamp((rel - 24) / 46) * q.sky; if (q.y > .05 && h <= .05) { g.place(q); g.fx.splash(q.x, q.z, K.still ? 1.7 : .9); g.water.addSplash(q.x, q.z, K.still ? 3 : 1.8, .8); g.audio.splash(K.still ? .5 : .2); if (K.still) g.shake = Math.max(g.shake, .28); } q.y = h; }
      if (!q.set || !K.still || rel < 60) { g.place(q); if (K.still) q.obj.position.y = K.still === 1 ? (q.sky !== undefined ? q.y : 0) : q.y + (q.obj.position.y - q.y) * K.still; const b = K.still ? 0 : Math.sin(t * 1.6 + q.ph) * .03; q.obj.rotation.set(b, -(q.th + q.yaw), b * 1.4); q.set = true; }
      if (q.come && Math.abs(rel) < 110) g.fx.wake(q.x, 0, q.z, -Math.sin(q.th), Math.cos(q.th), 16, 0, dt, .25); if (q.idle || p.caught) continue;
      const over = rel < q.len / 2 + half && rel > -q.len / 2 - (K.len > 4 ? .8 : 0), dd = p.d - q.d, wide = K.hw + pw;
      if (!over) { if (q.inn && !q.hit && rel < 0) this.passed(q, Math.abs(dd) - wide); q.inn = false; continue; }
      if (!q.inn && q.lane === p.from && p.lane !== q.lane && this.t - (p.movedAt ?? -9) < .62) q.tight = true; // swerved with nothing to spare
      if (K.ramp) { const u = clamp((p.s + 1.2 - (q.s - q.len / 2)) / q.len), hh = slope(K.h, u); if (Math.abs(dd) < wide && Math.abs(dd) > .6 && p.y < hh - 1.1 && q.inn) this.bounce(q, dd); q.inn = true; continue; }
      const inD = Math.abs(dd) < wide, by = K.still || q.fly ? 0 : q.y, inY = (K.deck ? p.y < K.hi - .75 : p.y < by + K.hi - .12) && top > by + K.lo && !(K.deck && p.on?.K.ramp && p.on.lane === q.lane);
      if (inD && inY && !q.hit) {
        if (jet) { this.fling(q, dd, 1.6); this.smash(q); }
        else if (p.safe > 0) { if (K.soft) this.fling(q, dd); }
        else if (q.inn && !q.lined) this.bounce(q, dd); // turned into its side
        else if (K.soft) { if (this.shield) { this.fling(q, dd); this.spare(false); } else { this.fling(q, dd); if (q.kind === 'mine') g.boom(q.x, .8, q.z, .7); this.stumble(q); } }
        else if (Math.abs(dd) > wide - .55 && Math.abs(p.dv) > 3 && dd * p.dv > 0) { this.stumble(q); q.hit = true; } // clipped the corner on the way out
        else if (this.shield) { q.hit = true; this.spare(true); } else { this.crash(q); }
      }
      q.lined = inD; q.inn = true;
    }
  }
  passed(q, gap) { const g = this.g, p = g.player, k = q.kind; if (p.caught || q.idle) return; if (gap < 0) { if (k === 'boom' || k === 'row' || k === 'mine') this.tally.hops++; else if (k === 'gate') this.tally.ducks++; } else if (q.tight && !q.K.ramp) { this.tally.near++; g.near++; g.audio.whoosh(); this.say('Close one!', 20); } }
  fling(q, dd, k = 1) { const p = this.g.player, n = -Math.sign(dd) || (R() < .5 ? 1 : -1), big = q.K.soft ? 1 : .8; q.hit = true; q.fly = { t: 0, vs: p.v * (q.K.soft ? .75 : .9), vd: n * rnd(4, 8) * k * big, vy: rnd(5, 8) * Math.sqrt(k) * big, r: n * rnd(1.5, 3.5) * big, w: rnd(-3, 3) * big }; }
  smash(q) { const g = this.g, p = g.player; g.audio.crash(.7); g.shake = Math.max(g.shake, .5); g.fx.splash(q.x, q.z, 1.2, Math.sin(p.th) * p.v * .6, -Math.cos(p.th) * p.v * .6); g.fx.scrape(q.x, 1, q.z, Math.sin(p.th) * p.v, -Math.cos(p.th) * p.v, 3); if (q.kind === 'police') g.boom(q.x, 1, q.z, .9, Math.sin(p.th) * p.v * .4, -Math.cos(p.th) * p.v * .4); this.say('Smash!', 25); }
  burst(q, y) { const g = this.g, p = g.player; for (let k = 0; k < 20; k++) g.fx.add(q.x, y, q.z, Math.sin(p.th) * p.v * .8 + rnd(-3, 3), rnd(1, 7), -Math.cos(p.th) * p.v * .8 + rnd(-3, 3), rnd(.4, .9), .09, .32, 1, .86, .45, .9, { frame: 4, grav: 8, stretch: .03 }); }
  bounce(q, dd) { const p = this.g.player, n = Math.sign(dd) || 1; if (p.safe > 0) { p.d = q.d + n * (q.K.hw + Math.min(1.0, p.spec.wid * .36) + .02); if (p.dv * n < 0) p.dv = 0; return; } p.lane = clamp(p.lane === q.lane ? p.from : p.lane, -1, 1); if (p.lane === q.lane) p.lane = clamp(q.lane + n, -1, 1); p.from = p.lane; p.dv = n * 9; this.stumble(q, true); }
  stumble(q, side) {
    const g = this.g, p = g.player; if (p.safe > 0) return; const k = side ? .6 : .85; g.audio.crash(k); g.shake = Math.max(g.shake, .8 * k); g.hurt = .55; p.safe = 1.0; p.stag = .9; p.v *= side ? .9 : .78; g.dent(p.obj, (Math.sign(q.d - p.d) || 1) * p.spec.wid * .45, side ? 0 : -p.spec.len * .4, .3); g.fx.splash(p.x, p.z, .9, Math.sin(p.th) * p.v * .6, -Math.cos(p.th) * p.v * .6); g.fx.scrape(p.x, .8, p.z, Math.sin(p.th) * p.v, -Math.cos(p.th) * p.v, 2); this.cleanFrom = g.dist; this.streak = 0;
    if (this.strike > 0 && !this.learning) return this.caught(false); this.strike = this.strikeMax = 9.4 - p.spec.tough * .7; this.near = this.strike; g.hud.callout('The police are right behind you!', '', false); g.audio.alarm();
  }
  get learning() { return this.lesson < 9 && this.g.player.s < 340; } // the first stretch of the very first run forgives
  spare(hop, text = 'The life ring saved you!') { const g = this.g, p = g.player; if (!this.learning) this.shield = false; p.safe = 1.7; g.audio.crash(.8); g.shake = .8; g.hurt = .4; g.hud.callout(text, '', false); if (hop) { p.air = true; p.airT = 0; p.vy = 13.5; p.g = G; p.leap = false; p.on = p.ramp = null; g.fx.splash(p.x, p.z, 1.6, Math.sin(p.th) * p.v * .5, -Math.cos(p.th) * p.v * .5); } }
  crash(q) { if (this.learning) { q.hit = true; return this.spare(false, 'Careful! Steer around that'); } const g = this.g, p = g.player; q.hit = true; p.crash = true; p.spun = (Math.sign(p.d - q.d) || 1) * rnd(.7, 1.1); p.v = 5; p.s = Math.min(p.s, q.s - q.len / 2 - p.spec.len * .42); g.audio.crash(1); g.shake = 1.15; g.hurt = .9; g.dent(p.obj, 0, -p.spec.len * .45, .95); g.fx.splash(p.x + Math.sin(p.th) * 3, p.z - Math.cos(p.th) * 3, 2.0); g.fx.scrape(p.x + Math.sin(p.th) * 3, 1, p.z - Math.cos(p.th) * 3, 0, 0, 6); g.water.addSplash(p.x, p.z, 4, 1); this.caught(true); }
  caught(hard) { const g = this.g, p = g.player; if (p.caught) return; this.check(); p.caught = true; p.crash = hard; if (!hard) p.spun = 0; this.over = 0; p.air = p.air && p.y > .1; p.leap = false; p.duck = 0; g.setSlow(.42, .8); this.coins.list = this.coins.list.filter(c => c.s > p.s + 16); g.audio.caught(); g.hud.callout(hard ? 'Crash!' : 'Caught!', '', true); this.power = {}; }

  // ---------------------------------------------------------------- the police
  police(dt) {
    const g = this.g, p = g.player, held = p.caught; this.strike = Math.max(0, this.strike - dt); this.near = Math.max(0, this.near - dt); const close = held || this.near > 0; this.view = damp(this.view, close && !held ? 1 : 0, close ? 3.2 : 1.1, dt);
    this.gap = damp(this.gap, close ? -8.4 : -19 - (this.power.jet > 0 ? 8 : 0), close ? 2.6 : .55, dt);
    g.cops.forEach((c, i) => {
      const slim = g.narrow && !held, rel = held ? (i ? -4.6 : -1.2) : this.gap - (slim ? 1 : 0) - i * (close ? slim ? 3 : 1.6 : 5), beam = held ? 3.7 : slim ? 1.75 : 3.4, was = c.d; c.s = damp(c.s, p.s + rel, held ? 1.5 : 60, dt); const tr = this.trail[((Math.floor(c.s) % 64) + 64) % 64], free = d => !this.items.some(q => !q.gone && !q.fly && !q.K.pick && Math.abs(q.s - c.s - 3) < q.len / 2 + 8 && Math.abs(q.d - d) < q.K.hw + 1.45);
      let d = (held ? p.d : tr[0]) + c.side * beam, y = 0; const lim = g.track.half(c.s) - 1.5; if (Math.abs(d) > lim || !free(d)) { d = (held ? p.d : tr[0]) - c.side * 3.4; if (i === 0 && !held && free(d) && Math.abs(d) < lim) { } else { d = tr[0]; y = tr[1]; if (held) { c.s = Math.min(c.s, p.s - 8 - i * 7); d = p.d + c.side * .8; } } }
      c.d = damp(c.d, clamp(d, -lim, lim), held ? 2.4 : 5, dt); c.y = damp(c.y, y, 9, dt); c.vd = (c.d - was) / Math.max(dt, 1e-3); c.vs = held ? damp(c.vs, 2, 1.4, dt) : p.v; c.ramp = c.y > .4 ? c : null; c.yaw = damp(c.yaw, clamp(Math.atan2(c.vd, Math.max(12, c.vs)), -.5, .5) + (held ? -c.side * .35 : 0), 8, dt); c.roll = damp(c.roll, -c.vd * .02, 6, dt); c.pitch = damp(c.pitch, .06, 6, dt);
      const fl = g.float(c, 7.8, 2.4, 1.1, c.vs, dt); g.place(c, .02); c.obj.rotation.set(c.pitch + fl.p, -(c.th + c.yaw), c.roll + fl.r); const gear = c.obj.userData.body.userData.mats.u.uGear.value; gear.x = (gear.x + dt * (24 + c.vs * 2.2)) % 6.28318; if (c.y < .4) { const h = c.th + c.yaw; g.fx.wake(c.x, 0, c.z, Math.sin(h), -Math.cos(h), c.vs, c.vd * .05, dt, close ? .7 : .35); }
    });
    const c = g.cops[0], on = (Math.sin(U.uTime.value * 26) > 0 ? 1 : .15) * (Math.floor(U.uTime.value * 4.6) % 2 ? 1 : .55) * (close ? 1 : .6); if (c) { U.uBlueP.value.set(c.x, c.y + 3, c.z, .045); U.uBlueC.value.set(.4 * on, .9 * on, 4.2 * on); }
  }

  // ---------------------------------------------------------------- coins and power-ups
  gather(dt) {
    const g = this.g, p = g.player, mag = this.power.magnet > 0; for (const k in this.power) if (this.power[k] > 0) { this.power[k] -= dt; if (this.power[k] <= 0) { delete this.power[k]; if (k === 'jet') p.safe = Math.max(p.safe, 1.1); g.audio.fade(); } }
    this.streakT -= dt; if (this.streakT < 0) this.streak = 0; let n = 0;
    this.coins.update(p, dt, mag ? (c, rel) => { if (rel < 20 && rel > -4) { c.k = Math.min(1, c.k + dt * 2.6); const q = 1 - Math.exp(-(6 + 16 * c.k) * dt); c.d += (p.d - c.d) * q; c.y += (p.y + 1 - c.y) * q; c.s += (p.s + 1 - c.s) * q * (rel < 0 ? 1 : .55); } } : null, (c, rel) => { if (Math.abs(rel - .5) > 2.4 + p.v * dt * .5 || Math.abs(c.d - p.d) > 1.75 || Math.abs(c.y - p.y - .9) > 1.75) return false; n++; return true; });
    if (n) { this.tally.coins += n; this.streak += n; this.streakT = .9; g.score += n * 5 * this.mult * (this.power.star > 0 ? 2 : 1); g.audio.coin(this.streak); for (let i = 0; i < 4; i++) g.fx.add(p.x + rnd(-.8, .8), p.y + rnd(.7, 1.5), p.z, Math.sin(p.th) * p.v * .9 + rnd(-2, 2), rnd(1, 4), -Math.cos(p.th) * p.v * .9 + rnd(-2, 2), rnd(.2, .45), .06, .03, 1.6, 1.1, .3, 1, { fire: true, frame: 6, grav: 6, stretch: .02 }); }
    if (this.jobT === undefined || (this.jobT -= dt) < 0) { this.jobT = .3; this.check(); }
    while (this.notes.length && this.notes[0][0] < p.s) { const [, a, b] = this.notes.shift(); g.hud.callout(a, b, false, 1900); g.audio.alarm(); }
    // what the evening brings: a set piece on the water, or a change in the weather
    if (this.mood) { if (!this.mood.step(dt)) { this.mood.end(); this.mood = null; } }
    if ((this.moodT -= dt) < 0) { this.moodT = rnd(19, 30); const L = ['gold', 'raid', 'storm', 'gold', 'raid']; if (g.map.light.night) L.push('show', 'show'); const k = L.filter(x => x !== this.last)[Math.floor(R() * (L.length - L.filter(x => x === this.last).length))]; this.last = k; if (k === 'gold' || k === 'raid') this.want = k; else if (!this.mood) { this.mood = k === 'storm' ? new Storm(g, 24) : new Fireworks(g, 15); g.hud.callout(k === 'storm' ? 'A storm is coming' : 'Fireworks!', '', false, 1900); } }
    if (this.lesson < 9 && this.told < 3) { const i = this.told + 1, q = this.guide.find(q => q.i === undefined && q.s - p.s > 8); if (q && i < 3 && q.s - p.s < 62) { q.i = i; this.told = i; const tap = document.body.classList.contains('touch'); g.hud.callout([tap ? 'Swipe left or right to change lane' : 'Press ← or → to change lane', tap ? 'Swipe up to hop over' : 'Press ↑ to hop over', tap ? 'Swipe down to duck under' : 'Press ↓ to duck under'][i], '', false, 2600); if (i === 2) keep.set('taught', '1'); } }
  }
  grab(k) { const g = this.g; this.tally.powers++; if (k === 'ring') this.shield = true; else this.power[k] = POWER[k].t; if (k === 'jet') { g.audio.pop(); this.near = Math.min(this.near, .1); this.strike = 0; } g.audio.power(); g.hud.callout(POWER[k].name, POWER[k].say, false); }
  check() { const J = this.jobs(); J.forEach((j, i) => { if (!j.done && this.tally[j.key] >= j.want) { this.done[i] = 1; this.g.hud.callout('Job done!', j.text, false, 1900); this.g.audio.chime(); } }); if (this.done.every(Boolean)) { this.level++; this.done = [0, 0, 0]; this.jobsWon++; this.g.hud.callout(`Score ×${this.mult}`, 'All three jobs done. Every metre is worth more now', true); } keep.set('jobs', this.level); keep.set('jobsdone', this.done.join('')); }
  cash() { const n = this.tally.coins - (this.banked || 0) * (this.fines ? 1 : 0); this.bank += Math.max(0, n); this.banked = this.tally.coins; keep.set('coins', this.bank); }
  earn(n) { this.bank += n; keep.set('coins', this.bank); }
  get fine() { return 100 * Math.pow(2, this.fines); }
  // pay up and carry on from the same spot, with a clear stretch ahead
  pay() {
    const g = this.g, p = g.player; if (!p.caught || this.bank < this.fine) return false; this.bank -= this.fine; this.fines++; keep.set('coins', this.bank); for (const q of this.items) if (!q.idle && q.s - q.len / 2 < p.s + 75) this.drop(q); this.guide = this.guide.filter(q => q.s > p.s + 70);
    const [h] = this.floor(p.s, p.d, 9); Object.assign(p, { caught: false, crash: false, safe: 3, stag: 0, v: 20, lane: Math.round(clamp(p.d / LANE, -1, 1)), air: false, vy: 0, y: h, duck: 0, psi: 0, spun: 0, dv: 0 }); p.from = p.lane; this.strike = 0; this.near = 1.6; this.gap = -9; g.mend(p.obj); g.mode = 'run'; g.setSlow(1, 0); g.slow = 1; g.cut = true; return true;
  }

  // ---------------------------------------------------------------- a helmsman for testing the layouts
  bot(out) {
    const p = this.g.player; if (p.caught) return; const q = this.guide.find(q => q.end + 1.2 > p.s); if (!q) return; const rel = q.s - p.s;
    if (p.lane !== q.lane && Math.abs(p.d - p.lane * LANE) < 1.2) out.push(q.lane < p.lane ? 'l' : 'r');
    if (q.act && !q.used && rel < p.v * (q.act === 'u' ? .40 : .34)) { q.used = true; out.push(q.act); }
  }
}
