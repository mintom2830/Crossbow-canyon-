// Bodies: movement, knock-downs, carrying a wobbly stack, swinging tools, riding.
import * as T from 'three';
import { AXES, BATS, MOUNTS, MUT, ZL } from './data.js';
import { height, HALF, pathX, PLOTS, PLOT, STALL, plotW } from './land.js';
import { villager, Anim, batGeo } from './chars.js';
import { axeGeo, axeMat, Glow } from './axes.js';
import { animal, getAnimal, hasAnimal } from './animals.js';
import { fruitGeo } from './flora.js';
import { solid, mutMat } from './mats.js';
const unseen = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); // still casts a shadow
import { R, clamp, damp, dampA, lerp, smooth, wrapA } from './util.js';
import { play } from './audio.js';
import { ROCKS, LIFT } from './village.js';
import { XSTALL, XTREE } from './xmas.js';
import { SHOPS, STAND, BOARD, MUTB } from './market.js';
import { WARMER, TICKET, ODDS } from './nest.js';
import { PAD, SHOULDER, COACH, SIGNZ } from './gym.js';
export class Actor {
  constructor(scene, look, name, plot, m = 0) { this.m = m; this.press = -1; this.scene = scene; this.name = name; this.plot = plot; this.x = 0; this.z = 0; this.y = 0; this.vx = this.vz = this.vy = 0; this.yaw = Math.PI; this.root = new T.Group(); this.tilt = new T.Group(); this.root.add(this.tilt); scene.add(this.root); this.stack = []; this.swing = this.bonk = -1; this.stun = 0; this.safe = 0; this.trapped = 0; this.ground = true; this.spin = 0; this.lean = 0; this.sq = 0; this.sqv = 0; this.mount = null; this.axe = 0; this.bat = 0; this.xaxe = this.xbat = null; this.tool = 'axe'; this.cd = 0; this.setLook(look); }
  setLook(l) { if (this.v) { this.tilt.remove(this.v.mesh); this.v.geo.dispose(); } this.look = l; const y = this.v?.mesh.position.clone(); this.v = villager({ ...l, m: this.m }); if (y) this.v.mesh.position.copy(y); this.v.mesh.material = this.mat || solid; this.anim = new Anim(this.v); this.tm = new T.Mesh(axeGeo('twig'), solid); this.tm.castShadow = true; this.glow = new Glow(this.tm); this.v.grip.add(this.tm); this.tilt.add(this.v.mesh); this.setTool(this.tool, true); if (this.gone) this.ghost(true); if (this.pose) this.anim.update(1, this.pose); }
  /** a stronger body; the pose stays as it was */
  setMuscle(m) { if (m === this.m) return false; this.m = m; this.setLook(this.look); return true; }
  /** how much bigger than at the start */
  get size() { return this.v.size; }
  setTool(k, force) { if (!force && this.tool === k) return; this.tool = k; const id = this.axeId, b = k === 'bat'; this.tm.geometry = b ? batGeo(this.xbat || BATS[this.bat].id) : axeGeo(id); this.tm.material = this.gone ? unseen : b ? solid : axeMat(id); this.glow.set(b ? null : id); this.glow.show(!this.gone); }
  get axeId() { return this.xaxe || AXES[this.axe].id; }
  /** its file may still be on the way: then you run on foot until it is here */
  setMount(id) { this.want = id; if (this.mount?.id === id) return; if (this.mount) { this.tilt.remove(this.mount.mesh); this.mount.mesh.skeleton.dispose(); this.mount = null; } if (!id) return; if (hasAnimal(id)) { this.mount = animal(id); this.tilt.add(this.mount.mesh); } else getAnimal(id).then(() => { if (this.want === id && !this.mount) this.setMount(id); }, () => {}); }
  /** first person: hide the body but keep its shadow */
  ghost(on) { this.gone = on; const m = on ? unseen : solid; this.v.mesh.material = on ? unseen : this.mat || solid; this.tm.material = on ? m : this.tool === 'bat' ? solid : axeMat(this.axeId); this.glow.show(!on); }
  get busy() { return this.stun > 0 || this.trapped > 0; }
  pos(h = 0) { return new T.Vector3(this.x, this.y + h, this.z); }
  seat() { return this.mount ? this.mount.info.seat - 0.5 * this.size : 0; }
  give(f, from) { const m = new T.Mesh(fruitGeo(f.z), mutMat(f.m && MUT[f.m])); m.castShadow = true; m.scale.setScalar((f.g ? 1.15 : 0.72) * (1 + (f.r || 0) * 0.05)); this.scene.add(m); m.position.copy(from || this.pos(2.4)); this.stack.push({ f, m, x: m.position.x, y: m.position.y, z: m.position.z, vx: 0, vz: 0, t: 0 }); }
  shed() { const s = this.stack.pop(); if (s) this.scene.remove(s.m); return s; }
  knock(dx, dz, pow) { this.stun = 1.35 + pow * 0.25; this.vx = dx * (5 + pow * 3.2); this.vz = dz * (5 + pow * 3.2); this.vy = 4.6 + pow * 1.3; this.ground = false; this.spinV = (R() < 0.5 ? -1 : 1) * (7 + pow * 2); this.kd = Math.atan2(dx, dz); this.swing = this.bonk = this.press = -1; this.land = 0; }
  /** mx,mz desired direction (0..1), sp top speed */
  move(dt, mx, mz, sp, trees, gateZ, acc = 11, part = false) {
    if (!part) { const n = Math.min(6, Math.ceil((Math.hypot(this.vx, this.vz) * dt) / 0.45)); if (n > 1) { for (let i = 0; i < n; i++) this.move(dt / n, mx, mz, sp, trees, gateZ, acc, true); return; } } // at high speed in small steps, so nobody runs through a fence
    this.safe = Math.max(0, this.safe - dt); this.cd = Math.max(0, this.cd - dt); if (this.trapped > 0) { this.trapped -= dt; mx = mz = 0; this.vx = this.vz = 0; }
    if (this.stun > 0) { this.stun -= dt; if (this.ground) { this.vx = damp(this.vx, 0, 5, dt); this.vz = damp(this.vz, 0, 5, dt); } if (this.stun <= 0) { this.safe = 2.6; this.spin = 0; } }
    else { const k = this.ground ? acc : 3.5; this.vx = damp(this.vx, mx * sp, k, dt); this.vz = damp(this.vz, mz * sp, k, dt); }
    this.x += this.vx * dt; this.z += this.vz * dt; const r = this.mount ? 0.62 : 0.4;
    for (const t of trees) { const dx = this.x - t.x, dz = this.z - t.z; const m = r + t.r * 0.95; if (dx > m || dx < -m || dz > m || dz < -m) continue; const d = Math.hypot(dx, dz); if (d < m && d > 1e-4) { this.x = t.x + (dx / d) * m; this.z = t.z + (dz / d) * m; } }
    if (this.z < 0) { const k = Math.min(ROCKS.length - 1, Math.floor(-this.z / ZL)); for (const s of ROCKS[k]) { const dx = this.x - s.x, dz = this.z - s.z, m = s.r + r; if (Math.abs(dx) > m || Math.abs(dz) > m) continue; const d = Math.hypot(dx, dz); if (d < m && d > 1e-4) { this.x = s.x + (dx / d) * m; this.z = s.z + (dz / d) * m; } } }
    this.x = clamp(this.x, -HALF + 0.4, HALF - 0.4); if (this.z > 0) solids(this, r); this.z = clamp(this.z, gateZ, 98); for (const s of [-4.6, 4.6]) { const gz = Math.round(this.z / ZL) * ZL; if (gz <= 0 && Math.abs(this.z - gz) < 0.95) { const gx = pathX(gz) + s, dx = this.x - gx, dz = this.z - gz, d = Math.hypot(dx, dz); if (d < 0.95 && d > 1e-3) { this.x = gx + (dx / d) * 0.95; this.z = gz + (dz / d) * 0.95; } } }
    const gy = floorAt(this.x, this.z); this.vy -= 24 * dt; this.y += this.vy * dt; if (this.y <= gy || (this.ground && this.vy <= 0 && this.y - gy < 0.45)) { if (!this.ground && this.vy < -4) { this.sqv -= clamp(-this.vy * 0.35, 1, 4.5); this.landed = -this.vy; if (this.stun > 0) this.vy *= -0.35; } this.y = gy; if (this.vy < 0) this.vy = 0; this.ground = true; } else this.ground = false;
  }
  /** where the bar is while you hold it, out in the world */
  barAt(o) { const v = this.v; v.mesh.updateWorldMatrix(true, false); return v.mesh.localToWorld(o.set(0, v.gy, lerp(v.lo, v.hi, this.press) + 0.03)); }
  draw(dt, t, extra = {}) {
    const sp = Math.hypot(this.vx, this.vz), run = sp / 8.6, st = { speed: this.stun > 0 ? 0 : Math.min(1.7, run), swing: this.swing, bonk: this.bonk, press: this.press, carry: this.stack.length > 0 && this.bonk < 0 && this.swing < 0, stun: this.stun > 0.35, ride: !!this.mount && this.stun <= 0, air: !this.ground && this.stun <= 0, ...extra };
    this.pose = st; this.anim.update(dt, st); this.tm.visible = !(this.press >= 0); this.sqv += (-this.sq * 190 - this.sqv * 13) * dt; this.sq += this.sqv * dt; const sq = clamp(this.sq, -0.32, 0.3); this.root.position.set(this.x, this.y, this.z); this.root.rotation.y = this.yaw; this.root.scale.set(1 - sq * 0.5, 1 + sq, 1 - sq * 0.5); const seat = this.seat();
    if (this.mount) { this.mount.update(dt, t, Math.min(1.6, run * 0.8)); this.mount.mesh.visible = true; this.v.mesh.position.set(0, damp(this.v.mesh.position.y, seat + (this.stun > 0 ? 0 : (this.mount.bones.body.position.y - this.mount.info.bones[1][3])), 20, dt), -0.05 - this.mount.info.back); } else this.v.mesh.position.y = damp(this.v.mesh.position.y, 0, 20, dt);
    if (this.press >= 0) { const v = this.v, k = v.size, T_ = this.tilt; T_.rotation.x = damp(wrapA(T_.rotation.x), -Math.PI / 2 + 0.05, 10, dt); T_.position.y = damp(T_.position.y, PAD + v.back * k, 12, dt); T_.position.z = damp(T_.position.z, SHOULDER + v.S[1] * k, 12, dt); this.spin = 0; } else if (this.stun > 0) { if (!this.ground) this.spin += this.spinV * dt; else this.spin = damp(this.spin, Math.round(this.spin / Math.PI - 0.5) * Math.PI + Math.PI / 2, 12, dt); const up = smooth(0.32, 0, this.stun); this.tilt.rotation.x = lerp(this.spin, Math.round(this.spin / (Math.PI * 2)) * Math.PI * 2, up); this.tilt.position.y = 0.42 * Math.abs(Math.sin(this.tilt.rotation.x)); } else { this.tilt.rotation.x = damp(wrapA(this.tilt.rotation.x), clamp(run * 0.06), 14, dt); this.tilt.position.y = damp(this.tilt.position.y, 0, 14, dt); } if (this.press < 0 && this.tilt.position.z) { this.tilt.position.z = damp(this.tilt.position.z, 0, 14, dt); if (Math.abs(this.tilt.position.z) < 0.002) this.tilt.position.z = 0; } this.tilt.rotation.z = damp(this.tilt.rotation.z, this.stun > 0 ? 0 : this.lean, 8, dt);
    // springy stack over the head
    let bx = this.x, bz = this.z, by = this.y + seat + 1.98 * this.size * (1 + sq); for (const [i, s] of this.stack.entries()) { s.t += dt; const h = s.f.g ? 1.08 : 0.68; by += h * 0.5; const k = 210 / (1 + i * 0.12); s.vx += ((bx - s.x) * k - (s.vx - this.vx) * 15) * dt; s.vz += ((bz - s.z) * k - (s.vz - this.vz) * 15) * dt; s.x += s.vx * dt; s.z += s.vz * dt; const mx = 0.4; if (s.t > 0.35) { s.x = clamp(s.x, bx - mx, bx + mx); s.z = clamp(s.z, bz - mx, bz + mx); } s.y = s.t < 0.35 ? lerp(s.y, by, clamp(dt * 14)) : by; s.m.position.set(s.x, s.y, s.z); s.m.rotation.set((s.z - bz) * 0.9, this.yaw + i * 0.7, -(s.x - bx) * 0.9); bx = s.x; bz = s.z; by += h * 0.46; }
  }
}
/** wooden platform floors count as ground */
export function floorAt(x, z) { const h = height(x, z); if (z > 0) { if (Math.abs(Math.abs(x) - 21.5) < PLOT) for (const p of PLOTS) if (Math.abs(x - p.x) < PLOT && Math.abs(z - p.z) < PLOT) return height(p.x, p.z) + 0.275; } return h; }
const W = []; // cottages, nests, fences and the store as circles and boxes
for (let i = 0; i < 6; i++) { const [cx, cz] = plotW(i, 0, -7.6), [nx, nz] = plotW(i, 0, 5.4); W.push({ x: cx, z: cz, w: 1.95, d: 3.45 }, { x: nx, z: nz, r: 1.0 }); const e = PLOT - 0.35; for (const [x, z, w, d] of [[0, -e, e, 0.12], [-e, 0, 0.12, e], [e, 0, 0.12, e], [-(e + 4.2) / 2, e, (e - 4.2) / 2, 0.12], [(e + 4.2) / 2, e, (e - 4.2) / 2, 0.12]]) { const [a, b] = plotW(i, x, z); W.push({ x: a, z: b, w: d, d: w }); } } // plots are turned a quarter, so w and d swap
W.push({ x: STALL.x - 0.1, z: STALL.z, w: 1.95, d: 4.45 }, { x: STALL.x - 2.3, z: STALL.z - 3.2, w: 0.62, d: 1.0 }, { x: STALL.x - 2.0, z: STALL.z - 4.72, r: 0.46 }, { x: STALL.x - 1.5, z: STALL.z + 4.72, r: 0.44 }, { x: 0, z: 82, r: 2.7 });
/** the dog walks about; you can bump into him when he stands still */
export const DOG = { x: 0, z: -999, r: 0.62 }; W.push(DOG);
for (let i = 0; i < 6; i++) { const [x, z] = plotW(i, ...WARMER); W.push({ x, z, r: 0.95 }); if (!i) for (const [a, b, r] of [[...TICKET, 0.4], [ODDS[0] - 1.15, ODDS[1] - 0.45, 0.3], [ODDS[0], ODDS[1] - 0.1, 0.45], [ODDS[0] + 1.15, ODDS[1] + 0.25, 0.3]]) { const [c, d] = plotW(0, a, b); W.push({ x: c, z: d, r }); } }
/** the bench, its spare weights, and in your own corner the coach and the sign */
for (let i = 0; i < 6; i++) { const at = (x, z, o) => { const [a, b] = plotW(i, LIFT[0] + x, LIFT[1] + z); W.push({ x: a, z: b, ...o }); }; at(0, -0.42, { w: 1.0, d: 0.42 }); at(0, -0.98, { w: 0.12, d: 0.82 }); at(1.42, -1.3, { r: 0.36 }); if (!i) { at(...COACH, { r: 0.42 }); for (const s of [-1.36, 1.36]) at(s, SIGNZ, { r: 0.14 }); } }
for (const k in SHOPS) W.push({ x: SHOPS[k].x, z: SHOPS[k].z, w: 1.72, d: 2.5 });
W.push({ x: -9.9, z: 27.2, w: 0.75, d: 0.55 }, { x: STAND.x, z: STAND.z, r: STAND.r + 0.1 }, { x: BOARD.x, z: BOARD.z, w: 0.2, d: 1.75 }, { x: MUTB.x, z: MUTB.z, w: 0.2, d: 1.7 });
const XW = [{ x: XSTALL.x, z: XSTALL.z, w: 2.0, d: 2.75 }, { x: XTREE.x, z: XTREE.z, r: XTREE.r }];
/** the Christmas stall and tree are only solid while they stand there */
export function festive(v) { for (const s of XW) { const i = W.indexOf(s); if (i >= 0) W.splice(i, 1); if (v) W.push(s); } }
function solids(a, r) { for (const s of W) { const dx = a.x - s.x, dz = a.z - s.z; if (s.r) { const d = Math.hypot(dx, dz), m = s.r + r; if (d < m && d > 1e-3) { a.x = s.x + (dx / d) * m; a.z = s.z + (dz / d) * m; } } else { const px = s.w + r - Math.abs(dx), pz = s.d + r - Math.abs(dz); if (px > 0 && pz > 0) { if (px < pz) a.x += Math.sign(dx || 1) * px; else a.z += Math.sign(dz || 1) * pz; } } } }
