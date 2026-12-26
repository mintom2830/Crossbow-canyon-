// The people who live in the village. Each has a room to look after and goes about the day by themselves: they work, tidy, greet
// whoever comes in, step out for air and go to bed at night. The body, the walk and the way feet find the floor are the explorer's.
import { THREE, merge, xf, paint, cyl, rng } from './kit.js';
import { Hero } from './hero.js';
import * as FOLK from './folk.js';
import { BREAD } from './bread.js';
import { march } from './physics.js';
import { G, sfx } from './g.js';
import { clamp, lerp, sat, smooth, TAU } from './util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
class Body extends Hero {
  constructor(scene, M) { super(scene, M); this.k = M.scale; this.root.scale.set(-M.scale, M.scale, M.scale); this.head.scale.set(...M.head); this.wide = M.arms; }
}
// things to carry
const tray = () => { const L = [paint(xf(cyl(0.27, 0.25, 0.035, 16), [0, 0, 0], [0, 0, 0], [1.15, 1, 0.8]), '#9a5f30')]; [[-0.14, 0.03], [0.02, -0.07], [0.15, 0.05], [0.0, 0.11]].forEach(([x, z], i) => L.push(xf((i % 2 ? BREAD.bun : BREAD.croissant)(), [x, 0.05, z], [0, i * 1.3, 0], 0.13))); return merge(L); };
const bowl = () => { const L = [paint(xf(new THREE.SphereGeometry(0.15, 14, 7, 0, TAU, Math.PI / 2, Math.PI / 2), [0, 0.08, 0]), '#b9733a')], r = rng(5); for (let i = 0; i < 11; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.11; L.push(paint(xf(new THREE.SphereGeometry(0.036, 6, 4), [Math.cos(a) * d, 0.075 + r() * 0.02, Math.sin(a) * d]), i % 3 ? '#e2384a' : '#8fc63a')); } return merge(L); };
const peel = () => merge([paint(xf(cyl(0.018, 0.018, 1.25, 6), [0, 0, 0.1], [Math.PI / 2, 0, 0]), '#c78a4e'), paint(xf(cyl(0.17, 0.17, 0.02, 14), [0, 0, 0.84], [0, 0, 0], [0.85, 1, 1.15]), '#d9a262'), xf(BREAD.loaf(), [0, 0.03, 0.84], [0, 0.5, 0], 0.16)]);
const ITEM = { stock: tray, tray, feed: bowl, bake: peel };

// What the hands do at each kind of work. T is the pose being built, u how long they have been at it, q eases the arms in.
const both = (T, x, y, z, k = 1) => { T.hL.lerp(TMP.set(-x, y, z), k); T.hR.lerp(TMP.set(x, y, z), k); }, TMP = V();
const DO = {
  knead(T, u) { const a = Math.sin(u * 5.2), b = Math.cos(u * 5.2); T.hL.set(-0.1, 0.88 + a * 0.028, 0.4 + b * 0.05); T.hR.set(0.1, 0.88 - a * 0.028, 0.4 - b * 0.05); T.cx += 0.2 + a * 0.03; T.hy -= 0.02 + 0.012 * Math.abs(a); T.nx += 0.18; T.cy += b * 0.06; return 14; },
  bake(T, u) { const w = 0.5 - 0.5 * Math.cos(u * 1.5), z = w * 0.17; T.hR.set(0.08, 0.92, 0.36 + z); T.hL.set(-0.03, 0.93, 0.13 + z); T.eL.set(-1, -0.2, -0.4); T.cx += 0.06 + w * 0.14; T.hz += w * 0.04; T.nx += 0.1; return 9; },
  stock(T, u) { const w = smooth(0.3, 0.7, 0.5 - 0.5 * Math.cos(u * 2.1)), s = Math.floor(u * 2.1 / TAU) % 2 ? 1 : -1; T.hL.set(-0.13, 0.86, 0.31); T.hR.set(lerp(0.13, 0.12 + s * 0.13, w), lerp(0.93, 1.22 + s * 0.08, w), lerp(0.3, 0.42, w)); T.nx -= 0.12 * w; T.cx += 0.04; return 11; },
  serve(T, u) { T.hL.set(-0.27, 0.86 + Math.sin(u * 1.3) * 0.004, 0.31); T.hR.set(0.27, 0.86, 0.31); T.cx += 0.07; return 9; },
  feed(T, u) { const w = 0.5 - 0.5 * Math.cos(u * 2.6); T.hL.set(-0.12, 0.88, 0.25); T.eL.set(-0.9, -0.5, -0.3); T.hR.set(lerp(0.06, 0.24, w), lerp(0.98, 0.94, w) + 0.1 * Math.sin(Math.PI * w), lerp(0.27, 0.45, w)); T.cx += 0.14; T.nx += 0.2; return 12; },
  pet(T, u) { const a = Math.sin(u * 3.1); T.hy -= 0.3; T.hz -= 0.06; T.cx += 0.52; T.hp += 0.1; T.nx += 0.02; T.fL.z += 0.12; T.fR.z -= 0.14; T.pR += 0.55; T.hR.set(0.12 + a * 0.05, 0.36 + 0.02 * a, 0.5 + a * 0.06); T.hL.set(-0.2, 0.52, 0.28); return 9; },
  tidy(T, u) { const a = Math.sin(u * 4.2); T.hR.set(0.16 + a * 0.12, 0.9, 0.38); T.hL.set(-0.24, 0.86, 0.26); T.cx += 0.12; T.nx += 0.14; T.cy += a * 0.07; return 12; },
  look(T, u) { T.ny += Math.sin(u * 0.8) * 0.5; T.hL.lerp(TMP.set(-0.2, 0.78, -0.12), 0.5); return 9; },
  bask(T, u) { const q = smooth(0.2, 1.1, u) * smooth(5, 4, u); T.hL.lerp(TMP.set(-0.34, 1.42, -0.02), q); T.hR.lerp(TMP.set(0.34, 1.42, -0.02), q); T.cx -= 0.14 * q; T.nx -= 0.22 * q; return 9; },
};

const BUBBLE = { baker: { hi: ['Good morning! It\u2019s all warm from the oven', 'Come in, come in! Mind the flour', 'Smell that? Cinnamon'], bye: 'See you soon!' }, keeper: { hi: ['Hello! Somebody in here would love a friend', 'Come in, they don\u2019t bite', 'Shh, the little ones just woke up'], bye: 'Bring them back to visit!' } };
export class Person {
  constructor(scene, id, M, lot, o) {
    this.id = id; this.name = o.name; this.o = o; this.lot = lot; this.b = new Body(scene, M); this.pl = { npc: 1, state: 'ground', v: V(), turn: 0, look: 0, p: V(), yaw: 0, pitch: 0, idle: 0, land: 0, atk: 0, draw: 0, eat: 0, throwT: 0, hurtT: 0, busy: 0, act: (T, t, dt) => this.gesture(T, dt) };
    // the shop's floor as places joined by clear ways, with the door at the end of the hall
    const N = this.at = {}; for (const m of lot.m.stop) N[m.n] = { x: m.x, y: m.y, z: m.z, a: m.a, act: m.act, to: [] }; for (const k of ['in', 'out']) { const m = lot.m[k][0]; N[k] = { x: m.x, y: m.y, z: m.z, a: m.a, to: [] }; } const D = lot.m.door[0]; N.door = { x: D.x, y: D.y, z: D.z, a: D.a, to: [] }; for (const [a, b] of [...lot.ways, ['hall', 'in'], ['in', 'door'], ['door', 'out']]) { N[a].to.push(b); N[b].to.push(a); }
    this.cur = o.start; this.path = []; this.p = this.pl.p; this.p.set(N[this.cur].x, N[this.cur].y, N[this.cur].z); this.yaw = N[this.cur].a; this.job = 'serve'; this.t = 3; this.u = 0; this.q = 0; this.sp = 0; this.wave = 0; this.met = 0; this.talk = 0; this.sleep = 0; this.r = rng(id.length * 77 + 5); this.fy = this.p.y; this.hand = {}; this.vis = true; this.out = 0;
  }
  way(to) { const F = { [this.cur]: 0 }, Q = [this.cur]; while (Q.length) { const k = Q.shift(); if (k === to) break; for (const n of this.at[k].to) if (!(n in F)) { F[n] = k; Q.push(n); } } const P = []; for (let k = to; k && k !== this.cur; k = F[k]) P.unshift(k); return P; }
  go(to, job, t) { if (this.path.length) return; this.path = this.way(to); this.goal = to; this.next = [job, t]; if (!this.path.length) this.arrive(); }
  arrive() { [this.job, this.t] = this.next || ['look', 4]; this.u = 0; this.q = 0; }
  // the next thing to do, by the hour and by who is here
  plan() {
    const h = G.env.hour, night = h < 5.6 || h > 21.4, o = this.o; if (night && !this.guest) { this.go(o.bed, 'sleep', 9); return; } if (this.guest && this.cur !== o.desk && this.r() < 0.75) { this.go(o.desk, 'serve', 9 + this.r() * 6); return; }
    let i = 0; do i = Math.floor(this.r() * o.day.length); while (o.day[i][0] === this.cur && o.day.length > 1); const [to, job, a] = o.day[i]; if (to === 'out' && (G.env.rain > 0.2 || h < 7 || h > 20)) { this.go(o.desk, 'serve', 6); return; } this.go(to, job, a * (0.7 + this.r() * 0.7));
  }
  greet() { this.wave = 2.2; this.talk = Math.max(this.talk, 2.2); const w = BUBBLE[this.id].hi; G.ui.say(this, w[Math.floor(this.r() * w.length)]); }
  call() { if (this.sleep) this.wake(); this.talk = 2.5; this.met = 1; } // somebody spoke to them
  wake() { const n = this.at[this.o.bed]; this.sleep = 0; this.pl.state = 'ground'; this.pl.sleeping = 0; this.p.set(n.x, n.y, n.z); this.yaw = n.a; this.fy = n.y; this.job = 'look'; this.t = 4; this.b.root.rotation.set(0, this.yaw, 0); }
  update(dt, d) {
    const pl = this.pl, P = G.pl, p = this.p, dx = P.p.x - p.x, dz = P.p.z - p.z, pd = Math.hypot(dx, dz), same = Math.abs(P.p.y - p.y) < 3; this.pd = pd; const L = this.lot, lx = (P.p.x - L.x) * Math.cos(L.a) - (P.p.z - L.z) * Math.sin(L.a), lz = (P.p.x - L.x) * Math.sin(L.a) + (P.p.z - L.z) * Math.cos(L.a), was = this.guest; this.guest = same && Math.abs(lx) < 5.2 && lz > -4.6 && lz < 5.4;
    if (this.guest && !was) { if (!(this.quiet > 0) && !this.sleep) { this.quiet = 60; this.wave = 2.4; G.ui.say(this, BUBBLE[this.id].hi[Math.floor(this.r() * 3)]); } if (this.t > 3 && this.job !== 'serve' && !this.path.length) this.t = 1.5; } this.quiet = Math.max(0, (this.quiet || 0) - dt);
    if (this.talk > 0) this.talk -= dt; const N = this.at; this.t -= dt; this.u += dt; this.q = Math.min(1, this.q + dt * 3); let want = 0, face = this.yaw;
    if (this.path.length) {
      const k = this.path[0], n = N[k], x = n.x - p.x, z = n.z - p.z, l = Math.hypot(x, z), last = this.path.length === 1, block = pd < 0.95 && same && (dx * x + dz * z) / (pd * l + 0.01) > 0.4; face = Math.atan2(x, z); this.stuck = block ? (this.stuck || 0) + dt : 0; want = (block && this.stuck < 2.5) || this.talk > 0 ? 0 : last ? clamp(l * 2.4, 0.35, 1.5) : 1.5; want *= smooth(1.5, 0.35, Math.abs(turn(face - this.yaw)));
      if (l < (last ? 0.09 : 0.32)) { this.path.shift(); this.cur = k; if (last) this.arrive(); }
      const D = L.door; if (D && Math.hypot(D.x - p.x, D.z - p.z) < 2.3 && (this.path.includes('door') || k === 'out' || k === 'in' || this.cur === 'door')) D.n = Math.max(D.n, 0.7);
    } else if (this.job === 'sleep') { if (!this.sleep) this.lie(); if (this.t < 0) { const h = G.env.hour; if (h > 5.6 && h < 21.4) { this.wake(); } else this.t = 5; } }
    else { face = N[this.cur].a; if (this.t < 0 && this.talk <= 0) this.plan(); }
    if (this.talk > 0 && !this.sleep && pd > 0.3 && this.job !== 'serve') face = Math.atan2(dx, dz); if (this.wave > 0) this.wave -= dt;
    this.sp += (want - this.sp) * (1 - Math.exp(-dt * 7)); const dy = turn(face - this.yaw), st = clamp(dy, -dt * 5, dt * 5) * (1 - Math.exp(-dt * 30)) ; if (!this.sleep) this.yaw += Math.abs(dy) < 0.01 ? dy : clamp(st + dy * (1 - Math.exp(-dt * 4)) * 0.6, -Math.abs(dy), Math.abs(dy)); pl.turn = lerp(pl.turn, clamp(dy, -1, 1) * 0.5, 1 - Math.exp(-dt * 6));
    if (this.sp > 0.02 && !this.sleep) { const n = this.path[0] && N[this.path[0]]; if (n) { const x = n.x - p.x, z = n.z - p.z, l = Math.hypot(x, z) || 1, m = Math.min(l, this.sp * dt); p.x += x / l * m; p.z += z / l * m; if (d < 70) { const g = march(p.x, p.y + 1.1, p.z, 0, -1, 0, 2.4, 0); if (g < 2.3) this.fy = p.y + 1.1 - g; } else this.fy = n.y; } } if (!this.sleep) p.y += clamp(this.fy - p.y, -dt * 4, dt * 4);
    // nobody walks through anybody
    if (!this.sleep && same && pd < 0.62 && pd > 0.01 && P.state === 'ground' && !P.van) { const k = (0.62 - pd) / pd * Math.min(1, dt * 14); P.p.x += dx * k; P.p.z += dz * k; }
    pl.v.set(Math.sin(this.yaw) * this.sp / this.b.k, 0, Math.cos(this.yaw) * this.sp / this.b.k); pl.yaw = this.yaw; pl.busy = !this.path.length || this.wave > 0 || this.holds; const see = pd < 7 && same && !this.sleep; const lk = see ? turn(Math.atan2(dx, dz) - this.yaw) : 0; pl.look = lerp(pl.look, see && Math.abs(lk) < 1.75 && (this.wave > 0 || this.talk > 0 || this.job === 'serve' || this.path.length || pd < 3) ? clamp(lk, -1, 1) : 0, 1 - Math.exp(-dt * 5));
    this.vis = d < 150; const B = this.b; B.see(this.vis); if (!this.vis) return; B.detail(d / B.k); if (!this.sleep) { B.root.position.copy(p); B.root.rotation.set(0, this.yaw, 0); } B.root.updateMatrixWorld(); this.carry(); B.pose(pl, dt, G.t + this.id.length * 3.1);
  }
  lie() { const m = this.lot.m.bed?.[0]; this.sleep = 1; if (!m) return; const f = m.a ?? 0; this.pl.state = 'ko'; this.pl.sleeping = 1; this.b.root.position.set(m.x + Math.sin(f) * 0.12, m.y + 0.02, m.z + Math.cos(f) * 0.12); this.b.root.rotation.set(0, f, 0); this.p.set(m.x, m.y, m.z); this.yaw = f; }
  carry() { const j = this.sleep ? null : this.path.length ? (this.next?.[0] === 'stock' ? 'tray' : this.next?.[0] === 'feed' ? 'feed' : null) : ITEM[this.job] ? this.job : null; this.holds = this.path.length && j; for (const k in this.hand) this.hand[k].visible = false; if (!j || this.wave > 0 && this.path.length) return; const f = ITEM[j]; let m = this.hand[f.name]; if (!m) { m = this.hand[f.name] = new THREE.Mesh(f(), this.b.mats.gear); m.castShadow = true; m.frustumCulled = false; this.b.root.add(m); } m.visible = true; const B = this.b, l = B.handL || TMP.set(0, 0.9, 0.3), r = B.grip.position; if (f === peel) { m.position.set(r.x - 0.0, r.y + 0.03, r.z - 0.2); m.rotation.set(0.05, Math.atan2(r.x - l.x, r.z - l.z) * 0.6, 0); } else if (f === tray) m.position.set(this.path.length ? 0 : l.x + 0.13, l.y + 0.06, l.z + 0.13); else m.position.set(l.x + 0.09, l.y + 0.0, l.z + 0.07); }
  gesture(T, dt) {
    void dt; if (this.sleep) { T.hL.set(-0.2, 0.3, 0.1); T.hR.set(0.2, 0.3, 0.1); T.fL.set(-0.08, 0.06, 0.52); T.fR.set(0.08, 0.06, 0.52); T.nx = 0.3; return 6; }
    let k = 0; const w = this.b.wide; T.hL.x -= w; T.hR.x += w; if (this.path.length) { if (this.holds) { both(T, 0.2, 0.84, 0.31); k = 12; } } else { const f = DO[this.job]; if (f) k = f(T, this.u); }
    if (this.talk > 0 && !this.path.length && !['serve'].includes(this.job)) { both(T, 0.24, 0.8 + 0.05 * Math.sin(this.u * 5), 0.24, 0.8); k = 10; }
    if (this.wave > 0) { const q = Math.sin(this.wave * 9); T.hR.set(0.4 + q * 0.07, 1.46, 0.1); T.eR.set(0.9, -0.5, -0.1); T.gz += q * 0.3; T.cz += 0.05; k = 12; } return k;
  }
}

export class People {
  constructor(scene) {
    const T = G.town, L = this.l = []; if (!T.bakery || !T.pets) return; for (const l of [T.bakery, T.pets]) l.door = T.doors.find((d) => d.lot === l);
    L.push(new Person(scene, 'baker', FOLK.baker, T.bakery, { name: 'Baker', start: 'counter', desk: 'counter', bed: 'nap', day: [['oven', 'bake', 9], ['dough', 'knead', 11], ['shelf', 'stock', 8], ['shelf2', 'stock', 8], ['counter', 'serve', 9], ['counter', 'tidy', 6], ['out', 'bask', 7]] }));
    L.push(new Person(scene, 'keeper', FOLK.keeper, T.pets, { name: 'Pet keeper', start: 'counter', desk: 'counter', bed: 'nap', day: [['penA', 'feed', 8], ['penB', 'feed', 8], ['loose', 'pet', 8], ['shelf', 'stock', 6], ['jars', 'tidy', 6], ['counter', 'serve', 8], ['out', 'bask', 6]] })); this.by = Object.fromEntries(L.map((q) => [q.id, q]));
  }
  update(dt) { const c = G.cam.position; for (const q of this.l) { const d = Math.hypot(q.p.x - c.x, q.p.y - c.y, q.p.z - c.z); if (d < 260 || !q.b.done) { q.update(dt, d); q.b.done = 1; } else q.b.see(false); } }
  near(p, r) { let b = null, bd = r; for (const q of this.l) { const d = Math.hypot(q.p.x - p.x, q.p.z - p.z) + Math.abs(q.p.y - p.y) * 0.8; if (d < bd) { bd = d; b = q; } } return b; }
}
void sat; void sfx;
