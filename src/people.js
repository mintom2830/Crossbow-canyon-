// The people who live in the village. Each has a room to look after and goes about the day by themselves: they work, tidy, greet
// whoever comes in, step out for air and go to bed at night. The body, the walk and the way feet find the floor are the explorer's.
import { THREE, merge, xf, paint, cyl, tube, lathe, leafGeo, rng } from './kit.js';
import { torus } from './geo.js';
import { Hero } from './hero.js';
import * as FOLK from './folk.js';
import * as CLAN from './clan.js';
import * as CREW from './crew.js';
import { BREAD } from './bread.js';
import { mallet, berry } from './clover.js';
import { fieldWork } from './field.js';
import { Tackle, catchGeo } from './angling.js';
import { waterLevel } from './player.js';
import { HELLO } from './jobs.js';
import { VIL, STREETS, LOTS, vilY } from './vilmap.js';
import { march } from './physics.js';
import { G, emit, sfx } from './g.js';
import { clamp, lerp, smooth, TAU } from './util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
class Body extends Hero {
  constructor(scene, M) { super(scene, M); this.k = M.scale; this.root.scale.set(-M.scale, M.scale, M.scale); this.head.scale.set(...M.head); this.wide = M.arms; }
}
// things to carry
const tray = () => { const L = [paint(xf(cyl(0.27, 0.25, 0.035, 16), [0, 0, 0], [0, 0, 0], [1.15, 1, 0.8]), '#9a5f30')]; [[-0.14, 0.03], [0.02, -0.07], [0.15, 0.05], [0.0, 0.11]].forEach(([x, z], i) => L.push(xf((i % 2 ? BREAD.bun : BREAD.croissant)(), [x, 0.05, z], [0, i * 1.3, 0], 0.13))); return merge(L); };
const bowl = () => { const L = [paint(xf(new THREE.SphereGeometry(0.15, 14, 7, 0, TAU, Math.PI / 2, Math.PI / 2), [0, 0.08, 0]), '#b9733a')], r = rng(5); for (let i = 0; i < 11; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.11; L.push(paint(xf(new THREE.SphereGeometry(0.036, 6, 4), [Math.cos(a) * d, 0.075 + r() * 0.02, Math.sin(a) * d]), i % 3 ? '#e2384a' : '#8fc63a')); } return merge(L); };
const peel = () => merge([paint(xf(cyl(0.018, 0.018, 1.25, 6), [0, 0, 0.1], [Math.PI / 2, 0, 0]), '#c78a4e'), paint(xf(cyl(0.17, 0.17, 0.02, 14), [0, 0, 0.84], [0, 0, 0], [0.85, 1, 1.15]), '#d9a262'), xf(BREAD.loaf(), [0, 0.03, 0.84], [0, 0.5, 0], 0.16)]);
const maul = () => xf(mallet('#aeb4ba'), [0, -0.09, 0], [0, 0, 0], 0.62);
const iron = () => merge([paint(xf(cyl(0.015, 0.015, 0.95, 6), [0, 0, 0.12], [Math.PI / 2, 0, 0]), '#3d3a3c'), paint(xf(cyl(0.024, 0.02, 0.3, 6), [0, 0, 0.72], [Math.PI / 2, 0, 0]), '#ff8a26')]);
const tongs = () => merge([-1, 1].map((e) => paint(tube([[e * 0.022, 0, -0.14], [e * 0.012, 0, 0.1], [-e * 0.022, 0, 0.24], [-e * 0.006, 0.0, 0.32]], 0.011, 8, 5), '#45424a')));
const punnet = () => { const L = [paint(lathe([[0.01, 0], [0.13, 0], [0.18, 0.13], [0.185, 0.15], [0.165, 0.15], [0.12, 0.03], [0.01, 0.03]], 12), '#c98d42', (x, y, z) => 0.75 + 0.35 * ((Math.round(y * 60) + Math.round(Math.atan2(z, x) * 5)) % 2 ? 1 : 0)), paint(xf(torus(0.17, 0.012, 5, 16, Math.PI), [0, 0.14, 0]), '#b0752f')]; [[0, 0], [0.08, 0.03], [-0.07, 0.05], [0.02, -0.08], [-0.05, -0.05], [0.05, 0.09]].forEach(([x, z], i) => L.push(xf(berry(0), [x, 0.13 + (i % 2) * 0.03, z], [1.2, i * 1.7, 0.3], 0.052))); return merge(L); };
const hoe = () => merge([paint(xf(cyl(0.016, 0.02, 1.5, 7), [0, 0, 0.45], [Math.PI / 2, 0, 0]), '#c08a4c'), paint(xf(new THREE.BoxGeometry(0.2, 0.17, 0.02, 1, 1, 1), [0, -0.07, 1.19], [0.25, 0, 0]), '#9aa2a8')]);
const quill = () => { const F = []; for (let k = 0; k < 7; k++) { const t = k / 6, w = 0.034 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.16)); F.push(paint(xf(new THREE.SphereGeometry(1, 8, 6), [0.05 * t * t + 0.01, 0.1 + t * 0.2, -0.05 - 0.09 * t], [-0.42, 0, 0.5], [w, 0.034, 0.006]), k % 2 ? '#fffaf0' : '#efe4cf')); } return merge([...F, paint(tube([[0, -0.07, 0.035], [0.004, 0.08, -0.04], [0.06, 0.31, -0.145]], 0.0055, 8, 5), '#d9a04c')]); };
const cloth = () => { const L = []; for (const [i, c] of ['#d8453a', '#f0c04a', '#2f8f88'].entries()) L.push(paint(xf(new THREE.BoxGeometry(0.4 - i * 0.03, 0.045, 0.26 - i * 0.02, 6, 1, 4), [0, i * 0.047, 0], [0, i * 0.05, 0]), c, (x, y, z) => 0.88 + 0.12 * Math.sin(x * 40) * Math.sin(z * 36))); return merge(L); };
const mortar = () => merge([paint(lathe([[0.01, 0], [0.07, 0], [0.06, 0.03], [0.11, 0.07], [0.125, 0.15], [0.11, 0.155], [0.09, 0.08], [0.01, 0.06]], 16), '#e9e2d2'), paint(xf(cyl(0.092, 0.08, 0.012, 14), [0, 0.09, 0]), '#5fa84e')]);
const pestle = () => merge([paint(xf(cyl(0.013, 0.02, 0.24, 8), [0, 0, 0]), '#e4dac6'), paint(xf(new THREE.SphereGeometry(0.028, 8, 6), [0, -0.12, 0]), '#e4dac6')]);
const purse = () => merge([...[[0, 0, 0], [0.012, 0.022, 0.006], [-0.008, 0.044, 0], [0.006, 0.066, -0.004]].map(([x, y, z]) => paint(xf(cyl(0.05, 0.05, 0.018, 16), [x, y, z]), '#f2b52c')), paint(xf(cyl(0.05, 0.05, 0.018, 16), [0.085, 0.0, 0.03]), '#ffd05a')]);
// a jar for the shelf (sweets or herbs), and a net with a wooden needle for mending it
const jarOf = (hex) => merge([paint(lathe([[0.01, 0], [0.085, 0], [0.1, 0.02], [0.1, 0.15], [0.08, 0.18], [0.01, 0.18]], 16), hex, (x, y, z) => 0.82 + 0.26 * Math.max(0, Math.sin(Math.atan2(z, x) * 6 + Math.floor(y * 26) * 1.3))), paint(xf(cyl(0.088, 0.088, 0.035, 16), [0, 0.195, 0]), '#e2a63a'), paint(xf(new THREE.SphereGeometry(0.024, 10, 7), [0, 0.225, 0]), '#e2a63a')]);
const sweets = () => jarOf('#e0608a'), herbs = () => jarOf('#6fae5a');
const net = () => { const L = [], at = (u, v) => [(u - 0.5) * 0.52, -0.05 - 0.3 * v - 0.06 * Math.sin(Math.PI * u) * (1 - v), 0.03 * Math.sin(u * 9 + v * 4)]; for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) L.push(tube([0, 0.33, 0.66, 1].map((v) => at(Math.min(1, Math.max(0, i / 8 + s * v * 0.25)), v)), 0.005, 6, 4)); L.push(tube([0, 0.25, 0.5, 0.75, 1].map((u) => at(u, 0)), 0.011, 12, 5)); return merge([paint(merge(L), '#d8bd86'), ...[0.12, 0.5, 0.88].map((u) => paint(xf(new THREE.SphereGeometry(0.026, 9, 7), at(u, 0)), '#d8452e'))]); };
const needle = () => paint(xf(cyl(0.004, 0.013, 0.2, 6), [0, 0, 0.05], [Math.PI / 2, 0, 0]), '#b5793c');
// what is in their hands: at work, and on the way there
const ITEM = { fold: cloth, mend: [net, needle], mix: [mortar, pestle], count: purse, stock: tray, feed: bowl, bake: peel, hammer: [maul, tongs], heat: iron, pack: punnet, gather: punnet, hoe, write: quill }, BRING = { stock: tray, feed: bowl, pack: punnet, gather: punnet };

// What the hands do at each kind of work. T is the pose being built, u how long they have been at it, q eases the arms in.
const BEAT = 0.95, HIT = 0.73, Z1 = V(0, 0, 1), V1 = V(), both = (T, x, y, z, k = 1) => { T.hL.lerp(TMP.set(-x, y, z), k); T.hR.lerp(TMP.set(x, y, z), k); }, TMP = V();
const DO = {
  knead(T, u) { const a = Math.sin(u * 5.2), b = Math.cos(u * 5.2); T.hL.set(-0.1, 0.88 + a * 0.028, 0.4 + b * 0.05); T.hR.set(0.1, 0.88 - a * 0.028, 0.4 - b * 0.05); T.cx += 0.2 + a * 0.03; T.hy -= 0.02 + 0.012 * Math.abs(a); T.nx += 0.18; T.cy += b * 0.06; return 14; },
  bake(T, u) { const w = 0.5 - 0.5 * Math.cos(u * 1.5), z = w * 0.17; T.hR.set(0.08, 0.92, 0.36 + z); T.hL.set(-0.03, 0.93, 0.13 + z); T.eL.set(-1, -0.2, -0.4); T.cx += 0.06 + w * 0.14; T.hz += w * 0.04; T.nx += 0.1; return 9; },
  stock(T, u) { const w = smooth(0.3, 0.7, 0.5 - 0.5 * Math.cos(u * 2.1)), s = Math.floor(u * 2.1 / TAU) % 2 ? 1 : -1; T.hL.set(-0.13, 0.86, 0.31); T.hR.set(lerp(0.13, 0.12 + s * 0.13, w), lerp(0.93, 1.22 + s * 0.08, w), lerp(0.3, 0.42, w)); T.nx -= 0.12 * w; T.cx += 0.04; return 11; },
  serve(T, u) { T.hL.set(-0.27, 0.86 + Math.sin(u * 1.3) * 0.004, 0.31); T.hR.set(0.27, 0.86, 0.31); T.cx += 0.07; return 9; },
  feed(T, u) { const w = 0.5 - 0.5 * Math.cos(u * 2.6); T.hL.set(-0.12, 0.88, 0.25); T.eL.set(-0.9, -0.5, -0.3); T.hR.set(lerp(0.06, 0.24, w), lerp(0.98, 0.94, w) + 0.1 * Math.sin(Math.PI * w), lerp(0.27, 0.45, w)); T.cx += 0.14; T.nx += 0.2; return 12; },
  pet(T, u) { const a = Math.sin(u * 3.1); T.hy -= 0.3; T.hz -= 0.06; T.cx += 0.52; T.hp += 0.1; T.nx += 0.02; T.fL.z += 0.12; T.fR.z -= 0.14; T.pR += 0.55; T.hR.set(0.12 + a * 0.05, 0.36 + 0.02 * a, 0.5 + a * 0.06); T.hL.set(-0.2, 0.52, 0.28); return 9; },
  tidy(T, u) { const a = Math.sin(u * 4.2); T.hR.set(0.16 + a * 0.12, 0.9, 0.38); T.hL.set(-0.24, 0.86, 0.26); T.cx += 0.12; T.nx += 0.14; T.cy += a * 0.07; return 12; },
  hammer(T, u) { const p = (u * BEAT) % 1, up = p < 0.62 ? smooth(0, 0.6, p) : 1 - smooth(0.62, HIT, p); T.hR.set(lerp(0.1, 0.26, up), lerp(1.0, 1.4, up), lerp(0.37, 0.08, up)); T.eR.set(0.9, -0.2, -0.5); T.hL.set(-0.13, 0.95, 0.33); T.eL.set(-0.9, -0.4, -0.2); T.cx += 0.16 - up * 0.16; T.cy -= up * 0.24; T.nx += 0.14 + up * 0.08; T.hy -= 0.018 * (1 - up); return 26; },
  heat(T, u) { const w = 0.5 - 0.5 * Math.cos(u * 1.2), z = w * 0.14; T.hR.set(0.12, 0.8 + 0.01 * Math.sin(u * 5), 0.27 + z); T.hL.set(-0.03, 0.84, 0.13 + z); T.eL.set(-1, -0.2, -0.4); T.cx += 0.05 + w * 0.1; T.cz += 0.04 * Math.sin(u * 0.9); T.nx += 0.1; return 9; },
  write(T, u) { const a = Math.sin(u * 7) * smooth(-0.6, 0.2, Math.sin(u * 0.9)); T.hR.set(0.1 + a * 0.02 + 0.05 * Math.sin(u * 0.55), 0.86 + 0.012 * Math.abs(a), 0.34); T.hL.set(-0.17, 0.85, 0.3); T.cx += 0.17; T.nx += 0.2 - 0.26 * smooth(0.75, 0.95, Math.sin(u * 0.45)); return 11; },
  read(T, u) { T.hR.set(0.05, 1.14 + 0.01 * Math.sin(u * 2.4), 0.2); T.eR.set(0.8, -0.7, 0.1); T.hL.set(0.06, 0.92, 0.22); T.eL.set(-0.9, -0.3, 0); T.nx -= 0.16 + 0.1 * Math.sin(u * 0.7); T.ny += 0.22 * Math.sin(u * 0.9); return 9; },
  browse(T, u) { const w = smooth(0.3, 0.7, 0.5 - 0.5 * Math.cos(u * 1.7)), s = Math.floor(u * 1.7 / TAU) % 2 ? 1 : -1; T.hR.set(0.14 + s * 0.1 * w, lerp(0.92, 1.26, w), lerp(0.26, 0.4, w)); T.hL.lerp(TMP.set(-0.2, 0.84, 0.16), 0.7); T.nx -= 0.14 * w; T.ny -= s * 0.12 * w; return 10; },
  pack(T, u) { const w = 0.5 - 0.5 * Math.cos(u * 2.2); T.hL.set(-0.1, 0.84, 0.27); T.eL.set(-0.9, -0.5, -0.3); T.hR.set(lerp(0.02, 0.3, w), lerp(0.98, 0.74, w) + 0.08 * Math.sin(Math.PI * w), lerp(0.28, 0.34, w)); T.cx += 0.12 + 0.06 * w; T.cy -= 0.14 * w; T.nx += 0.16; return 11; },
  hoe(T, u) { const w = 0.5 - 0.5 * Math.cos(u * 2.7), z = lerp(0.06, -0.04, w); T.hR.set(0.14, 1.02 + 0.05 * w, 0.15 + z); T.hL.set(-0.07, 0.8 + 0.08 * w, 0.36 + z); T.eL.set(-0.9, -0.5, -0.2); T.eR.set(0.9, -0.3, -0.5); T.cx += 0.2 - 0.09 * w; T.hz -= 0.03 * w; T.nx += 0.18; T.fL.z += 0.1; T.fR.z -= 0.1; return 10; },
  gather(T, u) { const w = 0.5 - 0.5 * Math.cos(u * 2.1); T.hy -= 0.24; T.hz -= 0.05; T.cx += 0.42; T.hp += 0.1; T.nx += 0.02; T.fL.z += 0.12; T.fR.z -= 0.14; T.pR += 0.5; T.hL.set(-0.16, 0.5, 0.3); T.eL.set(-0.9, -0.3, -0.3); T.hR.set(lerp(-0.02, 0.17, w), lerp(0.66, 0.42, w) + 0.06 * Math.sin(Math.PI * w), lerp(0.34, 0.52, w)); return 9; },
  stand(T, u) { T.hL.lerp(TMP.set(-0.12, 0.84, -0.13), 0.9); T.hR.lerp(TMP.set(0.12, 0.84, -0.13), 0.9); T.eL.set(-1, -0.1, -0.4); T.eR.set(1, -0.1, -0.4); T.cx -= 0.05; T.nx -= 0.03; T.ny += 0.6 * Math.sin(u * 0.5) * smooth(1, 2.5, u); return 8; },
  look(T, u) { T.ny += Math.sin(u * 0.8) * 0.5; T.hL.lerp(TMP.set(-0.2, 0.78, -0.12), 0.5); return 9; },
  fold(T, u) { const w = 0.5 - 0.5 * Math.cos(u * 1.9), q = Math.sin(Math.PI * w); T.eL.set(-0.9, -0.9, -0.3); T.eR.set(0.9, -0.9, -0.3); T.hL.set(lerp(-0.23, -0.15, w), 0.76 + q * 0.03, 0.34); T.hR.set(lerp(0.23, 0.15, w), 0.76 + q * 0.09, 0.34); T.cx += 0.1; T.nx += 0.2; T.cy += (w - 0.5) * 0.08; return 11; },
  mend(T, u) { const w = 0.5 - 0.5 * Math.cos(u * 2.6), q = Math.sin(u * 2.6); T.hL.set(-0.2, 0.86, 0.33); T.hR.set(lerp(0.04, 0.24, w), 0.84 + 0.05 * q, lerp(0.37, 0.33, w)); T.cx += 0.1; T.nx += 0.22; T.cy += 0.03 * q; return 12; },
  mix(T, u) { const a = u * 5.4; T.hL.set(-0.09, 0.9, 0.34); T.eL.set(-0.95, -0.4, -0.2); T.hR.set(-0.01 + Math.cos(a) * 0.035, 1.14 + 0.012 * Math.sin(a * 2), 0.4 + Math.sin(a) * 0.035); T.eR.set(0.95, 0.1, -0.3); T.cx += 0.1; T.nx += 0.22; T.cy += 0.02 * Math.sin(a); return 15; },
  count(T, u) { const w = 0.5 - 0.5 * Math.cos(u * 3.2); T.hL.set(-0.12, 0.82, 0.32); T.eL.set(-0.9, -0.5, -0.2); T.eR.set(0.9, -0.9, -0.3); T.hR.set(lerp(0.02, 0.2, w), 0.86 + 0.09 * Math.sin(Math.PI * w), lerp(0.36, 0.34, w)); T.cx += 0.1; T.nx += 0.2 - 0.16 * smooth(0.6, 0.95, Math.sin(u * 0.6)); return 12; },
  fish() { return 0; },
  bask(T, u) { const q = smooth(0.2, 1.1, u) * smooth(5, 4, u); T.hL.lerp(TMP.set(-0.34, 1.42, -0.02), q); T.hR.lerp(TMP.set(0.34, 1.42, -0.02), q); T.cx -= 0.14 * q; T.nx -= 0.22 * q; return 9; },
};

export class Person {
  constructor(scene, id, M, lot, o) {
    this.id = id; this.name = o.name; this.o = o; this.lot = lot; this.b = new Body(scene, M); this.pl = { npc: 1, state: 'ground', v: V(), turn: 0, look: 0, p: V(), yaw: 0, pitch: 0, idle: 0, land: 0, atk: 0, draw: 0, eat: 0, throwT: 0, hurtT: 0, busy: 0, act: (T, t, dt) => this.gesture(T, dt) };
    // the shop's floor as places joined by clear ways, with the door at the end of the hall
    const N = this.at = {}, spot = (n, m) => (N[n] = { x: m.x, y: m.y, z: m.z, a: m.a ?? 0, act: m.act, to: [] }), D = lot.m.door?.[0]; for (const m of lot.m.stop || []) spot(m.n, m); for (const k of ['in', 'out']) spot(k, lot.m[k][0]); if (D) spot('door', D); for (const m of o.spots || []) spot(m.n, m);
    for (const [a, b] of [...(lot.ways || []), ['hall', 'in'], ...(D ? [['in', 'door'], ['door', 'out']] : [['in', 'out']]), ...(o.ways || [])]) if (N[a] && N[b]) { N[a].to.push(b); N[b].to.push(a); }
    this.cur = o.start; this.path = []; this.p = this.pl.p; this.p.set(N[this.cur].x, N[this.cur].y, N[this.cur].z); this.yaw = N[this.cur].a; this.job = 'serve'; this.t = 3; this.u = 0; this.q = 0; this.sp = 0; this.wave = 0; this.met = 0; this.talk = 0; this.sleep = 0; this.r = rng(id.length * 77 + 5); this.fy = this.p.y; this.hand = {}; this.vis = true; this.out = 0; this.scene = scene;
  }
  way(to) { const F = { [this.cur]: 0 }, Q = [this.cur]; while (Q.length) { const k = Q.shift(); if (k === to) break; for (const n of this.at[k].to) if (!(n in F)) { F[n] = k; Q.push(n); } } const P = []; for (let k = to; k && k !== this.cur; k = F[k]) P.unshift(k); return P; }
  go(to, job, t) { if (this.path.length) return; this.path = this.way(to); this.goal = to; this.next = [job, t]; if (!this.path.length) this.arrive(); }
  arrive() { [this.job, this.t] = this.next || ['look', 4]; this.u = 0; this.q = 0; }
  // the next thing to do, by the hour and by who is here
  plan() {
    const h = G.env.hour, o = this.o, night = h < 5.6 || h > (o.late || 21.4), wait = o.wait || 'serve'; if (night && !this.guest) { this.go(o.bed, 'sleep', 9); return; } if (this.guest && this.cur !== o.desk && (this.due || this.r() < 0.75)) { this.due = 0; this.go(o.desk, wait, 9 + this.r() * 6); return; }
    if (o.round) { this.k = ((this.k ?? -1) + 1) % o.round.length; this.go(...o.round[this.k]); return; }
    let i = 0; do i = Math.floor(this.r() * o.day.length); while (o.day[i][0] === this.cur && o.day.length > 1); const [to, job, a] = o.day[i]; if ((to === 'out' || /^row/.test(to)) && (G.env.rain > 0.2 || h < 7 || h > 20)) { this.go(o.desk, wait, 6); return; } this.go(to, job, a * (0.7 + this.r() * 0.7));
  }
  greet() { this.wave = 2.2; this.talk = Math.max(this.talk, 2.2); const w = HELLO[this.id]; G.ui.say(this, w[Math.floor(this.r() * w.length)]); }
  call() { if (this.sleep) this.wake(); this.talk = 2.5; const U = G.act.used, k = 'met ' + this.id; if (!U[k]) { U[k] = 1e9; emit('met', this.id); } } // somebody spoke to them
  wake() { const n = this.at[this.o.bed]; this.sleep = 0; this.pl.state = 'ground'; this.pl.sleeping = 0; this.p.set(n.x, n.y, n.z); this.yaw = n.a; this.fy = n.y; this.job = 'look'; this.t = 4; this.b.root.rotation.set(0, this.yaw, 0); }
  update(dt, d) {
    const pl = this.pl, P = G.pl, p = this.p, dx = P.p.x - p.x, dz = P.p.z - p.z, pd = Math.hypot(dx, dz), same = Math.abs(P.p.y - p.y) < 3; this.pd = pd; const L = this.lot, lx = (P.p.x - L.x) * Math.cos(L.a) - (P.p.z - L.z) * Math.sin(L.a), lz = (P.p.x - L.x) * Math.sin(L.a) + (P.p.z - L.z) * Math.cos(L.a), was = this.guest, o = this.o; this.guest = same && !o.roam && Math.abs(lx) < L.hw - 0.4 && lz > -L.hd + 0.2 && lz < L.hd + (o.open ? 1.8 : 0.3);
    { const hail = same && !this.sleep && (this.guest || pd < (o.roam ? 5 : 3.6)); if (hail && !this.hailed && !(this.quiet > 0)) { this.quiet = 60; this.greet(); if (this.guest) this.talk = 0; } this.hailed = hail; } if (this.guest && !was) this.due = 1; if (!this.guest || (this.cur === o.desk && !this.path.length)) this.due = 0; if (this.due && !this.path.length && !this.sleep) this.t = Math.min(this.t, 1.2); /* somebody is waiting: finish up and come */ this.quiet = Math.max(0, (this.quiet || 0) - dt);
    if (this.talk > 0) this.talk -= dt; const N = this.at; this.t -= dt; this.u += dt; this.q = Math.min(1, this.q + dt * 3); let want = 0, face = this.yaw;
    if (this.path.length) {
      const k = this.path[0], n = N[k], x = n.x - p.x, z = n.z - p.z, l = Math.hypot(x, z), last = this.path.length === 1, block = pd < 0.95 && same && (dx * x + dz * z) / (pd * l + 0.01) > 0.4; face = Math.atan2(x, z); this.stuck = block ? (this.stuck || 0) + dt : 0; want = (block && this.stuck < 2.5) || this.talk > 0 ? 0 : last ? clamp(l * 2.4, 0.35, 1.5) : 1.5; want *= smooth(1.5, 0.35, Math.abs(turn(face - this.yaw)));
      if (l < (last ? 0.09 : 0.32)) { this.path.shift(); this.cur = k; if (last) this.arrive(); else if (this.due && this.goal !== o.desk) { this.due = 0; this.path = []; this.go(o.desk, o.wait || 'serve', 9 + this.r() * 6); } }
      const D = L.door; if (D && Math.hypot(D.x - p.x, D.z - p.z) < 2.3 && (this.path.includes('door') || k === 'out' || k === 'in' || this.cur === 'door')) D.n = Math.max(D.n, 0.7);
    } else if (this.job === 'sleep') { if (!this.sleep) this.lie(); if (this.t < 0) { const h = G.env.hour; if (h > 5.6 && h < 21.4) { this.wake(); } else this.t = 5; } }
    else { face = N[this.cur].a; if (this.t < 0 && this.talk <= 0) this.plan(); }
    if (this.talk > 0 && !this.sleep && pd > 0.3 && this.job !== 'serve') face = Math.atan2(dx, dz); if (this.wave > 0) this.wave -= dt;
    this.sp += (want - this.sp) * (1 - Math.exp(-dt * 7)); const dy = turn(face - this.yaw), st = clamp(dy, -dt * 5, dt * 5) * (1 - Math.exp(-dt * 30)) ; if (!this.sleep) this.yaw += Math.abs(dy) < 0.01 ? dy : clamp(st + dy * (1 - Math.exp(-dt * 4)) * 0.6, -Math.abs(dy), Math.abs(dy)); pl.turn = lerp(pl.turn, clamp(dy, -1, 1) * 0.5, 1 - Math.exp(-dt * 6));
    if (this.sp > 0.02 && !this.sleep) { const n = this.path[0] && N[this.path[0]]; if (n) { const x = n.x - p.x, z = n.z - p.z, l = Math.hypot(x, z) || 1, m = Math.min(l, this.sp * dt); p.x += x / l * m; p.z += z / l * m; if (d < 70) { const g = march(p.x, p.y + 1.1, p.z, 0, -1, 0, 2.4, 0); if (g < 2.3) this.fy = p.y + 1.1 - g; } else this.fy = p.y = p.y + (n.y - p.y) * m / l; } } if (!this.sleep) p.y += clamp(this.fy - p.y, -dt * 4, dt * 4);
    // nobody walks through anybody
    if (!this.sleep && same && pd < 0.62 && pd > 0.01 && P.state === 'ground' && !P.van) { const k = (0.62 - pd) / pd * Math.min(1, dt * 14); P.p.x += dx * k; P.p.z += dz * k; }
    pl.v.set(Math.sin(this.yaw) * this.sp / this.b.k, 0, Math.cos(this.yaw) * this.sp / this.b.k); pl.yaw = this.yaw; pl.busy = !this.path.length || this.wave > 0 || this.holds; const see = pd < 7 && same && !this.sleep; const lk = see ? turn(Math.atan2(dx, dz) - this.yaw) : 0; pl.look = lerp(pl.look, see && Math.abs(lk) < 1.75 && (this.wave > 0 || this.talk > 0 || this.job === 'serve' || this.path.length || pd < 3) ? clamp(lk, -1, 1) : 0, 1 - Math.exp(-dt * 5));
    { const x = p.x - L.x, z = p.z - L.z, c = Math.cos(L.a), n = Math.sin(L.a), inn = Math.abs(x * c - z * n) < L.hw && Math.abs(x * n + z * c) < L.hd - 0.3; this.vis = d < (inn ? (this.o.open ? 60 : 27) : 125); } /* behind walls, a person is drawn no further off than the room is */ const B = this.b; B.see(this.vis); if (!this.vis) return; B.detail(d / B.k); if (!this.sleep) { B.root.position.copy(p); B.root.rotation.set(0, this.yaw, 0); } B.root.updateMatrixWorld(); this.carry(); this.angle(dt); B.pose(pl, dt, G.t + this.id.length * 3.1); if (d < 45 && !this.path.length && !this.sleep) this.work(d);
  }
  lie() { const m = this.lot.m.bed?.[0]; this.sleep = 1; if (!m) return; const f = m.a ?? 0; this.pl.state = 'ko'; this.pl.sleeping = 1; this.b.root.position.set(m.x + Math.sin(f) * 0.12, m.y + 0.02, m.z + Math.cos(f) * 0.12); this.b.root.rotation.set(0, f, 0); this.p.set(m.x, m.y, m.z); this.yaw = f; }
  // sparks, chips of soil and the sounds that go with the work
  work(d) {
    const p = this.p, s = Math.sin(this.yaw), c = Math.cos(this.yaw), v = 1 - d / 45, fx = (f, y, o) => G.fx.emit(p.x + s * f, p.y + y, p.z + c * f, o), at = (rate, k) => { const q = (this.u * rate) % 1, hit = this.lq < k && q >= k; this.lq = q; return hit; };
    if (this.job === 'hammer') { if (at(BEAT, HIT) && this.wave <= 0) { fx(0.95, 1.28, { n: 9, color: '#ffb23c', size: 0.07, speed: 2.6, up: 2.4, g: 9, life: 0.45, spread: 0.1, glow: 1 }); sfx('clack', { v: 0.55 * v, x: p.x, y: p.y + 1, z: p.z }); } }
    else if (this.job === 'heat') { if (at(1.6, 0.5)) fx(1.5, 1.1, { n: 2, color: '#ff8a2c', size: 0.07, speed: 0.5, up: 1.6, g: -0.6, life: 0.8, spread: 0.5, glow: 1 }); }
    else if (this.job === 'hoe') { if (at(2.7 / TAU, 0.98)) { fx(1.0, 0.35, { n: 5, color: '#6b4128', size: 0.09, speed: 0.8, up: 1.5, g: 8, life: 0.5, spread: 0.2 }); sfx('dig', { v: 0.14 * v, x: p.x, y: p.y, z: p.z }); } }
    else if (this.job === 'gather') { if (at(2.1 / TAU, 0.5)) sfx('rustle', { v: 0.12 * v, x: p.x, y: p.y, z: p.z }); }
  }
  carry() {
    const go = this.path.length, j = this.sleep ? null : go ? (BRING[this.next?.[0]] && this.o.jar) || BRING[this.next?.[0]] : (this.job === 'stock' && this.o.jar) || ITEM[this.job]; this.holds = go && !!j; for (const k in this.hand) this.hand[k].visible = false; if (!j || (this.wave > 0 && (go || this.job !== 'write'))) return;
    const B = this.b, l = B.handL || TMP.set(-0.1, 0.9, 0.3), r = B.grip.position; for (const f of Array.isArray(j) ? j : [j]) {
      let m = this.hand[f.name]; if (!m) { m = this.hand[f.name] = new THREE.Mesh(f(), this.b.mats.gear); m.castShadow = true; m.frustumCulled = false; this.b.root.add(m); } m.visible = true; m.rotation.set(0, 0, 0);
      if (f === peel || f === iron) { m.position.set(r.x, r.y + 0.03, r.z - (f === peel ? 0.2 : 0)); m.rotation.set(0.05, Math.atan2(r.x - l.x, r.z - l.z) * 0.6, 0); } else if (f === sweets || f === herbs) m.position.set(go ? 0 : l.x + 0.12, l.y - 0.02, l.z + (go ? 0.02 : 0.1)); else if (f === net) m.position.set((l.x + r.x) / 2, l.y + 0.04, l.z + 0.05); else if (f === needle) { m.position.set(r.x - 0.02, r.y, r.z + 0.02); m.rotation.set(0.2, -0.7, 0); } else if (f === tray) m.position.set(go ? 0 : l.x + 0.13, l.y + 0.06, l.z + 0.13); else if (f === punnet) m.position.set(go ? 0 : l.x + 0.1, l.y - (go ? 0.05 : 0.02), l.z + (go ? 0.03 : 0.08)); else if (f === hoe) { m.position.copy(r); m.quaternion.setFromUnitVectors(Z1, V1.copy(l).sub(r).normalize()); }
      else if (f === maul) { const p = (this.u * BEAT) % 1, up = p < 0.62 ? smooth(0, 0.6, p) : 1 - smooth(0.62, HIT, p); m.position.copy(r); m.rotation.set(lerp(1.5, -0.5, up), 0, 0); } else if (f === tongs) { m.position.set(l.x, l.y + 0.02, l.z); m.rotation.set(0.05, 0.42, 0); } else if (f === cloth) m.position.set((l.x + r.x) / 2, Math.min(l.y, r.y) + 0.0, (l.z + r.z) / 2 + 0.04); else if (f === mortar) m.position.set(l.x + 0.08, l.y + 0.0, l.z + 0.05); else if (f === pestle) { m.position.set(r.x, r.y - 0.04, r.z + 0.02); m.rotation.set(0.15, 0, 0.1); } else if (f === purse) m.position.set(l.x + 0.07, l.y + 0.03, l.z + 0.04); else if (f === quill) m.position.set(r.x - 0.012, r.y + 0.012, r.z + 0.055); else m.position.set(l.x + 0.09, l.y, l.z + 0.07);
    }
  }
  // a day at the water: out with the float, a long look at it, up with a minnow and into the bucket
  angle(dt) {
    const on = this.job === 'fish' && !this.path.length && !this.sleep && this.wave <= 0 && this.talk <= 0, B = this.b, pl = this.pl; if (!on) { if (this.tk?.on) { this.tk.show(false); this.tk.on = 0; this.fishy.visible = false; B.hold(null); pl.fish = null; } return; }
    if (!this.tk) { this.tk = new Tackle(this.scene, B.mats.kit); this.fishy = new THREE.Mesh(catchGeo('minnow', 12), B.mats.kit); this.fishy.scale.setScalar(0.17); this.fishy.visible = false; this.scene.add(this.fishy); } if (!this.tk.on) { this.tk.on = 1; B.hold('rod'); }
    const T = this.tk, n = this.at[this.cur], s = Math.sin(n.a), c = Math.cos(n.a), x = n.x + s * 3.6, z = n.z + c * 3.6, y = waterLevel(x, n.y, z), u = this.u % 16, F = (pl.fish = pl.fish || { k: 2, q: 0 }), m = B.models.rod, E = this.fl = this.fl || V(); void dt; this.fishy.visible = false;
    if (u < 1) { F.k = 1; F.q = u; const q = smooth(0.45, 1, u); E.set(n.x + s * lerp(1.2, 3.6, q), lerp(n.y + 1.6, y, q) + Math.sin(Math.PI * q) * 0.8, n.z + c * lerp(1.2, 3.6, q)); T.set(m, E, 0.1); }
    else if (u < 12.6) { const b = u > 12 ? 1 : 0; F.k = 2; F.q = b ? 0.5 + 0.5 * Math.sin(u * 30) : 0; E.set(x, y + 0.03 * Math.sin(this.u * 2.2) - b * 0.2, z); T.set(m, E, b ? 0.02 : 0.45, 0.05 * Math.sin(this.u * 2.2)); }
    else { const q = Math.min(1, (u - 12.6) / 1.1); F.k = 3; F.q = q; E.set(lerp(x, n.x + s * 0.7, q), lerp(y, n.y + 1.5, q) + Math.sin(Math.PI * q) * 0.7, lerp(z, n.z + c * 0.7, q)); T.set(m, E, 0.02); const f = this.fishy; f.visible = u < 15.2; f.position.set(E.x, E.y - 0.34, E.z); f.rotation.set(0, n.a + Math.PI / 2, -1.3 + 0.45 * Math.sin(u * 24) * (1.2 - q * 0.8)); if (this.was < 12.6 && this.pd < 30) sfx('splash', { v: 0.12, x, y, z }); } this.was = u;
  }
  gesture(T, dt) {
    void dt; if (this.sleep) { T.hL.set(-0.2, 0.3, 0.1); T.hR.set(0.2, 0.3, 0.1); T.fL.set(-0.08, 0.06, 0.52); T.fR.set(0.08, 0.06, 0.52); T.nx = 0.3; return 6; }
    let k = 0; const w = this.b.wide; T.hL.x -= w; T.hR.x += w; if (this.path.length) { if (this.holds) { both(T, 0.2, 0.84, 0.31); k = 12; } } else { const f = DO[this.job]; if (f) k = f(T, this.u); }
    if (this.talk > 0 && !this.path.length && !['serve', 'write', 'mix', 'count'].includes(this.job)) { both(T, 0.24, 0.8 + 0.05 * Math.sin(this.u * 5), 0.24, 0.8); k = 10; }
    if (this.wave > 0 && this.o.salute) { T.hR.set(0.19, 1.45, 0.16); T.eR.set(0.95, -0.1, 0.1); T.hL.lerp(TMP.set(-0.24, 0.78, 0.02), 0.9); T.cx -= 0.05; T.ny *= 0.5; return 13; } if (this.wave > 0) { const q = Math.sin(this.wave * 9); T.hR.set(0.4 + q * 0.07, 1.46, 0.1); T.eR.set(0.9, -0.5, -0.1); T.gz += q * 0.3; T.cz += 0.05; k = 12; } return k;
  }
}

// The guard's round: in at the gate, down the High Street, over the bridge, once about the fountain, and back again.
function patrol(home) {
  const spots = [], ways = [], put = (n, u, v, a, act) => { const x = VIL.x + u, z = VIL.z + v, y = vilY(x, z), d = march(x, y + 3.6, z, 0, -1, 0, 7, 0); spots.push({ n, x, y: d < 6.8 ? y + 3.6 - d : y, z, a, act }); if (spots.length > 1) ways.push([spots[spots.length - 2].n, n]); }, S = STREETS[0].p.filter(([, v]) => v > -111 && v < -16);
  S.forEach(([u, v], i) => { if (i % 3 && i < S.length - 1) return; const q = S[Math.max(0, i - 1)], w = S[Math.min(S.length - 1, i + 1)]; put('g' + i, u, v, Math.atan2(q[0] - w[0], q[1] - w[1])); }); const last = spots[spots.length - 1].n; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * TAU; put('r' + i, Math.cos(a) * 14.3, Math.sin(a) * 14.3, Math.atan2(Math.cos(a), Math.sin(a))); } ways.push(['r9', 'r0']);
  const o = home.m.out[0], near = (x, z) => spots.reduce((b, q) => (Math.hypot(q.x - x, q.z - z) < Math.hypot(b.x - x, b.z - z) ? q : b)).n; ways.push(['out', near(o.x, o.z)]); const mid = near(VIL.x + 3.2, VIL.z - 50.2), first = spots[0].n;
  return { spots, ways, start: near(VIL.x + 6, VIL.z - 78), round: [[first, 'stand', 11], [mid, 'look', 6], [last, 'stand', 4], ['r3', 'stand', 7], ['r5', 'look', 5], ['r7', 'stand', 7], ['r0', 'look', 4], [mid, 'look', 5]] };
}
export class People {
  constructor(scene) {
    const T = G.town, L = this.l = [], homes = LOTS.filter((l) => !l.gone && l.m?.bed && l.m.door && !l.open), spare = (u, v) => { homes.sort((a, b) => Math.hypot(a.u - u, a.v - v) - Math.hypot(b.u - u, b.v - v)); return homes.shift(); };
    // somebody whose workplace could not be built (the player got there first) keeps to a cottage near the square instead
    const add = (id, M, lot, o) => { if (!lot) { lot = spare(0, -10); o = { name: o.name, start: 'in', desk: 'in', bed: 'in', wait: 'look', day: [['in', 'look', 9], ['out', 'bask', 9]] }; } if (!lot) return; lot.door = T.doors.find((d) => d.lot === lot); L.push(new Person(scene, id, M, lot, o)); };
    add('baker', FOLK.baker, T.bakery, { name: 'Baker', start: 'counter', desk: 'counter', bed: 'nap', day: [['oven', 'bake', 9], ['dough', 'knead', 11], ['shelf', 'stock', 8], ['shelf2', 'stock', 8], ['counter', 'serve', 9], ['counter', 'tidy', 6], ['out', 'bask', 7]] });
    add('keeper', FOLK.keeper, T.pets, { name: 'Pet keeper', start: 'counter', desk: 'counter', bed: 'nap', day: [['penA', 'feed', 8], ['penB', 'feed', 8], ['loose', 'pet', 8], ['shelf', 'stock', 6], ['jars', 'tidy', 6], ['counter', 'serve', 8], ['out', 'bask', 6]] });
    add('smith', CLAN.smith, T.smith, { name: 'Blacksmith', start: 'anvil', desk: 'counter', bed: 'nap', open: 1, day: [['anvil', 'hammer', 14], ['anvil', 'hammer', 14], ['forge', 'heat', 9], ['rack', 'browse', 7], ['counter', 'serve', 8], ['out', 'bask', 6]] });
    const F = T.farm?.id === LOTS.length - 1 ? fieldWork() : { spots: [], ways: [], day: [] }; add('farmer', CLAN.farmer, T.farm, { name: 'Farmer', start: 'counter', desk: 'counter', bed: 'nap', spots: F.spots, ways: F.ways, day: [['crates', 'pack', 9], ['jam', 'browse', 8], ['counter', 'serve', 8], ['out', 'bask', 6], ...F.day] });
    add('mayor', CLAN.mayor, T.quest, { name: 'Mayor', start: 'desk', desk: 'desk', bed: 'nap', day: [['desk', 'write', 14], ['desk', 'write', 12], ['books', 'browse', 8], ['board', 'read', 8], ['left', 'look', 5], ['out', 'bask', 8]] });
    add('merchant', CREW.merchant, T.store, { name: 'Merchant', jar: sweets, start: 'counter', desk: 'counter', bed: 'nap', day: [['cloth', 'stock', 9], ['jars', 'stock', 9], ['table', 'fold', 10], ['goods', 'pack', 8], ['counter', 'count', 9], ['counter', 'serve', 9], ['out', 'bask', 7]] });
    add('doctor', CREW.doctor, T.clinic, { name: 'Village doctor', jar: herbs, start: 'counter', desk: 'counter', bed: 'nap', day: [['counter', 'mix', 12], ['shelf', 'stock', 8], ['cotA', 'tidy', 7], ['cotB', 'tidy', 7], ['tea', 'stand', 6], ['counter', 'write', 9], ['out', 'bask', 7]] });
    add('fisher', CREW.fisher, T.fish, { name: 'Fisherman', start: 'fish', desk: 'counter', bed: 'nap', day: [['fish', 'fish', 26], ['fish', 'fish', 26], ['counter', 'serve', 8], ['tank', 'feed', 7], ['rods', 'browse', 7], ['mend', 'mend', 12]] });
    const post = spare(16, -98); if (post) { const R = patrol(post); add('guard', CLAN.guard, post, { name: 'Village guard', roam: 1, salute: 1, late: 23.4, desk: 'out', wait: 'stand', bed: 'in', ...R }); } this.by = Object.fromEntries(L.map((q) => [q.id, q]));
  }
  update(dt) { const c = G.cam.position; for (const q of this.l) { const d = Math.hypot(q.p.x - c.x, q.p.y - c.y, q.p.z - c.z); if (d < 260 || !q.b.done) { q.update(dt, d); q.b.done = 1; } else q.b.see(false); } }
  near(p, r) { let b = null, bd = r; for (const q of this.l) { const d = Math.hypot(q.p.x - p.x, q.p.z - p.z) + Math.abs(q.p.y - p.y) * 0.8; if (d < bd) { bd = d; b = q; } } return b; }
}
