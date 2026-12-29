// Passers-by: looks, names, path finding, and what shoppers do with their time.
import * as THREE from 'three';
import { Avatar } from './avatar.js';
import { SKINS, clamp } from './peoplekit.js';
import { makeLook } from './catalog.js';

const pick = (r, a) => a[(r() * a.length) | 0];
const F = ['Mina', 'Suri', 'Ava', 'Noor', 'Lina', 'Tess', 'Yuna', 'Bea', 'Imani', 'Cleo', 'Rosa', 'Hana', 'Ivy', 'Zuri', 'Mei', 'Anya', 'Lola', 'Priyanka', 'Freya', 'Dalia'], M = ['Theo', 'Kai', 'Omar', 'Jude', 'Niko', 'Rafi', 'Milo', 'Ezra', 'Dev', 'Jonah', 'Hugo', 'Tariq', 'Leo', 'Min-jun', 'Sol', 'Andre', 'Felix', 'Ravi'];
export const nameOf = (r, fem) => pick(r, fem ? F : M);
export const HANDLES = ['thriftwitch', 'velvetmoth', 'sundayknits', 'oldtagsnewme', 'pocketfullofpins', 'moss.and.denim', 'grandmascardi', 'hemlinehana', 'bowsonly', 'lintroller.leo', 'cherryzip', 'corduroy.kai', 'frillseeker', 'theo.finds', 'cloudcollar', 'rackrunner', 'buttonsbybea', 'softgothsuri', 'fluff.dept', 'tuckedin.tess'];
export function randomLook(r, fem) {
  const skin = pick(r, SKINS), dark = SKINS.indexOf(skin) > 3, hair = fem ? pick(r, ['long01', 'long01', 'bob01', 'bob02', 'ponytail01', 'braid01', 'short03', dark ? 'afro01' : 'short04']) : pick(r, ['short01', 'short02', 'short04', 'short01', dark ? 'afro01' : 'short02']);
  const hc = r() < 0.16 ? pick(r, ['#cf7d8c', '#9a7fc0', '#8e1330', '#ece0c8']) : dark ? pick(r, ['#17120f', '#17120f', '#2e1d15']) : pick(r, ['#17120f', '#2e1d15', '#5a3320', '#7d3520', '#b07f45', '#d9b878']);
  return { build: fem ? pick(r, ['f', 'fs', 'fc']) : pick(r, ['m', 'ms', 'mc']), skin, tex: fem ? pick(r, ['f1', 'f2']) : pick(r, ['m1', 'm2']), hair, hairColor: hc, eyes: pick(r, dark ? ['#5b3417', '#7a6030'] : ['#5b3417', '#7a6030', '#4e7a4a', '#4d7fa8']), brow: fem ? pick(r, [6, 10]) : pick(r, [1, 2]), lash: fem ? 2 : 1, lip: fem ? pick(r, ['#c25668', '#d98a90', '#b9705c', '#b81525', '#8a2445']) : null, blush: fem ? pick(r, ['#e0708a', '#e88a6a']) : null, liner: fem && r() < 0.6 ? 1 : 0, shadow: fem && r() < 0.35 ? pick(r, ['#c9748a', '#8a6a58', '#c79a4a']) : null, freckles: r() < 0.2 ? 1 : 0, stubble: !fem && r() < 0.45 ? 0.6 : 0, face: { smile: 0.35 + r() * 0.35, [pick(r, ['noseWide', 'noseSmall', 'lipsFull', 'cheekbones', 'cheeksFull', 'jawSlim'])]: r() * 0.6 } };
}

/** walkable grid with A* */
export class Nav {
  constructor(room, boxes, r = 0.3) {
    this.s = 0.25; this.x0 = room.x0; this.z0 = room.z0; this.w = Math.ceil((room.x1 - room.x0) / this.s); this.h = Math.ceil((room.z1 - room.z0) / this.s); this.g = new Uint8Array(this.w * this.h);
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) { const x = this.x0 + (i + 0.5) * this.s, z = this.z0 + (j + 0.5) * this.s; if (x < room.x0 + r || x > room.x1 - r || z < room.z0 + r || z > room.z1 - r || boxes.some((b) => x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r)) this.g[j * this.w + i] = 1; }
  }
  cell(x, z) { let i = clamp(Math.floor((x - this.x0) / this.s), 0, this.w - 1), j = clamp(Math.floor((z - this.z0) / this.s), 0, this.h - 1); if (!this.g[j * this.w + i]) return j * this.w + i; for (let r = 1; r < 9; r++) { let best = -1, bd = 1e9; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= this.w || J >= this.h || this.g[J * this.w + I]) continue; const d = a * a + b * b; if (d < bd) { bd = d; best = J * this.w + I; } } if (best >= 0) return best; } return -1; }
  free(x, z) { const i = Math.floor((x - this.x0) / this.s), j = Math.floor((z - this.z0) / this.s); return i >= 0 && j >= 0 && i < this.w && j < this.h && !this.g[j * this.w + i]; }
  path(ax, az, bx, bz) {
    const a = this.cell(ax, az), b = this.cell(bx, bz), W = this.w; if (a < 0 || b < 0) return []; const N = W * this.h, G = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), bxi = b % W, byi = (b / W) | 0, hq = [], hf = []; G[a] = 0;
    const push = (n, f) => { let i = hq.length; hq.push(n); hf.push(f); while (i) { const p = (i - 1) >> 1; if (hf[p] <= f) break; hq[i] = hq[p]; hf[i] = hf[p]; i = p; } hq[i] = n; hf[i] = f; }, pop = () => { const r = hq[0], n = hq.pop(), f = hf.pop(), L = hq.length; if (L) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= L) break; if (c + 1 < L && hf[c + 1] < hf[c]) c++; if (hf[c] >= f) break; hq[i] = hq[c]; hf[i] = hf[c]; i = c; } hq[i] = n; hf[i] = f; } return r; }; push(a, 0);
    while (hq.length) { const n = pop(); if (n === b) break; if (done[n]) continue; done[n] = 1; const x = n % W, y = (n / W) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= this.h) continue; const m = Y * W + X; if (this.g[m] || done[m] || (dx && dy && (this.g[y * W + X] || this.g[Y * W + x]))) continue; const c = G[n] + (dx && dy ? 1.414 : 1); if (c < G[m]) { G[m] = c; from[m] = n; push(m, c + Math.hypot(X - bxi, Y - byi)); } } }
    if (from[b] < 0 && a !== b) return []; const P = []; for (let n = b; n !== a && n >= 0; n = from[n]) P.push([this.x0 + ((n % W) + 0.5) * this.s, this.z0 + (((n / W) | 0) + 0.5) * this.s]); P.reverse();
    // pull the string tight
    const out = []; let px = ax, pz = az, i = 0; const clear = (x0, z0, x1, z1) => { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 0.1); for (let q = 1; q < n; q++) if (!this.free(x0 + ((x1 - x0) * q) / n, z0 + ((z1 - z0) * q) / n)) return false; return true; };
    while (i < P.length) { let j = i; while (j + 1 < P.length && clear(px, pz, P[j + 1][0], P[j + 1][1])) j++; out.push(P[j]); [px, pz] = P[j]; i = j + 1; } return out;
  }
}

const turnTo = (o, yaw, k) => { let d = yaw - o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); o.rotation.y += d * k; return Math.abs(d); };
/** anyone who can follow a path */
export class Walker {
  constructor(av) { this.av = av; this.path = []; this.face = null; this.speed = 1.15; }
  get x() { return this.av.group.position.x; } get z() { return this.av.group.position.z; }
  go(nav, x, z, face, then) { this.path = nav.path(this.x, this.z, x, z); this.face = face ?? null; this.then = then; return this.path.length > 0; }
  stop() { this.path = []; this.then = null; }
  move(dt, others) {
    const g = this.av.group, p = this.path[0]; let v = 0;
    if (p) { const dx = p[0] - g.position.x, dz = p[1] - g.position.z, d = Math.hypot(dx, dz), last = this.path.length === 1; const off = turnTo(g, Math.atan2(dx, dz), 1 - Math.exp(-dt * 7)); v = this.speed * clamp(1.25 - off) * (last ? clamp(d * 2.2, 0.3, 1) : 1); for (const o of others || []) { const ox = o[0] - g.position.x, oz = o[1] - g.position.z, od = Math.hypot(ox, oz); if (od < 0.75 && ox * dx + oz * dz > 0) { v *= 0.2; const s = 0.5 * dt; g.position.x += (-oz / od) * s; g.position.z += (ox / od) * s; } }
      const st = Math.min(d, v * dt); g.position.x += Math.sin(g.rotation.y) * st * 0.35 + (dx / (d || 1)) * st * 0.65; g.position.z += Math.cos(g.rotation.y) * st * 0.35 + (dz / (d || 1)) * st * 0.65; if (d < (last ? 0.07 : 0.22)) { this.path.shift(); if (!this.path.length && this.then) { const f = this.then; this.then = null; f(); } } }
    else if (this.face !== null) turnTo(g, this.face, 1 - Math.exp(-dt * 6));
    this.av.v += (v - this.av.v) * (1 - Math.exp(-dt * 9)); if (this.av.v < 0.03) this.av.v = 0; return v;
  }
}

const LINES = { idle: ['Ooh, this colour.', 'Is this real wool?', 'Look at that glass roof!', 'My rent or this coat…', 'So soft!', 'I had one just like this.', 'Payday can’t come soon enough.', 'The bows. The BOWS.', 'One more rail, then I’m done.', 'Do I need it? Yes.'], hi: ['Hi! Love your look.', 'Cute outfit!', 'Hey! Found anything good?', 'Oh, I like your style.'], fluffy: ['That fluff is unreal!', 'Can I pet your coat?'], cute: ['Your outfit is adorable!', 'Okay, the frills are everything.'], goth: ['All black. Iconic.'], own: ['Wait, did you MAKE that?', 'Who designed that? It’s so good.'], bump: ['Oops, sorry!', 'Oh! After you.'] };
export class Shopper extends Walker {
  constructor(game, r, fem) { const look = randomLook(r, fem); super(new Avatar(look, { fine: false, big: false, sim: true })); this.game = game; this.r = r; this.name = nameOf(r, fem); this.items = makeLook(r, fem, game.place.stock.collection); this.av.setOutfit(this.items.map((i) => i.spec)); this.wait = 1 + r() * 6; this.talkT = 5 + r() * 12; this.reach = 0; this.speed = 0.85 + r() * 0.35; }
  /** follows the player to the other storey, turning up at a rail there */
  changeFloor() { const P = this.game.place, L = P.spots.filter((q) => q.type === 'rail'), s = L[(this.r() * L.length) | 0], g = this.av.group; this.stop(); this.spot = null; this.av.hands = {}; this.reach = 0; g.position.set(s.x, P.floor, s.z); g.rotation.y = Math.atan2(s.at[0] - s.x, s.at[2] - s.z); this.av.fresh = true; this.av.v = 0; this.wait = 1 + this.r() * 7; }
  plan() {
    const P = this.game.place, r = this.r, s = pick(r, P.spots.filter((q) => ['rail', 'mirror', 'shelf', 'goods', 'doll'].includes(q.type) && (q.type !== 'rail' || q.rail !== this.game.busyRail))); if (!s) return; const back = s.x2 != null && r() < 0.5, x = back ? s.x2 : s.x, z = back ? s.z2 : s.z, len = s.type === 'rail' ? s.rail.len * 0.36 * (r() * 2 - 1) : 0, sideways = s.type === 'rail' && Math.abs(s.rail.group.rotation.y) > 1; const tx = x + (sideways ? 0 : len), tz = z + (sideways ? len : 0);
    this.spot = null; this.go(P.nav, tx, tz, Math.atan2(s.at[0] + (sideways ? 0 : len) - tx, s.at[2] + (sideways ? len : 0) - tz), () => { this.spot = s; this.wait = 6 + r() * 10; this.at = len; this.av.setPose(s.type === 'mirror' ? pick(r, ['hip', 'peace', 'coat']) : pick(r, ['easy', 'easy', 'hip', 'pockets'])); }); if (!this.path.length) this.wait = 1; }
  update(dt, others) {
    const g = this.game, pl = g.player; this.move(dt, others); this.talkT -= dt;
    if (!this.path.length) { this.wait -= dt; if (this.wait < 0) this.plan(); }
    // rummaging: a hand on the hangers
    const rail = this.spot?.type === 'rail' && !this.path.length ? this.spot.rail : null; if (rail && rail !== g.busyRail) { this.reach = Math.min(1, this.reach + dt * 2); this.rt = (this.rt || 0) - dt; if (this.rt < 0) { this.rt = 1.2 + this.r() * 2.4; this.hx = this.at + (this.r() - 0.5) * 0.4; const side = this.r() < 0.5 ? -1 : 1; for (const s of rail.slots) if (Math.abs(s.x - this.hx) < 0.22) s.v += side * 0.55; rail.live = 2.5; } const hp = (this.hp ||= new THREE.Vector3()); (this.ht ||= new THREE.Vector3()).set(this.hx || this.at, rail.y - 0.12 + Math.sin(this.av.t * 2) * 0.02, 0.06); rail.group.localToWorld(this.ht); if (!this.av.hands.R) { hp.copy(this.ht); this.av.hands.R = { p: hp, w: 0, curl: 0.8 }; } hp.lerp(this.ht, 1 - Math.exp(-dt * 6)); this.av.hands.R.w = this.reach; } else if (this.av.hands.R) { this.reach = Math.max(0, this.reach - dt * 3); this.av.hands.R.w = this.reach; if (!this.reach) this.av.hands = {}; }
    const dx = pl.x - this.x, dz = pl.z - this.z, d = Math.hypot(dx, dz); let look = null;
    if (d < 2.6) { let a = Math.atan2(dx, dz) - this.av.group.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) < 1.5) look = [a, 0]; if (d < 1.9 && this.talkT < 0 && g.mode === 'walk') { this.talkT = 25 + this.r() * 25; g.say(this, this.line()); if (d < 1.6 && Math.abs(a) < 1.2 && !this.path.length) this.av.setPose('wave'), setTimeout(() => this.av.setPose('easy'), 1700); } } else if (this.talkT < 0) { this.talkT = 20 + this.r() * 30; if (d < 5) g.say(this, pick(this.r, LINES.idle)); }
    const far = d > 7; this.skip = !this.skip; if (far && this.skip) { this.acc = (this.acc || 0) + dt; return; } this.av.update(dt + (this.acc || 0), { look, sim: d < 6, wind: null }); this.acc = 0;
  }
  line() { const w = this.game.wearing(), r = this.r; if (w.some((i) => i.made) && r() < 0.7) return pick(r, LINES.own); if (w.some((i) => i.spec.fur)) return pick(r, LINES.fluffy); if (w.some((i) => i.spec.lace || i.spec.bow)) return pick(r, LINES.cute); if (w.filter((i) => ['#17151a', '#1d1c1e', '#1b1919'].includes(i.spec.colors?.[0])).length > 2) return LINES.goth[0]; return pick(r, LINES.hi); }
}
export { pick, turnTo };
