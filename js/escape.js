// The escape: open water, one boat, the water police right behind it. It ends when they have you.
// She steers as freely as everywhere else, so what is in the way lies anywhere from quay to quay. One winding line
// through it, the guide, is always kept clear and within reach. Everything lives in canal space.
import { U, rng, clamp, lerp, damp, smooth } from './core.js';
import { CHUNK } from './track.js';
import * as B from './boats.js';
import { solidMesh } from './city.js';
import { Coins } from './coins.js';
import { keep } from './save.js';
import { Storm, Fireworks } from './events.js';

const tap = () => document.body.classList.contains('touch');
const G = 24, HOP = 10.6, R = Math.random, rnd = (a, b) => a + (b - a) * R(), SEE = 235;
const slope = (h, u) => h * (.55 * u + .45 * u * u), BUS = B.BUS.hw;
// half of what something takes up along and across the canal once it is turned
const size = (len, hw, yaw = 0) => { const c = Math.abs(Math.cos(yaw)), n = Math.abs(Math.sin(yaw)); return [len / 2 * c + hw * n, len / 2 * n + hw * c]; };
// lo..hi is the height it fills; soft things break and cost a stumble, the rest stop a boat dead; barriers come by the unit
const KIND = {
  boom: { geo: B.boomGeo, unit: 4.1, len: .7, lo: -1, hi: .82, soft: 1 },
  gate: { geo: v => B.gateGeo(v * 2), unit: 2, len: .4, lo: 1.35, hi: 4, soft: 1, still: 1 },
  row: { geo: B.rowGeo, n: 4, hw: .8, len: 4.5, lo: -1, hi: .8, soft: 1, wob: .1 },
  mine: { geo: B.mineGeo, hw: .55, len: 1.0, lo: -1, hi: .85, soft: 1 },
  gondola: { geo: B.gondolaGeo, n: 2, hw: .75, len: 9.4, lo: -1, hi: 2.4, soft: 1, wob: .08 },
  sampan: { geo: B.sampanGeo, n: 4, hw: .8, len: 6, lo: -1, hi: 2.2, soft: 1, wob: .1 },
  barge: { geo: B.bargeGeo, n: 3, hw: 1.35, len: 9.0, lo: -1, hi: 1.7, wob: .05 },
  taxi: { geo: B.taxiGeo, hw: 1.15, len: 8.2, lo: -1, hi: 1.9, wob: .04 },
  rock: { geo: B.boulderGeo, n: 2, hw: 1.7, len: 3.4, lo: -1, hi: 2, scale: 1.75, still: 1 },
  bus: { geo: B.busGeo, n: 3, hw: B.BUS.hw, len: B.BUS.len, lo: -1, hi: B.BUS.h, deck: B.BUS.h, still: .35 },
  slip: { geo: () => B.rampGeo(11, 2.3, 3.0), hw: 2.3, len: 11, h: 3.0, ramp: 1, still: 1 },
  leap: { geo: () => B.rampGeo(17, 2.7, 3.1), hw: 2.7, len: 17, h: 3.1, ramp: 1, leap: 1, still: 1 },
  police: { make: () => B.policeBoat(), hw: 1.15, len: 7.4, lo: -1, hi: 2.4, wob: 0 },
  magnet: { geo: B.magnetGeo, pick: 1 }, star: { geo: B.starGeo, pick: 1 }, ring: { geo: B.lifeGeo, pick: 1 }, jet: { geo: B.bottleGeo, pick: 1 },
};
export const POWER = { magnet: { name: 'Magnet', t: 11, say: 'Coins fly to you' }, star: { name: 'Double score', t: 13, say: 'Everything counts twice' }, ring: { name: 'Life ring', t: 0, say: 'Saves you from one crash' }, jet: { name: 'Prosecco power', t: 5.5, say: 'Smash through everything' } };
// three small jobs at a time; finish them and every metre is worth more from then on
const JOBS = [['coins', n => `Collect ${n} coins`, [40, 90, 160, 260, 400]], ['hops', n => `Hop over ${n} barriers`, [5, 10, 18, 28, 40]], ['dist', n => `Get ${n} metres away`, [600, 1200, 2000, 3000, 4500]], ['ducks', n => `Duck under ${n} beams`, [4, 9, 15, 24, 35]], ['roofs', n => `Drive over ${n} water buses`, [2, 5, 9, 14, 22]], ['powers', n => `Grab ${n} power-ups`, [2, 4, 7, 10, 14]], ['leaps', n => n > 1 ? `Jump over ${n} bridges` : 'Jump over a bridge', [1, 2, 3, 5, 7]], ['clean', n => `Go ${n} metres without a hit`, [400, 800, 1300, 2000, 3000]], ['near', n => `Slip past ${n} boats at the last moment`, [3, 6, 10, 16, 24]]];

// one of everything, so nothing has to be built while the police are watching
export const wares = () => Object.entries(KIND).filter(e => !e[1].make).flatMap(([kind, K]) => Array.from({ length: K.unit ? Math.ceil(27 / K.unit) : K.n || 1 }, (_, i) => { const v = K.unit ? i + 1 : i; return [kind + v, () => solidMesh(K.geo(v))]; }));

export class Escape {
  constructor(g) { this.g = g; this.items = []; this.pool = {}; this.coins = new Coins(g.scene, g.track); this.bank = keep.num('coins'); this.level = keep.num('jobs'); this.done = keep.get('jobsdone', '000').split('').map(Number); this.trail = Array.from({ length: 64 }, () => [0, 0]); }
  get mult() { return Math.min(20, 1 + this.level); }
  jobs() { return [0, 1, 2].map(i => { const n = this.level * 3 + i, [key, say, tiers] = JOBS[n % JOBS.length], want = tiers[Math.min(tiers.length - 1, Math.floor(n / JOBS.length))]; return { key, want, text: say(want.toLocaleString('en-US')), done: !!this.done[i], have: Math.min(want, Math.floor(this.tally?.[key] || 0)) }; }); }
  speed(s) { const b = this.g.player.spec; return (24.5 + 19.5 * (1 - Math.exp(-Math.max(0, s - 60) / 2600))) * Math.pow(b.cruise / 30, .6); }

  clear() { this.mood?.end(); this.mood = null; for (const q of this.items) this.drop(q); this.items.length = 0; this.coins.clear(); }
  begin() {
    const g = this.g, p = g.player; this.clear(); this.r = rng(g.track.seed * 13 + 77); this.next = 112; this.end = 40; this.way = 0; this.guide = [{ s: 0, d: 0, act: null, end: 40 }]; this.decor = 1; this.sincePower = 0; this.t = 0; this.fines = 0;
    this.tally = { coins: 0, hops: 0, ducks: 0, roofs: 0, powers: 0, leaps: 0, dist: 0, clean: 0, near: 0 }; this.cleanFrom = 0; this.power = {}; this.shield = false; this.strike = 0; this.near = 3.4; this.gap = -8.6; this.view = 1; this.streak = 0; this.streakT = 0; this.jobsWon = 0; this.banked = 0; this.notes = []; this.moodT = rnd(17, 24); this.want = null; this.last = null;
    Object.assign(p, { s: 24, d: 0, off: null, offT: 0, v: 20, y: 0, vy: 0, g: G, duck: 0, dip: 0, hopQ: 0, caught: false, on: null, side: 0, safe: 0, boosting: false, spun: 0 }); this.over = 0; for (const t of this.trail) t[0] = t[1] = 0; this.lesson = +keep.get('taught', '0') ? 9 : 0; this.told = -1;
    for (let i = 0; i < 2; i++) { const c = { obj: g.take('cop', B.policeBoat), s: p.s - 8 - i * 4, d: i ? 3.3 : -3.3, vs: 20, vd: 0, y: 0, air: false, ramp: null, yaw: 0, roll: 0, pitch: 0, side: i ? 1 : -1, stun: 0, cool: 0 }; c.obj.userData.body.userData.mats.u.uChar.value = 0; g.cops.push(c); }
  }

  // ---------------------------------------------------------------- laying out the canal
  // s is the near end, except for pick-ups; yaw turns a thing across the canal, and ex, ed say how much of it that takes up
  put(kind, d, s, o = {}) {
    const K = KIND[kind], T = this.g.city.town, v = o.v ?? (kind === 'rock' ? +(T.rocks === 'ice') : this.r.int(0, 11) % (K.n || 1)), key = K.make ? kind : kind + v, obj = this.pool[key]?.pop() || (K.make ? K.make() : solidMesh(K.geo(v)));
    obj.rotation.order = 'YXZ'; obj.visible = true; obj.rotation.set(0, 0, 0); obj.scale.setScalar(K.scale || 1); obj.scale.x *= o.sx || 1; this.g.scene.add(obj); const q = { kind, K, key, obj, len: K.len || 1.6, hw: K.hw || .8, d, y: 0, yaw: 0, ph: R() * 6, run: 0, ...o }; [q.ex, q.ed] = size(q.len, q.hw, q.yaw); q.s = q.s0 = s + (K.pick ? 0 : q.ex); this.items.push(q); return q;
  }
  // a barrier from one place across the canal to another, made to measure
  bar(kind, a, b, s, o) { const K = KIND[kind], v = Math.max(1, Math.round((b - a) / K.unit)); return this.put(kind, (a + b) / 2, s, { v, hw: (b - a) / 2, sx: (b - a) / (v * K.unit), ...o }); }
  drop(q) { this.g.scene.remove(q.obj); (this.pool[q.key] ||= []).push(q.obj); q.gone = true; }
  half(s) { return this.g.track.half(s); }
  free(s, d, ex, ed) { return !this.items.some(q => !q.gone && !q.K.pick && Math.abs(q.s - s) < q.ex + ex && Math.abs(q.d - d) < q.ed + ed); }
  // clear water is kept round every bridge; the green ones get a take-off ramp instead
  zone(s) { for (let i = Math.max(0, Math.floor((s - 60) / CHUNK)); ; i++) { const P = this.g.track.plan(i); if (!P.bridge) { if (P.s0 > s + 260) return { a: 1e9, b: 1e9 }; continue; } const iron = P.bridge === 'iron', a = P.sb - (iron ? 43 + this.speed(P.sb) * .85 : 11), b = P.sb + (iron ? 36 : 8); if (b > s) return { a, b, P, iron }; } }

  // The line: a list of { s, d, act, end }, "be at d from s to end, and do this". Between two of them it swings across.
  go(s, d, act = null, end = s) { const q = { s, d, act, end }; this.guide.push(q); this.way = d; this.end = end; return q; }
  line(s) { const G = this.guide; let i = 0; while (i < G.length - 1 && G[i].end < s) i++; const q = G[i], b = G[i - 1]; return !b || s >= q.s ? q.d : lerp(b.d, q.d, smooth(b.end, Math.max(b.end + .1, q.s), s)); }
  // how far across a calm hand gets by s, and somewhere new within that reach and clear of the boats moored along the quays
  reach(s) { return Math.max(.6, 6 * ((s - this.end) / this.speed(s) - .35)); }
  edge(s) { return Math.min(this.half(s), this.half(s + 10)) - 3.4; }
  aim(s, lvl, k = 1) { const lim = this.edge(s), c = this.reach(s) * lerp(.62, 1, lvl) * k; let d = 0; for (let i = 0; i < 5; i++) { d = clamp(this.way + this.r.range(-c, c), -lim, lim); if (Math.abs(d - this.way) > Math.min(3.4, c * .5)) break; } return d; }
  wind(s, len, lvl) { const v = this.speed(s); for (let q = s; ; q += v * lerp(1.35, 1.1, lvl) + 4) { const last = q + v * 1.1 + 4 > s + len; this.go(q, this.aim(q, lvl), null, last ? s + len : q + 4); if (last) return; } }

  boat() { const T = this.g.city.town; return T.sampans ? 'sampan' : this.r.chance(.5) ? 'gondola' : 'row'; }
  heavy(lvl) { const r = this.r, y = () => r.range(-.16, .16); return r.chance(this.g.city.town.rocks ? .5 : 0) ? ['rock', { yaw: r.range(0, 6) }] : r.chance(.10 + lvl * .16) ? ['police', { yaw: Math.PI / 2 * (r.chance(.5) ? 1 : -1) + y() }] : r.chance(.5) ? ['barge', { yaw: y() }] : ['taxi', { yaw: (r.chance(.4) ? Math.PI : 0) + y() }]; }
  traffic(lvl) { const r = this.r; if (r.chance(.52 - lvl * .2)) return [this.boat(), { yaw: r.range(-.6, .6) + (r.chance(.4) ? Math.PI : 0) }]; const [k, o] = this.heavy(lvl); if (k !== 'rock') o.yaw += r.range(-.22, .22); return [k, o]; }
  // side by side from a to b; tight, 0 to 1, says how little water is left between them
  spread(s, a, b, make, tight, jig = 4) {
    const r = this.r; let x = a + r.range(0, lerp(2.5, .3, tight)), far = s;
    for (let n = 0; n < 8; n++) { let [kind, o] = make(), K = KIND[kind], [ex, ed] = size(K.len, K.hw, o.yaw); if (x + ed * 2 > b) { kind = 'row'; o = {}; K = KIND.row; [ex, ed] = size(K.len, K.hw, 0); if (x + ed * 2 > b) break; } const at = s + r.range(0, jig); this.put(kind, x + ed, at, o); far = Math.max(far, at + ex * 2); x += ed * 2 + r.range(lerp(2.4, .4, tight), lerp(6, 1.6, tight)); } return far - s;
  }
  // strewn over a stretch, n of them if they fit, and never nearer the line than w
  strew(a, b, w, n, make, o2) {
    const r = this.r; for (let i = 0, k = 0; k < n && i < n * 5; i++) { const [kind, o] = make(), K = KIND[kind], [ex, ed] = size(K.len, K.hw, o.yaw), H = this.half((a + b) / 2) - .3; if (b - a < ex * 2) continue; const s = clamp(a + (b - a) * (k + r()) / n, a + ex, b - ex), d = r.range(-H + ed, H - ed);
      let ok = this.free(s, d, ex + 1, ed + .6); for (let u = -1; ok && u < 1.1; u += .5) if (Math.abs(this.line(s + u * (ex + 2)) - d) < ed + w) ok = false; if (ok) { this.put(kind, d, s - ex, { ...o, ...o2?.() }); k++; } else if (i % 5 === 4) k++; }
  }
  row() {
    const r = this.r, s = this.next, v = this.speed(s), lvl = clamp((s - 200) / 2600), z = this.zone(s - 2), room = z.a - s;
    if (room < 12) return this.bridge(z);
    if (this.want && this.lesson > 2 && room > 48) return this.scene(s, v, Math.min(room - 4, 125), lvl);
    const e0 = this.end, w = lerp(4.5, 3.3, lvl), H = this.half(s) + .1, soft = () => r.chance(.5) ? 'boom' : 'gate', act = k => k === 'gate' ? 'd' : 'u', close = len => { this.end = this.guide.at(-1).end = s + len; }; let extra = 0, sure = false, shown = false;
    // the first run teaches one move at a time
    if (this.lesson < 3) { const k = this.lesson++; extra = 16; if (k === 0) { this.put('barge', this.way, s); this.go(s, this.way + (r.chance(.5) ? 6.2 : -6.2), null, s + 9.5); } else { const b = k === 1 ? 'boom' : 'gate'; this.bar(b, -H, H, s); this.go(s, this.way, act(b), s + 1); } this.guide.at(-1).teach = k; }
    else {
      const W = [['busy', 3.4, 36], ['wall', 1.8, 10], ['bar', lvl > .03 ? 4 : 2, 3], ['hall', lvl > .04 ? 1.2 : .4, 30], ['roof', 1.7, 40], ['taxis', lvl > .06 ? 1 : 0, 12], ['mines', lvl > .1 ? 1 : 0, 32], ['block', lvl > .12 ? .9 : 0, 8], ['weave', lvl > .15 ? 1.2 : 0, 40]].filter(w => w[2] < room && w[0] !== this.was); let x = r() * W.reduce((a, w) => a + w[1], 0), k = W.at(-1)[0]; for (const w of W) { if ((x -= w[1]) <= 0) { k = w[0]; break; } } this.was = k;
      if (k === 'busy') { const len = Math.min(room - 3, r.range(34, 46 + lvl * 36)); this.wind(s, len, lvl); this.strew(s, s + len, w - .5, Math.round(len / lerp(6.4, 3.9, lvl)), () => this.traffic(lvl)); }
      else if (k === 'wall') { const t = this.aim(s, lvl); this.go(s, t); const jig = 2 + lvl * 4, len = Math.max(this.spread(s, -H, t - w, () => this.heavy(lvl), .2 + lvl * .6, jig), this.spread(s, t + w, H, () => this.heavy(lvl), .2 + lvl * .6, jig)); if (r.chance(.08 + lvl * .3)) { const b = soft(); this.bar(b, t - w, t + w, s + 3); const q = this.guide.at(-1); q.s = s + 3; q.act = act(b); } close(Math.max(len, 4)); }
      else if (k === 'bar') {
        const t = this.aim(s, lvl), how = r(), a = soft(); if (how < .4) { this.bar(a, -H, H, s); this.go(s, t, act(a), s + 1); }
        else if (how < .72) { const b = a === 'boom' ? 'gate' : 'boom'; let cut = r.range(-4, 4); if (Math.abs(cut - t) < 2.6) cut = t + (t > 0 ? -2.8 : 2.8); this.bar(a, -H, cut, s); this.bar(b, cut, H, s); this.go(s, t, act(t < cut ? a : b), s + 1); }
        else { if (t - w + H > 2) this.bar(a, -H, t - w, s); if (H - t - w > 2) this.bar(r.chance(.6) ? a : soft(), t + w, H, s); this.go(s, t, null, s + 1); }
      }
      else if (k === 'hall') { // water buses nose to tail make a street of their own
        const n = Math.min(3, 1 + r.int(0, Math.round(lvl * 2.4)), Math.floor(room / 25)), c = Math.max(w - .3, 3.3), t = this.aim(s, lvl), one = lvl < .12 ? r.pick([-1, 1]) : 0, len = n * 24.6; this.go(s, t, null, s + 2);
        for (const e of [-1, 1]) { const m = t + e * (c + BUS), rest = H - e * m - BUS; if (e === one || rest < 0) continue; for (let i = 0; i < n; i++) this.put('bus', m, s + i * 24.6); if (rest > 3.6) for (let i = 0; i < n; i++) if (r.chance(.4 + lvl * .5)) { const kind = rest > 4.6 && r.chance(.6) ? 'barge' : 'row', x = KIND[kind].hw + .2; this.put(kind, e * r.range(e * m + BUS + x, H - x), s + i * 24.6 + r.range(2, 13)); } }
        for (let q = s + v * .95; q < s + len - 3; q += v * 1.12) if (r.chance(.75)) { const b = soft(); this.bar(b, t - c, t + c, q); this.go(q, t, act(b), q + 1); } close(len); sure = true; }
      else if (k === 'roof') { // up a slip and over the top of them
        const n = Math.min(3, 1 + r.int(0, 1 + Math.round(lvl)), Math.floor((room - 12) / 25)), t = this.aim(s, lvl, .9), s1 = s + 11, len = 11 + n * 24.6; this.put('slip', t, s); for (let i = 0; i < n; i++) this.put('bus', t, s1 + i * 24.6); this.go(s, t, null, s + 9);
        if (lvl > .16 && n > 1 && r.chance(.5)) { const q = s1 + 24.6 + r.range(2, 8); this.bar('boom', t - BUS, t + BUS, q, { y: 3 }); this.go(q, t, 'u', q + 1); } close(len + 2);
        this.strew(s + 3, s + len, BUS + 2.1, Math.round(len / lerp(15, 8.5, lvl)), () => this.traffic(lvl)); for (let i = 0, c = s + 2; c < s + len - 3; c += 2.3, i++) { const u = (c - s) / 11; if (i % 14 < 10) this.coins.add(c, t, u < 1 ? slope(3, u) + .95 : 3.95); } extra = v * .3; }
      else if (k === 'taxis') { const t = this.aim(s, lvl), tx = () => ['taxi', { yaw: Math.PI, come: .5 }]; this.go(s, t, null, s + 11); this.spread(s, -H + 2, t - w, tx, .1 + lvl * .6, 3); this.spread(s, t + w, H - 2, tx, .1 + lvl * .6, 3); extra = 24; }
      else if (k === 'mines') { const len = Math.min(room - 3, 32 + lvl * 20); this.wind(s, len, lvl); this.strew(s, s + len, lerp(3.8, 2.9, lvl), Math.round(len / 2.5), () => ['mine', {}]); }
      else if (k === 'block') { const t = this.aim(s, lvl), c = lerp(4.1, 3.5, lvl), b = soft(); for (const e of [-1, 1]) { let x = e * t + c; for (; H - x > 7.7; x += 7.7) this.put('police', e * (x + 3.85), s, { yaw: Math.PI / 2 * e }); if (H - x > 1.4) this.bar('boom', Math.min(e * x, e * H), Math.max(e * x, e * H), s + 1); } this.bar(b, t - c, t + c, s + 1); this.go(s + 1, t, act(b), s + 4); }
      else { let e = this.way > 0 ? -1 : 1, q = s, len = 0; const n = lvl > .5 && r.chance(.5) ? 4 : 3; for (let i = 0; i < n && q < z.a - 12; i++, e = -e) { const lim = this.edge(q), t = clamp(this.way + e * this.reach(q) * lerp(.6, .92, lvl), -lim, lim); this.go(q, t, null, q + 6); const [a, b] = e > 0 ? [-H, t - w] : [t + w, H]; len = this.spread(q, a, b, () => r.chance(.45) ? this.heavy(lvl) : [this.boat(), {}], .75, 2); this.guide.at(-1).end = this.end = q + Math.max(5, len * .8); q = this.end + v * lerp(1.3, 1.08, lvl); } }
    }
    this.gold(e0 + 3, sure ? this.end - 2 : s - 2, sure); this.treat(e0, s); this.next = this.end + v * lerp(1.45, 1.08, lvl) + extra;
  }
  // Set pieces: a stretch of nothing but gold, or things dropping out of the sky.
  scene(s, v, len, lvl) {
    const r = this.r, kind = this.want, T = this.g.city.town; this.want = null;
    if (kind === 'gold') { this.notes.push([s - 45, 'Gold rush!', 'Take it all']); const A = Math.min(6.6, this.edge(s), this.edge(s + len)) * r.pick([-1, 1]), f = u => A * Math.sin(u / 21); for (let i = 0; i * 2.3 < len; i++) { const d = f(i * 2.3); this.coins.add(s + i * 2.3, d, .95); if (Math.abs(d) > 2.2) this.coins.add(s + i * 2.3, -d, .95); } for (let u = 0; u < len; u += 7) this.go(s + u, f(u)); }
    else { const rock = !!T.rocks; this.notes.push([s - 62, rock ? T.rocks === 'ice' ? 'Ice is breaking off!' : 'Falling rocks!' : 'Helicopter raid!', 'Watch the sky']); this.wind(s, len, lvl); this.strew(s, s + len, lerp(3.9, 3.1, lvl), Math.round(len / lerp(5.4, 3.6, lvl)), () => [rock ? 'rock' : 'mine', { yaw: r.range(0, 6) }], () => ({ sky: r.range(15, 22) })); }
    this.next = this.end + v * lerp(1.3, 1, lvl);
  }
  bridge(z) {
    const r = this.r, P = z.P, e0 = this.end, v = this.speed(z.a), lim = this.g.track.base(P.sb) - 5;
    if (z.iron && P.ramp) {
      const d = P.ramp.d, a = P.ramp.s - 8.5; this.put('leap', d, a); for (let i = 0; i < 7; i++) { const u = i / 6; this.coins.add(a + 17 * u, d, slope(3.1, u) + .95); } for (let i = 1; i < 15; i++) { const u = i / 15, x = P.sb - 24.5 + 55.5 * u; this.coins.add(x, d, this.arc(x - (P.sb - 24.5)) + .95); }
      if (Math.abs(d - this.way) < this.reach(a) * 1.1) this.go(a, d, null, P.sb + 32); else this.go(a, d + Math.sign(this.way - d) * Math.max(4.7, Math.min(this.edge(a) - Math.abs(d), Math.abs(this.way - d))), null, P.sb + 10); this.gold(e0 + 3, a - 3); if (r.chance(.6)) this.treat(P.sb - 40, P.sb + 28, -d);
    } else { this.go(P.sb - 8, clamp(this.way, -lim, lim), null, P.sb + 8); this.gold(e0 + 3, z.b - 4); if (r.chance(.25)) this.treat(z.a, z.b, this.way); }
    this.end = Math.max(this.end, z.b); this.next = Math.max(this.next, z.b + v * (z.iron && P.ramp ? 1 : .55));
  }
  // the flight over a green bridge is shaped by distance, so it always peaks above the deck and lands in clear water
  arc(x) { return x < 24.5 ? 2.9 + 4.7 * (1 - Math.pow(1 - x / 24.5, 2)) : Math.max(0, 7.6 - 7.6 * Math.pow((x - 24.5) / 31, 2)); }
  gold(a, b, sure) { // coins strung along the line, sometimes
    const r = this.r; if (b - a < 10 || !sure && !r.chance(.8)) return; const n = Math.min(r.int(6, 12), Math.floor((b - a) / 2.3)), s0 = r.range(a, Math.max(a, b - n * 2.3)), acts = this.guide.filter(q => q.act && q.end > a - 12);
    for (let i = 0; i < n; i++) { const s = s0 + i * 2.3; let y = .95; for (const q of acts) { const u = s - q.s; if (q.act === 'u' && Math.abs(u) < 9) y = .95 + 2.2 * (1 - Math.pow(u / 9, 2)); else if (q.act === 'd' && Math.abs(u) < 2) y = .6; } this.coins.add(s, this.line(s), y); }
    const hop = acts.at(-1); if (hop?.act === 'u' && hop.s > b - 4) for (let i = -3; i <= 3; i++) this.coins.add(hop.s + .3 + i * 2.6, this.line(hop.s), .95 + 2.1 * (1 - i * i / 12));
  }
  treat(a, b, at) { // power-ups, one every few hundred metres, not always on the easy line
    const r = this.r; this.sincePower += b - a; if (at === undefined && (this.sincePower < 120 || !r.chance(.6)) || b - a < 18) return; const m = (a + b) / 2, L = this.half(m) - 3, d = at ?? (r.chance(.6) ? this.line(m) : r.range(-L, L)); if (!this.free(m, d, 4, 2.2)) return; this.sincePower = 0; this.put(r.pick(['magnet', 'star', 'ring', 'jet', 'magnet']), d, m);
  }
  fill() {
    const g = this.g, p = g.player; while (this.next < p.s + SEE) this.row();
    // boats moored along the quays, wherever there is room for one
    const T = g.city.town; for (; this.decor * CHUNK < p.s + SEE - 70; this.decor++) { const r = this.r; for (let k = r.int(1, 3); k > 0; k--) { const s = this.decor * CHUNK + r.range(3, 58), side = r.chance(.5) ? 1 : -1, P = g.track.plan(this.decor), kind = T.sampans && r.chance(.7) ? 'sampan' : 'row', d = side * (this.half(s) - 1.0); if (P.bridge && Math.abs(s - P.sb) < 9 || !this.free(s, d, 4.5, 1) || Math.abs(this.line(s) - d) < 3) continue; this.put(kind, d, s - KIND[kind].len / 2, { idle: true }); } }
    let j = 0; for (const q of this.items) { if (!q.gone && q.s + q.ex < p.s - 22) this.drop(q); if (!q.gone) this.items[j++] = q; } this.items.length = j; while (this.guide.length > 2 && this.guide[1].end < p.s - 4) this.guide.shift();
  }

  // ---------------------------------------------------------------- one step
  update(dt, input, real) {
    const g = this.g, p = g.player, acts = input.take ? input.take() : []; this.t += dt; this.fill();
    const steer = g.auto ? this.bot(acts) : input.steer || 0; if (!p.caught) for (const a of acts) this.act(a);
    this.drive(dt, p.caught ? 0 : steer, !p.caught && !g.auto && input.boost); this.police(dt); this.props(dt); if (!p.caught) this.gather(dt); else { this.coins.update(p, dt, null, () => false); this.over += real; if (this.over > 2.9 && g.mode === 'run') { this.cash(); g.mode = 'over'; g.hud.over(g); } }
  }
  act(a) {
    const p = this.g.player;
    if (a === 'u') { if (!p.air) this.hop(); else p.hopQ = .24; }
    else if (a === 'd') { if (p.air) { p.vy = Math.min(p.vy, -24); p.g = G; p.slam = true; } this.duck(); }
  }
  hop() { const g = this.g, p = g.player; p.air = true; p.airT = 0; p.leap = false; p.vy = HOP; p.g = G; p.duck = 0; p.on = null; p.ramp = null; p.hopQ = 0; g.audio.hop(); if (p.y < .5) g.fx.splash(p.x, p.z, .55, Math.sin(p.th) * p.v * .7, -Math.cos(p.th) * p.v * .7); }
  duck() { const g = this.g, p = g.player; p.duck = .82; if (!p.air && p.y < .5) { g.fx.splash(p.x + Math.sin(p.th) * 2.4, p.z - Math.cos(p.th) * 2.4, .9, Math.sin(p.th) * p.v * .9, -Math.cos(p.th) * p.v * .9); g.audio.splash(.28); } else g.audio.swish(); }
  // what is under the keel here: water, a ramp or a roof
  floor(s, d, y) {
    let h = 0, on = null; for (const q of this.items) { if (q.gone || q.fly || !(q.K.deck || q.K.ramp)) continue; const u = (s - (q.s - q.len / 2)) / q.len; if (u < -.03 || u > 1.04 || Math.abs(d - q.d) > q.hw + .6) continue; const t = q.K.deck || slope(q.K.h, clamp(u)); if (y > t - 1.05 && t > h) { h = t; on = q; } } return [h, on];
  }
  leap(at) { const g = this.g, p = g.player, T = 24.5 / Math.max(14, p.v); p.air = true; p.airT = 0; p.g = 2 * 4.7 / (T * T); p.vy = p.g * T; p.leap = true; p.on = p.ramp = null; g.audio.launch(); this.tally.leaps++; g.jumps++; }
  drive(dt, steer, boost) {
    const g = this.g, p = g.player, B0 = p.spec, jet = this.power.jet > 0; p.safe = Math.max(0, p.safe - dt); p.duck = Math.max(0, p.duck - dt); p.hopQ = Math.max(0, p.hopQ - dt); p.offT = Math.max(0, p.offT - dt);
    p.boosting = jet || boost && p.boost > 0 && (p.boosting || p.boost > 6); if (p.boosting && !jet) p.boost = Math.max(0, p.boost - 24 * B0.drain * dt); else p.boost = Math.min(100, p.boost + 2.2 * dt);
    if (p.caught) p.v = damp(p.v, 0, p.crash ? 3.4 : 1.5, dt);
    else { let top = this.speed(p.s) + (jet ? 13 : p.boosting ? 8.5 : 0); if (p.stag > 0) { p.stag -= dt; top *= .78; } p.v += clamp(top - p.v, -16 * dt, (p.boosting ? 22 : 9) * dt); }
    // the helm of the free chase, a shade quicker on the turn; a roof or a slip holds her straight until you turn off it
    p.steer = damp(p.steer, steer, 11, dt); if (p.on) { const k = 1 - Math.abs(p.steer); p.psi = damp(p.psi, 0, 3 * k, dt) + g.track.curve(p.s) * p.v * dt; p.d += clamp(p.on.d - p.d, -1, 1) * Math.min(1, dt * 2.4) * k; }
    const ds = g.helm(dt, p.leap ? .25 : p.air ? .75 : p.on ? .8 : 1, p.leap ? .5 : p.air ? 3 : 5.5, (vn, sd, w, fx, fz) => { g.audio.crash(.4); g.fx.splash(w.x, w.z, .8, fx * p.v * .5, fz * p.v * .5); if (!p.caught) this.stumble({ d: p.d + sd }, true); }, 8.5, 1.22); if (p.caught) { p.psi = damp(p.psi, p.crash ? p.spun : 0, 3, dt); p.beta = damp(p.beta, 0, 5, dt); }
    if (!p.caught && g.mode === 'run') { g.dist += ds; this.tally.dist = g.dist; this.tally.clean = Math.max(this.tally.clean, g.dist - this.cleanFrom); g.score += ds * this.mult * (this.power.star > 0 ? 2 : 1); }
    // up and down
    const at = p.s + 1.2, [h, on] = this.floor(at, p.d, p.y);
    if (!p.air) {
      if (h > p.y - .55) { const up = h > p.y; p.y = up ? Math.min(h, damp(p.y, h, 26, dt) + (h - p.y) * .4) : h; if (on && on !== p.on && on.K.deck && !on.rode && !p.caught) { on.rode = true; this.tally.roofs++; } p.slope = on?.K.ramp ? on.K.h / on.K.len * (.55 + .9 * clamp((at - on.s + on.len / 2) / on.len)) : 0; p.on = on; p.ramp = on; }
      else { const q = p.on, end = q && at > q.s + q.len / 2 - .6; p.air = true; p.airT = 0; p.leap = false; p.g = G; p.vy = 0; if (q && !end) { p.off = q; p.offT = 1; } if (q?.K.leap && end) this.leap(); else if (q?.K.ramp && end) p.vy = 5; p.on = null; p.ramp = null; }
      if (p.on?.K.leap && at > p.on.s + p.on.len / 2 - .3) { p.y = Math.max(p.y, 2.9); this.leap(); }
    } else {
      p.airT += dt; if (p.leap && p.vy < 0 && p.vyWas >= 0) p.g = 2 * 7.6 / Math.pow(31 / Math.max(14, p.v), 2); p.vyWas = p.vy; p.vy -= p.g * dt; p.y += p.vy * dt; if (p.vy < 0 && p.y <= h) { const v = -p.vy; p.y = h; p.vy = 0; p.air = false; p.on = on; p.ramp = on; this.touch(v, h, on); }
    }
    if (!p.air && p.hopQ > 0) this.hop();
    // how she sits: the same water, weight and spray as everywhere else, plus the dive
    const deep = Math.max(.5, .62 + B0.high * 1.4); p.dip = damp(p.dip, p.duck > 0 && !p.air && p.y < .4 ? deep : 0, p.duck > 0 ? 15 : 9, dt); p.dry = !!p.on; g.pose(dt, p.boosting ? p.v + 4 : p.v, p.air ? .4 : 1); p.obj.position.y -= p.dip; p.obj.rotation.x -= (p.duck > 0 ? .10 : 0) * clamp(p.dip * 2) + 0; if (p.dip > .2 && R() < dt * 26) g.fx.splash(p.x + Math.sin(p.th) * 2, p.z - Math.cos(p.th) * 2, .34, Math.sin(p.th) * p.v * .8, -Math.cos(p.th) * p.v * .8);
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
    for (let q of this.items) {
      if (q.gone) continue; const K = q.K; if (q.come) q.s = q.s0 + q.come * clamp(q.s0 - p.s - 2, -30, 62); const rel = q.s - p.s;
      if (q.fly) { const f = q.fly; f.t += dt; q.s += f.vs * dt; q.d += f.vd * dt; f.vy -= 13 * dt; q.y += f.vy * dt; if (q.y < 0 && f.vy < 0 && !f.wet) { f.wet = true; g.place(q); g.fx.splash(q.x, q.z, 1.2); g.water.addSplash(q.x, q.z, 2.6, .8); f.vs *= .3; f.vd *= .2; f.vy = -1.2; f.r *= .2; f.w *= .3; } const lim = g.track.half(q.s) - .8; if (Math.abs(q.d) > lim) { q.d = Math.sign(q.d) * lim; f.vd *= -.3; } q.roll = (q.roll || 0) + f.r * dt; q.yaw += f.w * dt; g.place(q); q.obj.rotation.set(q.roll * .6, -(q.th + q.yaw), q.roll); if (f.t > 3.2) this.drop(q); continue; }
      if (K.pick) { g.place(q); const s = 1.2 + Math.sin(t * 5) * .04; q.obj.position.y += .15 + Math.sin(t * 2.4 + q.ph) * .10; q.obj.rotation.set(0, t * 2 + q.ph, 0); q.obj.scale.setScalar(s); if (!p.caught && Math.abs(rel) < half + 1 && Math.abs(q.d - p.d) < 2.2 && p.y < 2.6) { this.grab(q.kind); this.burst(q, 1.4); this.drop(q); } continue; }
      if (q.sky !== undefined) { const h = clamp((rel - 24) / 46) * q.sky; if (q.y > .05 && h <= .05) { g.place(q); g.fx.splash(q.x, q.z, K.still ? 1.7 : .9); g.water.addSplash(q.x, q.z, K.still ? 3 : 1.8, .8); g.audio.splash(K.still ? .5 : .2); if (K.still) g.shake = Math.max(g.shake, .28); } q.y = h; }
      if (!q.set || !K.still || rel < 60) { g.place(q); if (K.still) q.obj.position.y = K.still === 1 ? (q.sky !== undefined ? q.y : 0) : q.y + (q.obj.position.y - q.y) * K.still; const b = K.still ? 0 : Math.sin(t * 1.6 + q.ph) * .03 * Math.min(1, 2.5 / q.hw); q.obj.rotation.set(b, -(q.th + q.yaw), b * 1.4); q.set = true; }
      if (q.come && Math.abs(rel) < 110) g.fx.wake(q.x, 0, q.z, -Math.sin(q.th), Math.cos(q.th), 16, 0, dt, .25); if (p.caught) continue;
      // two boxes, one of them turned: gap is the widest water between them, out how far sideways clears it
      const over = rel < q.ex + half && rel > -q.ex - Math.min(half, 1.2), dd = p.d - q.d; if (!over) { if (q.inn && !q.hit && rel < 0) this.passed(q); q.inn = false; continue; }
      const c = Math.cos(q.yaw), n = Math.sin(q.yaw), C = Math.abs(c), N = Math.abs(n), gd = Math.abs(dd) - q.ed - pw, ga = Math.abs(dd * n - rel * c) - q.len / 2 - half * C - pw * N, gb = Math.abs(dd * c + rel * n) - q.hw - half * N - pw * C, gap = Math.max(gd, ga, gb), out = Math.min(-gd, C > .05 ? -gb / C : 9, N > .05 ? -ga / N : 9), left = p.offT > 0 && Math.abs(p.off.d - q.d) < .6; q.inn = true; q.gap = Math.min(q.gap ?? 9, gap); if (gap >= 0) continue;
      if (K.ramp) { const u = clamp((p.s + 1.2 - (q.s - q.len / 2)) / q.len), hh = slope(K.h, u); if (Math.abs(dd) > .6 && p.y < hh - 1.1) left ? this.shove(dd, out, dt) : this.bounce(q, dd, out, dt); continue; }
      const by = K.still || q.fly ? 0 : q.y; if (q.hit || !((K.deck ? p.y < K.hi - .75 : p.y < by + K.hi - .12) && top > by + K.lo) || K.deck && p.on?.K.ramp && Math.abs(p.on.d - q.d) < .6) continue;
      if (jet) { q = this.snap(q); this.fling(q, dd, 1.6); this.smash(q); }
      else if (K.soft) { q = this.snap(q); this.fling(q, dd); if (p.safe > 0) continue; if (this.shield) this.spare(false); else { if (q.kind === 'mine') g.boom(q.x, .8, q.z, .7); this.stumble(q); } }
      else if (p.safe > 0 || left && K.deck) this.shove(dd, out, dt);
      else if (out < 1.05) this.bounce(q, dd, out, dt); // caught it with a shoulder
      else if (this.shield) { q.hit = true; this.spare(true); } else this.crash(q);
    }
  }
  passed(q) { const g = this.g, p = g.player, k = q.kind; if (p.caught || q.idle) return; if (q.gap < 0) { if (k === 'boom' || k === 'row' || k === 'mine') this.tally.hops++; else if (k === 'gate') this.tally.ducks++; } else if (q.gap < 1 && !q.K.ramp && !q.K.deck && !q.K.unit) { this.tally.near++; g.near++; g.addBoost(8); g.audio.whoosh(); this.say('Close one!', 20); } }
  // a long barrier breaks where it is hit: the piece that flies off is returned, the rest stays put
  snap(q) { if (!q.K.unit || q.hw < 3) return q; const p = this.g.player, a = q.d - q.hw, b = q.d + q.hw, x = clamp(p.d, a + 2.05, b - 2.05), s = q.s - q.ex, o = { y: q.y, hit: true }; this.drop(q); if (x - 2.05 - a > 1.5) this.bar(q.kind, a, x - 2.05, s, o); if (b - x - 2.05 > 1.5) this.bar(q.kind, x + 2.05, b, s, o); const c = this.bar(q.kind, x - 2.05, x + 2.05, s, o); this.g.place(c); return c; }
  fling(q, dd, k = 1) { const p = this.g.player, n = -Math.sign(dd) || (R() < .5 ? 1 : -1), big = q.K.soft ? 1 : .8; q.hit = true; q.fly = { t: 0, vs: p.v * (q.K.soft ? .75 : .9), vd: n * rnd(4, 8) * k * big, vy: rnd(5, 8) * Math.sqrt(k) * big, r: n * rnd(1.5, 3.5) * big, w: rnd(-3, 3) * big }; }
  smash(q) { const g = this.g, p = g.player; g.audio.crash(.7); g.shake = Math.max(g.shake, .5); g.fx.splash(q.x, q.z, 1.2, Math.sin(p.th) * p.v * .6, -Math.cos(p.th) * p.v * .6); g.fx.scrape(q.x, 1, q.z, Math.sin(p.th) * p.v, -Math.cos(p.th) * p.v, 3); if (q.kind === 'police') g.boom(q.x, 1, q.z, .9, Math.sin(p.th) * p.v * .4, -Math.cos(p.th) * p.v * .4); this.say('Smash!', 25); }
  burst(q, y) { const g = this.g, p = g.player; for (let k = 0; k < 20; k++) g.fx.add(q.x, y, q.z, Math.sin(p.th) * p.v * .8 + rnd(-3, 3), rnd(1, 7), -Math.cos(p.th) * p.v * .8 + rnd(-3, 3), rnd(.4, .9), .09, .32, 1, .86, .45, .9, { frame: 4, grav: 8, stretch: .03 }); }
  // out from under it, and away from it with a knock
  shove(dd, out, dt) { const p = this.g.player, n = Math.sign(dd) || 1; p.d += n * (out < .5 ? out + .01 : Math.min(out, 18 * dt)); if (p.vd * n < 0) { p.beta = 0; p.psi = n * .04; if (p.kick * n < 0) p.kick = 0; } }
  bounce(q, dd, out, dt) { const p = this.g.player, n = Math.sign(dd) || 1; if (p.safe > 0) return this.shove(dd, out, dt); this.shove(dd, out, 1); p.beta = p.psi = n * .07; p.kick = n * 4.5; this.stumble(q, true); }
  stumble(q, side) {
    const g = this.g, p = g.player; if (p.safe > 0) return; const k = side ? .6 : .85; g.audio.crash(k); g.shake = Math.max(g.shake, .8 * k); g.hurt = .55; p.safe = 1.0; p.stag = .9; p.v *= side ? .9 : .78; g.dent(p.obj, (Math.sign(q.d - p.d) || 1) * p.spec.wid * .45, side ? 0 : -p.spec.len * .4, .3); g.fx.splash(p.x, p.z, .9, Math.sin(p.th) * p.v * .6, -Math.cos(p.th) * p.v * .6); g.fx.scrape(p.x, .8, p.z, Math.sin(p.th) * p.v, -Math.cos(p.th) * p.v, 2); this.cleanFrom = g.dist; this.streak = 0;
    if (this.strike > 0 && !this.learning) return this.caught(false); this.strike = this.strikeMax = 9.4 - p.spec.tough * .7; this.near = this.strike; g.hud.callout('The police are right behind you!', p.boost > 20 ? tap() ? 'Hold the dial to shake them off' : 'Hold Space to shake them off' : '', false); g.audio.alarm();
  }
  get learning() { return this.lesson < 9 && this.g.player.s < 340; } // the first stretch of the very first run forgives
  spare(hop, text = 'The life ring saved you!') { const g = this.g, p = g.player; if (!this.learning) this.shield = false; p.safe = 1.7; g.audio.crash(.8); g.shake = .8; g.hurt = .4; g.hud.callout(text, '', false); if (hop) { p.air = true; p.airT = 0; p.vy = 13.5; p.g = G; p.leap = false; p.on = p.ramp = null; g.fx.splash(p.x, p.z, 1.6, Math.sin(p.th) * p.v * .5, -Math.cos(p.th) * p.v * .5); } }
  crash(q) { if (this.learning) { q.hit = true; return this.spare(false, 'Careful! Steer around that'); } const g = this.g, p = g.player; q.hit = true; p.crash = true; p.spun = (Math.sign(p.d - q.d) || 1) * rnd(.7, 1.1); p.v = 5; p.s = Math.min(p.s, Math.max(p.s - 1.4, q.s - q.ex - p.spec.len * .42)); g.audio.crash(1); g.shake = 1.15; g.hurt = .9; g.dent(p.obj, 0, -p.spec.len * .45, .95); g.fx.splash(p.x + Math.sin(p.th) * 3, p.z - Math.cos(p.th) * 3, 2.0); g.fx.scrape(p.x + Math.sin(p.th) * 3, 1, p.z - Math.cos(p.th) * 3, 0, 0, 6); g.water.addSplash(p.x, p.z, 4, 1); this.caught(true); }
  caught(hard) { const g = this.g, p = g.player; if (p.caught) return; this.check(); p.caught = true; p.crash = hard; if (!hard) p.spun = 0; this.over = 0; p.air = p.air && p.y > .1; p.leap = false; p.duck = 0; g.setSlow(.42, .8); this.coins.list = this.coins.list.filter(c => c.s > p.s + 16); g.audio.caught(); g.hud.callout(hard ? 'Crash!' : 'Caught!', '', true); this.power = {}; }

  // ---------------------------------------------------------------- the police
  police(dt) {
    const g = this.g, p = g.player, held = p.caught; const flee = dt * (p.boosting ? 2.2 : 1); this.strike = Math.max(0, this.strike - flee); this.near = Math.max(0, this.near - flee); const close = held || this.near > 0; this.view = damp(this.view, close && !held ? 1 : 0, close ? 3.2 : 1.1, dt);
    this.gap = damp(this.gap, close ? -8.4 : -19 - (this.power.jet > 0 ? 8 : p.boosting ? 5 : 0), close ? 2.6 : .55, dt);
    g.cops.forEach((c, i) => {
      const slim = g.narrow && !held, rel = held ? (i ? -4.6 : -1.2) : this.gap - (slim ? 1 : 0) - i * (close ? slim ? 3 : 1.6 : 5), beam = held ? 3.7 : slim ? 1.75 : 3.4, was = c.d; c.s = damp(c.s, p.s + rel, held ? 1.5 : 60, dt); const tr = this.trail[((Math.floor(c.s) % 64) + 64) % 64], free = d => !this.items.some(q => !q.gone && !q.fly && !q.K.pick && Math.abs(q.s - c.s - 3) < q.ex + 8 && Math.abs(q.d - d) < q.ed + 1.45);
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
    this.coins.update(p, dt, mag ? (c, rel) => { if (rel < 20 && rel > -4) { c.k = Math.min(1, c.k + dt * 2.6); const q = 1 - Math.exp(-(6 + 16 * c.k) * dt); c.d += (p.d - c.d) * q; c.y += (p.y + 1 - c.y) * q; c.s += (p.s + 1 - c.s) * q * (rel < 0 ? 1 : .55); } } : null, (c, rel) => { if (Math.abs(rel - .5) > 2.4 + p.v * dt * .5 || Math.abs(c.d - p.d) > 1.95 || Math.abs(c.y - p.y - .9) > 1.75) return false; n++; return true; });
    if (n) { this.tally.coins += n; this.streak += n; this.streakT = .9; g.addBoost(n * 1.1); g.score += n * 5 * this.mult * (this.power.star > 0 ? 2 : 1); g.audio.coin(this.streak); for (let i = 0; i < 4; i++) g.fx.add(p.x + rnd(-.8, .8), p.y + rnd(.7, 1.5), p.z, Math.sin(p.th) * p.v * .9 + rnd(-2, 2), rnd(1, 4), -Math.cos(p.th) * p.v * .9 + rnd(-2, 2), rnd(.2, .45), .06, .03, 1.6, 1.1, .3, 1, { fire: true, frame: 6, grav: 6, stretch: .02 }); }
    if (this.jobT === undefined || (this.jobT -= dt) < 0) { this.jobT = .3; this.check(); }
    while (this.notes.length && this.notes[0][0] < p.s) { const [, a, b] = this.notes.shift(); g.hud.callout(a, b, false, 1900); g.audio.alarm(); }
    // what the evening brings: a set piece on the water, or a change in the weather
    if (this.mood) { if (!this.mood.step(dt)) { this.mood.end(); this.mood = null; } }
    if ((this.moodT -= dt) < 0) { this.moodT = rnd(19, 30); const L = ['gold', 'raid', 'storm', 'gold', 'raid']; if (g.map.light.night) L.push('show', 'show'); const k = L.filter(x => x !== this.last)[Math.floor(R() * (L.length - L.filter(x => x === this.last).length))]; this.last = k; if (k === 'gold' || k === 'raid') this.want = k; else if (!this.mood) { this.mood = k === 'storm' ? new Storm(g, 24) : new Fireworks(g, 15); g.hud.callout(k === 'storm' ? 'A storm is coming' : 'Fireworks!', '', false, 1900); } }
    if (this.lesson < 9 && this.told < 3) { const i = this.told + 1, q = this.guide.find(q => q.teach === i); if (q && q.s - p.s < 66) { this.told = i; const t = tap(); g.hud.callout([t ? 'Drag left or right to steer' : 'Hold ← or → to steer', t ? 'Flick up to hop over' : 'Press ↑ to hop over', t ? 'Flick down to duck under' : 'Press ↓ to duck under'][i], '', false, 2600); if (i === 2) keep.set('taught', '1'); } }
  }
  grab(k) { const g = this.g; this.tally.powers++; if (k === 'ring') this.shield = true; else this.power[k] = POWER[k].t; if (k === 'jet') { g.audio.pop(); this.near = Math.min(this.near, .1); this.strike = 0; } g.audio.power(); g.hud.callout(POWER[k].name, POWER[k].say, false); }
  check() { const J = this.jobs(); J.forEach((j, i) => { if (!j.done && this.tally[j.key] >= j.want) { this.done[i] = 1; this.g.hud.callout('Job done!', j.text, false, 1900); this.g.audio.chime(); } }); if (this.done.every(Boolean)) { this.level++; this.done = [0, 0, 0]; this.jobsWon++; this.g.hud.callout(`Score ×${this.mult}`, 'All three jobs done. Every metre is worth more now', true); } keep.set('jobs', this.level); keep.set('jobsdone', this.done.join('')); }
  cash() { const n = this.tally.coins - (this.banked || 0) * (this.fines ? 1 : 0); this.bank += Math.max(0, n); this.banked = this.tally.coins; keep.set('coins', this.bank); }
  earn(n) { this.bank += n; keep.set('coins', this.bank); }
  get fine() { return 100 * Math.pow(2, this.fines); }
  // pay up and carry on from the same spot, with a clear stretch ahead
  pay() {
    const g = this.g, p = g.player; if (!p.caught || this.bank < this.fine) return false; this.bank -= this.fine; this.fines++; keep.set('coins', this.bank); for (const q of this.items) if (q.s - q.ex < p.s + 75) this.drop(q); this.guide = [{ s: p.s, d: p.d, act: null, end: p.s + 10 }, ...this.guide.filter(q => q.s > p.s + 70)];
    const [h] = this.floor(p.s, p.d, 9); Object.assign(p, { caught: false, crash: false, safe: 3, stag: 0, v: 20, air: false, vy: 0, y: h, duck: 0, psi: 0, beta: 0, kick: 0, spun: 0 }); this.strike = 0; this.near = 1.6; this.gap = -9; g.mend(p.obj); g.mode = 'run'; g.setSlow(1, 0); g.slow = 1; g.cut = true; return true;
  }

  // ---------------------------------------------------------------- a helmsman for testing the layouts
  bot(out) {
    const p = this.g.player; if (p.caught) return 0; const q = this.guide.find(q => q.act && !q.used && q.s > p.s - 1); if (q && q.s - p.s < p.v * (q.act === 'u' ? .40 : .34)) { q.used = true; out.push(q.act); }
    const look = p.v * .42, want = clamp((this.line(p.s + look) - p.d) / look, -.7, .7); return clamp((want - p.psi) * 3 + this.g.track.curve(p.s) * p.v * .65, -1, 1);
  }
}
