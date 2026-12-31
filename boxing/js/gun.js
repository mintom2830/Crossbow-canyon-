// Gun fight: two men, a dark dockside yard, hard cover. First to two rounds. No rendering in here, so it also runs headless.
import { Boxer, TICK } from './combat.js';
import { GUNS } from './gundata.js';
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, ang = a => Math.atan2(Math.sin(a), Math.cos(a));
export const YARD = { x: 10.2, z: 7.1 };
/** hard cover, as boxes standing on the ground: x z = centre, w along x, d along z, h height */
export const COVER = [
  { k: 'container', x: -1.1, z: -4.25, w: 6.06, d: 2.44, h: 2.59, c: 0 }, { k: 'container', x: 1.5, z: 4.35, w: 6.06, d: 2.44, h: 2.59, c: 1 },
  { k: 'barrier', x: -5.3, z: -.7, w: .62, d: 2.3, h: 1.09 }, { k: 'barrier', x: 5.3, z: .7, w: .62, d: 2.3, h: 1.09 }, { k: 'barrier', x: -2.5, z: 1.55, w: .62, d: 2.3, h: 1.09 }, { k: 'barrier', x: 2.6, z: -1.55, w: .62, d: 2.3, h: 1.09 },
  { k: 'crate', x: 0, z: 0, w: 1.25, d: 1.25, h: 1.25 }, { k: 'crate', x: -6.7, z: 3.9, w: 1.25, d: 1.25, h: 1.25 }, { k: 'crate', x: 6.9, z: -3.9, w: 1.25, d: 1.25, h: 1.25 }, { k: 'crate', x: -7.96, z: 4.1, w: 1.2, d: 1.2, h: 2.4, two: 1 }, { k: 'crate', x: 8.16, z: -4.1, w: 1.2, d: 1.2, h: 2.4, two: 1 },
  { k: 'drums', x: -6.4, z: -4.4, w: 1.24, d: .62, h: 1.09 }, { k: 'drums', x: 6.6, z: 4.4, w: 1.24, d: .62, h: 1.09 },
];
const BOX = COVER.map(c => ({ x0: c.x - c.w / 2, x1: c.x + c.w / 2, z0: c.z - c.d / 2, z1: c.z + c.d / 2, h: c.h }));
/** distance along a ray to the first solid thing: cover, ground or the yard wall */
export function rayWorld(o, d, max = 40, pad = 0) {
  let best = max, n = null, id = -1; const hit = (t, nx, ny, nz, i) => { if (t > 1e-4 && t < best) { best = t; n = [nx, ny, nz]; id = i; } };
  BOX.forEach((b, i) => { let a = -1e9, c = 1e9, ax = 0; const lo = [b.x0 - pad, -1, b.z0 - pad], hi = [b.x1 + pad, b.h + pad, b.z1 + pad]; for (let k = 0; k < 3; k++) { if (Math.abs(d[k]) < 1e-9) { if (o[k] < lo[k] || o[k] > hi[k]) return; continue; } let t0 = (lo[k] - o[k]) / d[k], t1 = (hi[k] - o[k]) / d[k]; if (t0 > t1) [t0, t1] = [t1, t0]; if (t0 > a) { a = t0; ax = k; } c = Math.min(c, t1); } if (a < c && a > 0) hit(a, ax === 0 ? -Math.sign(d[0]) : 0, ax === 1 ? -Math.sign(d[1]) : 0, ax === 2 ? -Math.sign(d[2]) : 0, i); });
  if (d[1] < 0) hit(-o[1] / d[1], 0, 1, 0, 100); for (const [k, m] of [[0, YARD.x + .55], [2, YARD.z + .55]]) if (Math.abs(d[k]) > 1e-9) { const s = Math.sign(d[k]), t = (s * m - o[k]) / d[k]; if (o[1] + d[1] * t < 5.2) hit(t, k ? 0 : -s, 0, k ? -s : 0, 101); }
  return { t: best, n, id };
}
export class Shooter extends Boxer {
  constructor(spec, idx) { super(spec, idx); this.gun = GUNS[spec.gun] || GUNS.pistol; this.tall = (spec.cm || 183) / 183; this.armour = this.gear.vest ? .22 : 0; this.wins = 0; this.fresh(); }
  fresh() { const i = this.idx; this.hp = 100; this.x = i ? 8.9 : -8.9; this.z = i ? .8 : -.8; this.vx = this.vz = this.kx = this.kz = 0; this.yaw = this.face = i ? -Math.PI / 2 : Math.PI / 2; this.pitch = 0; this.ammo = this.gun.mag; this.rl = 0; this.cd = 0; this.crouch = 0; this.aim = 0; this.heat = 0; this.flinch = 0; this.focus = 0; this.down = false; this.shotT = 9; this.hits = []; this.speed = 0; }
  get dir() { const c = Math.cos(this.pitch); return [Math.sin(this.yaw) * c, Math.sin(this.pitch), Math.cos(this.yaw) * c]; }
  get eyeY() { return lerp(1.66, .92, this.crouch) * this.tall; }
  /** where the shot leaves from: just in front of the right shoulder */
  get muzzle() { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return [this.x - c * .16 + s * .30, this.eyeY - .12, this.z + s * .16 + c * .30]; }
  /** body parts as upright capsules */
  get parts() { const k = this.crouch, h = this.tall; return [['head', lerp(1.62, .86, k) * h, lerp(1.72, .93, k) * h, .12], ['torso', lerp(.95, .30, k) * h, lerp(1.42, .64, k) * h, .215], ['legs', .10, lerp(.86, .28, k) * h, .185]]; }
}
/** nearest crossing of a ray with an upright capsule */
function capsule(o, d, x, z, y0, y1, r) {
  const ox = o[0] - x, oz = o[2] - z, a = d[0] * d[0] + d[2] * d[2]; let b = Infinity; const ball = y => { const oy = o[1] - y, B = ox * d[0] + oy * d[1] + oz * d[2], C = ox * ox + oy * oy + oz * oz - r * r, D = B * B - C; if (D >= 0) { const t = -B - Math.sqrt(D); if (t > 0 && t < b) b = t; } };
  if (a > 1e-9) { const B = ox * d[0] + oz * d[2], C = ox * ox + oz * oz - r * r, D = B * B - a * C; if (D >= 0) { const t = (-B - Math.sqrt(D)) / a, y = o[1] + d[1] * t; if (t > 0 && y >= y0 && y <= y1) b = t; } } ball(y0); ball(y1); return b;
}
/** what the sights are resting on: a point on cover, the ground or the other man */
export function aimPoint(o, d, foe) { const w = rayWorld(o, d, 60); let t = w.t, on = false; if (foe && !foe.down) for (const [, y0, y1, r] of foe.parts) { const c = capsule(o, d, foe.x, foe.z, y0, y1, r); if (c < t) { t = c; on = true; } } return { at: o.map((v, k) => v + d[k] * t), t, on }; }
/** keep a sphere out of the cover and inside the fence */
export function solid(a, r) { for (const b of BOX) { if (a.y > b.h + r) continue; const x0 = b.x0 - r, x1 = b.x1 + r, z0 = b.z0 - r, z1 = b.z1 + r; if (a.x <= x0 || a.x >= x1 || a.z <= z0 || a.z >= z1) continue; const e = [[a.x - x0, 'x', x0], [x1 - a.x, 'x', x1], [a.z - z0, 'z', z0], [z1 - a.z, 'z', z1], [b.h + r - a.y, 'y', b.h + r]].sort((p, q) => p[0] - q[0])[0]; a[e[1]] = e[2]; } const X = YARD.x + .5 - r, Z = YARD.z + .5 - r; a.x = clamp(a.x, -X, X); a.z = clamp(a.z, -Z, Z); }
export class GunFight {
  constructor(a, b, opt = {}) {
    this.mode = 'gun'; this.f = [new Shooter(a, 0), new Shooter(b, 1)]; this.rounds = 3; this.need = 2; this.roundLen = opt.roundLen ?? 90; this.rnd = opt.rng ?? Math.random; this.round = 1; this.time = this.roundLen; this.phase = 'ready'; this.pt = 0; this.events = []; this.now = 0; this.kdOut = true;
    this.log = []; this.rs = this.newStats(); this.result = null; this.downInfo = null; this.manual = opt.manual ?? [true, false]; this.totals = null;
  }
  newStats() { return { thrown: [0, 0], landed: [0, 0], dmg: [0, 0], kd: [0, 0], power: [0, 0] }; }
  emit(type, o = {}) { this.events.push({ type, ...o }); }
  face() {}
  get dist() { const [a, b] = this.f; return Math.hypot(a.x - b.x, a.z - b.z); }
  sees(m, o, up = false) { const y = up ? 1.66 * m.tall : m.eyeY; return [o.eyeY - .02, lerp(1.2, .5, o.crouch)].some(ty => { const p = [m.x, y - .08, m.z], v = [o.x - m.x, ty - p[1], o.z - m.z], l = Math.hypot(...v), d = v.map(k => k / l); return rayWorld(p, d, l).t >= l - .05; }); }
  step(I, dt = TICK) {
    this.now += dt; this.pt += dt; const live = this.phase === 'fight'; if (live) this.time -= dt;
    for (const i of [0, 1]) if (!this.f[i].down) this.control(this.f[i], this.f[1 - i], live ? I[i] || {} : { yaw: this.f[i].yaw, pitch: this.f[i].pitch }, dt, live);
    if (this.phase === 'ready' && this.pt > 1.5) { this.phase = 'fight'; this.emit('box'); }
    if (this.phase === 'down' && this.pt > 1.5) { this.downInfo = null; this.over1(this.lastWin); }
    if (live && this.phase === 'fight' && this.time <= 0) { const [a, b] = this.f, w = Math.abs(a.hp - b.hp) < .5 ? (a.total.dmg >= b.total.dmg ? 0 : 1) : a.hp > b.hp ? 0 : 1; this.f[w].wins++; this.over1(w, true); }
  }
  over1(w, time) { this.rs.time = !!time; this.log.push(this.rs); if (this.f[w].wins >= this.need) { this.phase = 'over'; this.pt = 0; this.result = { winner: w, how: time ? 'Time up' : 'KO', cut: !time, gun: true, round: this.round, time: this.roundLen - Math.max(0, this.time) }; this.emit('over', this.result); } else { this.phase = 'roundEnd'; this.pt = 0; this.emit('roundEnd', { round: this.round, winner: w, time }); } }
  nextRound() { for (const f of this.f) f.fresh(); this.round++; this.time = this.roundLen; this.rs = this.newStats(); this.phase = 'ready'; this.pt = 0; this.downInfo = null; this.events.length = 0; this.emit('ready', { round: this.round }); }
  control(m, o, I, dt, live) {
    m.cd = Math.max(0, m.cd - dt); m.heat = Math.max(0, m.heat - dt * 2.6); m.flinch = Math.max(0, m.flinch - dt); m.focus = Math.max(0, m.focus - dt); m.shotT += dt; m.sinceHit += dt; const G = m.gun, k = r => 1 - Math.exp(-dt * r);
    if (I.yaw !== undefined) m.yaw = I.yaw; if (I.pitch !== undefined) m.pitch = clamp(I.pitch, -1.2, 1.2); m.face = m.yaw; m.crouch += ((I.crouch ? 1 : 0) - m.crouch) * k(9); m.aim += ((I.aim && !m.rl ? 1 : 0) - m.aim) * k(11);
    // ---- legs
    let wx = I.wx || 0, wz = I.wz || 0; const l = Math.hypot(wx, wz); if (l > 1) { wx /= l; wz /= l; } const back = l > .05 ? Math.max(0, -(wx * Math.sin(m.yaw) + wz * Math.cos(m.yaw))) : 0; let sp = lerp(I.run && !I.aim ? 4.5 : 3.2, 1.35, m.crouch) * (1 - .45 * m.aim) * (1 - .22 * back) * (.9 + .1 * m.spd) * (m.flinch > 0 ? .6 : 1) * (1 - .25 * Math.max(m.inj.leg[0], m.inj.leg[1])); m.running = I.run && !I.aim && l > .3 && m.crouch < .3 && back < .2 && !m.rl;
    m.vx += (wx * sp - m.vx) * k(9); m.vz += (wz * sp - m.vz) * k(9); m.kx *= Math.exp(-dt * 7); m.kz *= Math.exp(-dt * 7); m.x += (m.vx + m.kx) * dt; m.z += (m.vz + m.kz) * dt; const R = .34;
    for (const b of BOX) { const cx = clamp(m.x, b.x0, b.x1), cz = clamp(m.z, b.z0, b.z1), dx = m.x - cx, dz = m.z - cz, d = Math.hypot(dx, dz); if (d >= R) continue; if (d > 1e-5) { m.x = cx + dx / d * R; m.z = cz + dz / d * R; } else { const e = [[m.x - b.x0, -1, 0], [b.x1 - m.x, 1, 0], [m.z - b.z0, 0, -1], [b.z1 - m.z, 0, 1]].sort((p, q) => p[0] - q[0])[0]; m.x += e[1] * (e[0] + R); m.z += e[2] * (e[0] + R); } }
    m.x = clamp(m.x, -YARD.x, YARD.x); m.z = clamp(m.z, -YARD.z, YARD.z); const dx = m.x - o.x, dz = m.z - o.z, d = Math.hypot(dx, dz); if (d < .6 && d > 1e-4) { m.x += dx / d * (.6 - d); m.z += dz / d * (.6 - d); } m.speed = Math.hypot(m.vx, m.vz);
    if (!live) return;
    // ---- hands
    if (I.special && m.adr >= 100) { m.adr = 0; m.focus = 1.5; this.emit('focus', { who: m.idx }); }
    if (m.rl > 0) { m.rl -= dt * (.85 + .15 * m.spd); if (m.rl <= 0) { m.rl = 0; m.ammo = G.mag; this.emit('loaded', { who: m.idx }); } } else if (I.reload && m.ammo < G.mag || m.ammo <= 0 && m.cd <= 0) { m.rl = G.reload; this.emit('reload', { who: m.idx, id: G.id }); }
    const want = I.fire && (G.auto || !m.held || I.tap); m.held = !!I.fire; if (want) m.want = .14; else m.want = Math.max(0, (m.want || 0) - dt); if (m.want > 0 && m.cd <= 0 && !m.rl && m.ammo > 0 && !m.running) { m.want = 0; this.fire(m, o, I); }
  }
  fire(m, o, I) {
    const G = m.gun, r = this.rnd, i = m.idx; m.ammo--; m.cd = G.rate; m.shotT = 0; this.rs.thrown[i]++; m.total.thrown++; const p = m.muzzle; let d = m.dir; if (I.at) { const v = [I.at[0] - p[0], I.at[1] - p[1], I.at[2] - p[2]], l = Math.hypot(...v); if (l > .7) d = v.map(k => k / l); }
    const sp = (G.spread * (1 - .62 * m.aim) + .020 * clamp(m.speed / 3.2) * (1 - .4 * m.aim) + m.heat * .010 + (m.flinch > 0 ? .03 : 0)) * (m.focus > 0 ? .25 : 1) * (1 - .25 * m.crouch), a = r() * 6.283, q = Math.sqrt(r()) * sp, sx = Math.cos(a) * q, sy = Math.sin(a) * q, h = Math.hypot(d[0], d[2]) || 1, rx = d[2] / h, rz = -d[0] / h; d = [d[0] + rx * sx, d[1] + sy, d[2] + rz * sx]; const L = Math.hypot(...d); d = d.map(k => k / L); m.heat = Math.min(3, m.heat + (G.auto ? .55 : .9));
    const w = rayWorld(p, d); let t = w.t, z = null; if (!o.down) for (const [n, y0, y1, rad] of o.parts) { const c = capsule(p, d, o.x, o.z, y0, y1, rad); if (c < t) { t = c; z = n; } } const at = p.map((v, k) => v + d[k] * t); this.emit('shot', { who: i, from: p, to: at, dir: d, hit: z, n: w.n, id: z ? -1 : w.id, gun: G.id });
    if (!z) { const near = capsule(p, d, o.x, o.z, o.eyeY - .5, o.eyeY + .1, .65); if (near < w.t) { o.flinch = Math.max(o.flinch, .06); this.emit('near', { who: o.idx }); } return; }
    const far = clamp(1.12 - t * .022, .7, 1); let dmg = G.dmg * (z === 'head' ? 2.1 : z === 'legs' ? .62 : 1) * far * (.92 + r() * .16) * (.7 + .3 * m.pow) / (.7 + .3 * o.chin) * (z === 'torso' ? 1 - o.armour : 1); dmg = Math.min(dmg, o.hp); o.hp -= dmg; o.sinceHit = 0; o.flinch = .22; o.kx += d[0] * .8; o.kz += d[2] * .8; const was = o.inj.sl.length; if (z === 'legs') o.inj.leg[0] = clamp(o.inj.leg[0] + .22);
    m.total.landed++; m.total.dmg += dmg; this.rs.landed[i]++; this.rs.dmg[i] += dmg; if (z === 'head') { this.rs.power[i]++; m.total.power++; } m.adr = clamp(m.adr + dmg * .9, 0, 100); o.adr = clamp(o.adr + dmg * .6, 0, 100);
    this.emit('hit', { who: i, gun: true, zone: z, dmg, at, dir: d, name: 'shot', side: 1, body: z !== 'head' }); if (o.hp <= .01) this.knockdown(m, o, z, at, d);
  }
  knockdown(m, o, z, at, d) { o.hp = 0; o.kds++; o.down = true; o.crouch = Math.min(o.crouch, .5); this.rs.kd[m.idx]++; m.wins++; this.lastWin = m.idx; this.phase = 'down'; this.pt = 0; this.downInfo = { who: o.idx, gone: true, out: false, t: 0, count: 0, meter: 0, risen: false, wake: 0 }; this.emit('knockdown', { who: o.idx, name: 'shot', gun: true, zone: z, side: 1, body: z !== 'head', gone: true, last: m.wins >= this.need, at, dir: d }); }
}

// ---------------------------------------------------------------- opponent brain
const C = .5, NX = Math.floor(YARD.x * 2 / C) + 1, NZ = Math.floor(YARD.z * 2 / C) + 1, px = i => -YARD.x + i * C, pz = j => -YARD.z + j * C, free = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) free[j * NX + i] = BOX.every(b => Math.hypot(px(i) - clamp(px(i), b.x0, b.x1), pz(j) - clamp(pz(j), b.z0, b.z1)) > .40) ? 1 : 0;
const cell = (x, z) => { let i = Math.round((x + YARD.x) / C), j = Math.round((z + YARD.z) / C); i = clamp(i, 0, NX - 1); j = clamp(j, 0, NZ - 1); if (free[j * NX + i]) return j * NX + i; let b = j * NX + i, bd = 1e9; for (let q = -3; q <= 3; q++) for (let p = -3; p <= 3; p++) { const a = i + p, c = j + q; if (a < 0 || c < 0 || a >= NX || c >= NZ || !free[c * NX + a]) continue; const d = p * p + q * q; if (d < bd) { bd = d; b = c * NX + a; } } return b; };
/** shortest way round the cover: breadth-first over half-metre cells, then pulled tight */
export function route(ax, az, bx, bz) {
  const s = cell(ax, az), g = cell(bx, bz), from = new Int32Array(NX * NZ).fill(-1), D = new Float32Array(NX * NZ).fill(1e9), Q = [[], [], []]; D[g] = 0; from[g] = g; let open = [g]; while (open.length) { const nx = []; open.sort((p, q) => D[p] - D[q]); for (const c of open) { const i = c % NX, j = (c - i) / NX; for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = i + p, b = j + q; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const n = b * NX + a; if (!free[n] || p && q && (!free[j * NX + a] || !free[b * NX + i])) continue; const w = D[c] + (p && q ? 1.414 : 1); if (w < D[n] - 1e-4) { D[n] = w; from[n] = c; nx.push(n); } } } open = [...new Set(nx)]; if (D[s] < 1e9 && open.every(c => D[c] > D[s])) break; }
  const P = []; let c = s, n = 0; if (D[s] > 1e8) return [[bx, bz]]; while (c !== g && n++ < 400) { c = from[c]; P.push([px(c % NX), pz(Math.floor(c / NX))]); } return P.length ? P : [[bx, bz]];
}
const clear = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(l / .2); for (let i = 1; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n); for (const b of BOX) if (Math.hypot(x - clamp(x, b.x0, b.x1), z - clamp(z, b.z0, b.z1)) < .36) return false; } return true; };
/** standing places next to cover */
const SPOTS = BOX.flatMap(b => { const g = .55, o = [], low = b.h < 1.4, nx = b.x1 - b.x0 > 3 ? [.08, .35, .65, .92] : [.5], nz = b.z1 - b.z0 > 2 ? [.12, .5, .88] : [.5]; for (const t of nx) for (const z of [b.z0 - g, b.z1 + g]) o.push({ x: lerp(b.x0, b.x1, t), z, low }); for (const t of nz) for (const x of [b.x0 - g, b.x1 + g]) o.push({ x, z: lerp(b.z0, b.z1, t), low }); return o; }).filter(s => Math.abs(s.x) < YARD.x && Math.abs(s.z) < YARD.z && BOX.every(b => Math.hypot(s.x - clamp(s.x, b.x0, b.x1), s.z - clamp(s.z, b.z0, b.z1)) > .38));
export const GSKILL = { voss: { err: .24, react: .95, push: .35, burst: 2, cover: .35, lead: .3, pause: 1.9 }, cruz: { err: .195, react: .80, push: .85, burst: 3, cover: .30, lead: .5, pause: 1.5 }, mensah: { err: .185, react: .72, push: .30, burst: 5, cover: .60, lead: .6, pause: 1.5 }, dragan: { err: .155, react: .70, push: .55, burst: 2, cover: .50, lead: .7, pause: 1.35 }, cole: { err: .180, react: .55, push: .60, burst: 5, cover: .60, lead: .9, pause: 1.35 } };
export class GunBrain {
  constructor(style, rng = Math.random) { this.s = { err: .08, react: .45, push: .5, burst: 3, cover: .5, lead: .6, pause: 1.4, ...style }; this.r = rng; this.reset(); }
  reset() { this.path = []; this.goalT = 0; this.see = 0; this.blindT = 9; this.ex = this.r() - .5; this.ey = 0; this.vx = this.vy = 0; this.shots = 0; this.rest = .8 + this.r() * 1.2; this.last = null; this.up = 0; this.str = 1; this.strT = 0; this.duck = 0; }
  pick(m, o, F) {
    const s = this.s, r = this.r, hurt = m.hp < 38, want = hurt ? 9 : lerp(8.5, 4.2, s.push); let b = null, bs = -1e9; for (const c of SPOTS) { const d = Math.hypot(c.x - o.x, c.z - o.z), w = Math.hypot(c.x - m.x, c.z - m.z); if (w > 9 || d < 2.4) continue; const v = [o.x - c.x, .6, o.z - c.z], l = Math.hypot(...v), low = rayWorld([c.x, .6, c.z], [v[0] / l, 0, v[2] / l], l).t < l - .1, up = rayWorld([c.x, 1.55, c.z], [v[0] / l, 0, v[2] / l], l).t >= l - .1; const q = -Math.abs(d - want) * .55 - w * .22 + (low ? 2.2 * (.6 + s.cover) : 0) + (low && up ? 1.6 : 0) + (hurt && low && !up ? 1.5 : 0) + r() * 2.6; if (q > bs) { bs = q; b = c; } } return b || { x: -m.x * .5, z: -m.z * .5 };
  }
  think(m, o, F, dt) {
    const s = this.s, r = this.r, I = {}, k = q => 1 - Math.exp(-dt * q); if (F.phase !== 'fight') { this.goalT = 0; return { yaw: m.yaw, pitch: m.pitch }; }
    const vis = F.sees(m, o, true); if (vis) { this.see += dt; this.blindT = 0; this.last = [o.x, o.z]; } else { this.see = 0; this.blindT += dt; if (o.shotT < .1 || !this.last) this.last = [o.x + (r() - .5) * 2, o.z + (r() - .5) * 2]; }
    // ---- where to be
    this.goalT -= dt; if (m.sinceHit < dt * 1.5 && r() < .30 + (m.hp < 45 ? .4 : 0)) this.goalT = Math.min(this.goalT, .1); if (this.goalT <= 0 || !vis && this.blindT > 3.5 && this.goalT > 1) { const g = !vis && this.blindT > 2.5 && r() < .75 ? { x: this.last[0] + (r() - .5) * 3, z: this.last[1] + (r() - .5) * 3 } : this.pick(m, o, F); this.goal = g; this.path = route(m.x, m.z, g.x, g.z); this.goalT = (2.6 + r() * 3.2) * (1.35 - s.push * .5) + this.path.length * .13; if (this.blindT > 2.5) this.blindT = 0; }
    while (this.path.length > 1 && clear(m.x, m.z, this.path[1][0], this.path[1][1])) this.path.shift(); let moving = false; if (this.path.length) { const [gx, gz] = this.path[0], dx = gx - m.x, dz = gz - m.z, d = Math.hypot(dx, dz); if (d < .22) this.path.shift(); else { I.wx = dx / d; I.wz = dz / d; moving = true; } }
    // ---- where to look: smooth pursuit with a wandering error that settles the longer he can see you
    const T = this.last || [o.x, o.z], lead = vis ? s.lead * .10 : 0, tx = T[0] + o.vx * lead, tz = T[1] + o.vz * lead, d = Math.hypot(tx - m.x, tz - m.z), P = m.muzzle, ty = vis ? lerp(o.eyeY - .32, .55, o.crouch * .4) : 1.2; const set = 1.15 - .55 * clamp((this.see - s.react) / 1.4) + (o.speed > 2 ? .35 : 0) + (m.speed > 1.5 ? .30 : 0) + (m.flinch > 0 ? .8 : 0); this.vx += (-this.ex * 9 - this.vx * 3.2) * dt + (r() - .5) * 9 * Math.sqrt(dt); this.vy += (-this.ey * 9 - this.vy * 3.2) * dt + (r() - .5) * 9 * Math.sqrt(dt); this.ex += this.vx * dt; this.ey += this.vy * dt;
    const run = moving && !vis && this.path.length > 4, look = run ? Math.atan2(I.wx, I.wz) : Math.atan2(tx - m.x, tz - m.z) + Math.asin(clamp(.16 / Math.max(d, .5))) + this.ex * s.err * set, dy = ang(look - m.yaw), turn = (vis ? 6.5 : 4.5) * dt; I.yaw = m.yaw + clamp(dy * k(13), -turn, turn); I.pitch = m.pitch + (Math.atan2(ty - P[1], d) + this.ey * s.err * .7 * set - m.pitch) * k(10); I.run = run && r() < .98; I.aim = vis && d > 4;
    // ---- shoot in bursts, sit down behind cover between them
    this.rest -= dt; if (vis && this.see > s.react && this.rest <= 0 && Math.abs(dy) < .09 + .3 / Math.max(d, 1) && !m.rl) { I.fire = m.cd <= 0; I.tap = true; if (I.fire && ++this.shots >= s.burst + Math.floor(r() * 2)) { this.shots = 0; this.rest = s.pause * (.55 + r() * .9); if (!moving && r() < s.cover) this.duck = this.rest * .9; } else if (I.fire && !m.gun.auto) this.rest = .07 + r() * .20; }
    this.duck = Math.max(0, this.duck - dt); if (!moving && (this.duck > 0 || m.rl > .25 || m.hp < 30 && this.rest > .4)) I.crouch = true; if (!moving && vis && !I.crouch) { if ((this.strT -= dt) < 0) { this.strT = .5 + r() * .9; this.str = r() < .4 ? 0 : r() < .5 ? 1 : -1; } I.wx = Math.cos(m.yaw) * this.str * .7; I.wz = -Math.sin(m.yaw) * this.str * .7; }
    if (m.ammo <= m.gun.mag * .25 && !vis) I.reload = true; if (m.adr >= 100 && vis) I.special = true; return I;
  }
}
