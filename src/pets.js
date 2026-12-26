// The little ones at the pet shop: babies of the garden's insects, small enough to sit on a shoulder. They potter about in
// their pens until somebody adopts them. After that they trot along behind, hop up when the going gets rough and dig out treats.
import { draw, setFar, MODEL } from './critters.js';
import { march } from './physics.js';
import { G, sfx, toast, emit } from './g.js';
import { ITEMS } from './items.js';
import { clamp, lerp, smooth, TAU } from './util.js';
import { THREE } from './geo.js';

// kind, size, where it lives in the shop, what the keeper asks for it, what it likes to dig up
export const PETS = [
  { id: 'dot', n: 'Dot', of: 'baby ladybug', kind: 'ladybug', s: 0.056, pen: 0, cost: { berry: 2 }, find: 'berry', digs: 'wild berries', sp: 1 },
  { id: 'pip', n: 'Pip', of: 'baby ant', kind: 'ant', s: 0.062, pen: 2, cost: { crumb: 2 }, find: 'crumb', digs: 'crumbs', sp: 1.3, tint: [0.33, 0.1, 0.034] },
  { id: 'fuzz', n: 'Fuzz', of: 'baby bee', kind: 'bee', s: 0.04, pen: 0, cost: { nectar: 1 }, find: 'nectar', digs: 'nectar', sp: 1.2, fly: 1 },
  { id: 'shelly', n: 'Shelly', of: 'baby snail', kind: 'snail', s: 0.027, pen: 1, cost: { leaf: 4 }, find: 'dew', digs: 'dew drops', sp: 0.5 },
  { id: 'button', n: 'Button', of: 'baby pillbug', kind: 'pillbug', s: 0.052, pen: 1, cost: { shroom: 2 }, find: 'stone', digs: 'pebbles', sp: 0.8 },
  { id: 'noodle', n: 'Noodle', of: 'baby caterpillar', kind: 'caterpillar', s: 0.032, pen: 2, cost: { fiber: 8 }, find: 'leaf', digs: 'leaves', sp: 0.8 },
];
const SEAT = [[-0.21, 0.36, 0.0], [0.21, 0.36, 0.0], [0, 0.86, -0.02], [0, 0.2, -0.24], [-0.16, 0.05, -0.24], [0.16, 0.05, -0.24]], A = new THREE.Vector3();
export class Pets {
  constructor() {
    this.trail = []; this.near = null; this.t = 60; const L = G.town?.pets; this.shop = L; this.l = PETS.map((d, i) => { const m = L.m.pen[d.pen], a = i * 2.1; return { d, id: d.id, kind: d.kind, scale: d.s, tint: d.tint, seed: 0.17 * i + 0.1, mode: 'shop', x: m.x + Math.cos(a) * 0.4, y: m.y, z: m.z + Math.sin(a) * 0.3, yaw: a, pitch: 0, ux: 0, uy: 1, uz: 0, hv: new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), phase: i, spd: 0, open: 0, look: 0, nod: 0, att: 0, curl: 0, pollen: 0, moving: false, air: 0, t: i, tx: null, hop: 0, up: 0, snap: 1, i }; });
  }
  mine() { return this.l.filter((q) => q.mode !== 'shop'); }
  of(id) { return this.l.find((q) => q.id === id); }
  adopt(q) { if (q.mode !== 'shop') return false; if (!G.inv.pay(q.d.cost)) return false; q.mode = 'follow'; q.tx = null; q.jump = { x: q.x, y: q.y, z: q.z, t: 0 }; sfx('friend'); G.eco.heart(q, 7); toast(`${q.d.n} the ${q.d.of} is yours now`, null, 'good'); emit('adopt', q); return true; }
  stay(q) { q.mode = 'stay'; q.home = [q.x, q.y, q.z]; q.tx = null; toast(`${q.d.n} will wait here`); sfx('tick'); }
  come(q) { q.mode = 'follow'; q.tx = null; toast(`${q.d.n} is coming along`); sfx('whistle'); }
  stroke(q) { G.eco.heart(q, 5); sfx('pop', { v: 0.4 }); q.hop = 1; q.joy = 2; emit('stroke', q); }
  floor(x, y, z) { const g = march(x, y + 1.3, z, 0, -1, 0, 4, 0); return g < 3.9 ? y + 1.3 - g : null; }
  update(dt) {
    const pl = G.pl, p = pl.p, C = G.cam.position, T = this.trail; this.near = null; this.still = pl.speed < 0.3 ? (this.still || 0) + dt : 0; let bd = 1.7;
    if (pl.state === 'ground' && !pl.van) { const e = T[0]; if (!e || Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z) > 0.35) { if (e && Math.hypot(e.x - p.x, e.z - p.z) > 6) T.length = 0; T.unshift({ x: p.x, y: p.y, z: p.z }); if (T.length > 44) T.length = 44; } }
    const ok = ['ground', 'air', 'slide', 'roll', 'sit'].includes(pl.state) && !pl.van; let n = 0, k = 0;
    for (const q of this.l) {
      q.dt = dt; const d = Math.hypot(q.x - C.x, q.y - C.y, q.z - C.z), shop = q.mode === 'shop'; if (q.mode === 'follow') { n++; this.follow(q, dt, ok, k++); if (q.hide) continue; } else { if (d > 150) continue; this.potter(q, dt, shop ? this.shop.m.pen[q.d.pen] : null); }
      if (q.joy > 0) q.joy -= dt; if (q.hop > 0) q.hop = Math.max(0, q.hop - dt * 2.4); q.phase += q.spd * dt * (0.9 / q.scale) * 0.16; q.moving = q.spd > 0.06; q.hv.set(Math.sin(q.yaw), 0, Math.cos(q.yaw)); if (d > 90) continue;
      const y = q.y, h = Math.sin(Math.PI * (1 - q.hop)) * 0.34 * (q.hop > 0 ? 1 : 0); q.y = y + h + (q.air ? 0.62 + Math.sin(G.t * 2.3 + q.seed * 9) * 0.07 : 0); const s0 = q.spd; q.spd = s0 / q.scale; q.scale = q.d.s * (q.up > 0 ? lerp(1, 0.46, q.up) : 1); setFar(false); draw(q, d, G.t, null); q.scale = q.d.s; q.spd = s0; q.y = y;
      const e = Math.hypot(q.x - p.x, q.z - p.z); if (!(q.up > 0) && e < bd && (q.mode !== 'follow' || (this.still > 0.5 && (q.x - p.x) * Math.sin(pl.yaw) + (q.z - p.z) * Math.cos(pl.yaw) > e * 0.3)) && Math.abs(q.y - p.y) < 1.4) { bd = e; this.near = q; }
    }
    if (n && ok && pl.speed > 0.6 && (this.t -= dt) < 0) { this.t = 75 + Math.random() * 60; const f = this.l.filter((q) => q.mode === 'follow'), q = f[Math.floor(Math.random() * f.length)]; q.hop = 1; G.inv.add(q.d.find, 1); toast(`${q.d.n} found something: ${ITEMS[q.d.find].n.toLowerCase()}`); sfx('pick'); emit('petfind', q); }
  }
  // wandering about in a pen, or round the spot where it was told to wait
  potter(q, dt, pen) {
    q.up = 0; q.air = q.d.fly ? 1 : 0; q.open = q.air; q.t -= dt; if (q.t < 0) { q.t = 1.5 + Math.random() * 4; if (q.tx !== null && Math.random() < 0.55) q.tx = null; else { const a = Math.random() * TAU, r = Math.sqrt(Math.random()); if (pen) { const u = Math.cos(a) * r * pen.rx, w = Math.sin(a) * r * pen.rz, c = Math.cos(this.shop.a), s = Math.sin(this.shop.a); q.tx = pen.x + u * c + w * s; q.tz = pen.z - u * s + w * c; } else { q.tx = q.home[0] + Math.cos(a) * r; q.tz = q.home[2] + Math.sin(a) * r; } } if (Math.random() < 0.18) q.hop = 1; }
    const p = G.pl.p, e = Math.hypot(p.x - q.x, p.z - q.z); let want = 0, f = null; if (q.tx !== null) { const x = q.tx - q.x, z = q.tz - q.z, l = Math.hypot(x, z); if (l < 0.07) q.tx = null; else { want = Math.min(0.75 * q.d.sp, l * 3); f = Math.atan2(x, z); } } else if (e < 4) f = Math.atan2(p.x - q.x, p.z - q.z); this.steer(q, dt, want, f, 3.2); if (pen) q.y = pen.y; else if (q.moving) { const y = this.floor(q.x, q.y, q.z); if (y !== null) q.y = y; }
  }
  steer(q, dt, want, f, tn) { if (f !== null) { const a = Math.atan2(Math.sin(f - q.yaw), Math.cos(f - q.yaw)); q.yaw += clamp(a, -dt * tn, dt * tn); want *= smooth(1.6, 0.3, Math.abs(a)); } q.spd += (want - q.spd) * (1 - Math.exp(-dt * 8)); q.x += Math.sin(q.yaw) * q.spd * dt; q.z += Math.cos(q.yaw) * q.spd * dt; }
  follow(q, dt, ok, k) {
    const pl = G.pl, p = pl.p, T = this.trail, H = pl.hero; q.hide = !!pl.van || (pl.cam.fp && q.up > 0.9); q.air = q.d.fly && q.up < 0.5 ? 1 : 0; q.open = q.air; const far = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z);
    if (!q.on && (!ok || far > 13)) { q.on = 1; q.jump = { x: q.x, y: q.y, z: q.z, t: far > 40 ? 1 : 0 }; } else if (q.on && ok && pl.speed < 4.6 && (q.down = (q.down || 0) + dt) > 1.2 && pl.state === 'ground') { q.on = 0; q.down = 0; const y = this.floor(p.x - Math.sin(pl.yaw) * 0.9, p.y, p.z - Math.cos(pl.yaw) * 0.9); q.jump = { x: q.x, y: q.y, z: q.z, t: 0, x1: p.x - Math.sin(pl.yaw + (k - 1) * 0.6) * 1.1, z1: p.z - Math.cos(pl.yaw + (k - 1) * 0.6) * 1.1, y1: y ?? p.y }; } if (q.on && !ok) q.down = 0;
    if (q.jump) q.jump.t = Math.min(1, q.jump.t + dt * 2.6); const J = q.jump, e = J ? J.t : 1, arc = Math.sin(Math.PI * e) * 0.8;
    if (q.on) { const s = SEAT[k % 6]; A.set(...s).applyMatrix4(H.chest.matrixWorld); if (!H.root.visible && !pl.cam.fp) A.set(p.x, p.y + 1.35, p.z); if (J && e < 1) { q.x = lerp(J.x, A.x, e); q.y = lerp(J.y, A.y, e) + arc; q.z = lerp(J.z, A.z, e); } else { q.jump = null; q.x = A.x; q.y = A.y; q.z = A.z; } q.up = e; q.yaw = pl.yaw; q.spd = 0; q.snap = 1; q.feet = null; return; }
    if (J && e < 1) { const x = J.x1 ?? J.x, z = J.z1 ?? J.z, y = J.y1 ?? J.y; q.x = lerp(J.x, x, e); q.z = lerp(J.z, z, e); q.y = lerp(J.y, y, e) + arc; q.up = J.x1 !== undefined ? 1 - e : 0; q.feet = null; q.snap = 1; if (J.x1 !== undefined) return; } else { q.jump = null; q.up = 0; }
    // along the footsteps of whoever it follows, so it never cuts a corner through a wall
    const back = 1.25 + k * 0.95; let acc = 0, a = p, g = T[T.length - 1] || p; for (const b of T) { const l = Math.hypot(b.x - a.x, b.z - a.z); if (acc + l >= back) { g = b; break; } acc += l; a = b; } if (Math.hypot(g.x - p.x, g.z - p.z) < 0.9) { const a = pl.yaw + Math.PI + (k % 2 ? 0.75 : -0.35) * (1 + (k >> 1)); g = { x: p.x + Math.sin(a) * (1.05 + k * 0.12), y: p.y, z: p.z + Math.cos(a) * (1.05 + k * 0.12) }; } /* beside your heels, never under them */ const x = g.x - q.x, z = g.z - q.z, l = Math.hypot(x, z), run = l > 0.5 || (q.moving && l > 0.16), fast = Math.max(1.4, pl.speed * 1.12); this.steer(q, dt, run ? Math.min(l * 3.2, fast + Math.max(0, l - 1.4) * 1.6) : 0, run ? Math.atan2(x, z) : pl.speed < 0.3 ? Math.atan2(p.x - q.x, p.z - q.z) : null, 9);
    const y = this.floor(q.x, Math.max(q.y, Math.min(g.y, q.y + 1)), q.z); if (y !== null) q.y = Math.abs(y - q.y) > 1.6 ? y : lerp(q.y, y, 1 - Math.exp(-dt * 16)); if (!run && !(q.hop > 0) && Math.random() < dt * 0.12) q.hop = 1;
  }
  save() { const L = this.mine(); return L.length ? L.map((q) => [q.id, q.mode, ...(q.home || [q.x, q.y, q.z]).map((v) => +v.toFixed(2))]) : undefined; }
  load(d) { for (const [id, mode, x, y, z] of d || []) { const q = this.of(id); if (!q) continue; q.mode = mode === 'stay' ? 'stay' : 'follow'; if (q.mode === 'stay') { q.home = [x, y, z]; q.x = x; q.y = y; q.z = z; } else { q.on = 1; q.jump = null; q.up = 1; } } }
}
void MODEL;
