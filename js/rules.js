// Fighters and the rules they share: moving, shooting, harvesting, building, looting, the storm.
import * as THREE from './vendor/three.module.min.js';
import { G, STORM, DIFF } from './core.js';
import { clamp, lerp, damp, rand, pick, TAU, smooth } from './util.js';
import { heightAt, HALF, getNoiseTex, uTime, litAt } from './terrain.js';
import * as W from './world.js';
import { Avatar } from './avatar.js';
import { WEAPONS, USES, AMMO, MATS, RARITY, itemGeo, itemMat, makeAmmo, makeMat, makeUse, makeWeapon, rollWeapon, rollUse, itemName } from './items.js';
import { Geo, rbox, box, cyl, sph } from './geo.js';
import { play } from './audio.js';

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
export const fwd = (yaw, pitch = 0, out = new THREE.Vector3()) => out.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));

export class Fighter {
  constructor(name, skin, bot = false) {
    Object.assign(this, { name, bot, pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, hp: 100, shield: 0, alive: true, inv: [null, null, null, null, null], sel: 0, mode: 'ship', grounded: false, crouch: false, sprint: false, aim: false, kills: 0, dealt: 0, cool: 0, reloadT: 0, reloadLen: 1, swingT: -1, useT: 0, recoil: 0, bloom: 0, hurtT: 9, noise: 0, stepD: 0, kickX: 0, fade: 0, dance: null, shieldFlash: 0 });
    this.ammo = { light: 0, medium: 0, shells: 0, bolts: 0 }; this.mats = { wood: 0, stone: 0, metal: 0 };
    this.wish = { x: 0, z: 0, jump: false, dive: 0 }; this.aimDir = new THREE.Vector3(0, 0, 1);
    this.av = new Avatar(skin); this.skin = skin; G.scene.add(this.av.group);
  }
  get item() { return this.sel ? this.inv[this.sel - 1] : null; }
  get eyeY() { return this.pos.y + (this.crouch ? 1.12 : 1.56); }
  eye(out = new THREE.Vector3()) { return out.set(this.pos.x, this.eyeY, this.pos.z); }
  select(n) { if (n === this.sel) return; if (n && !this.inv[n - 1]) return; this.sel = n; this.reloadT = this.useT = 0; this.cool = Math.max(this.cool, 0.18); this.swingT = -1; if (!this.bot) play('swap'); }
  remove() { G.scene.remove(this.av.group); this.av.dispose(); }

  step(dt) {
    if (!this.alive) { this.fade = Math.min(1, this.fade + dt * 0.9); this.av.mat.userData.fade.value = this.fade; if (this.fade >= 1) this.av.group.visible = false; else this.av.update(dt, { grounded: true, dance: 'idle' }); return; }
    this.cool -= dt; this.hurtT += dt; this.noise = Math.max(0, this.noise - dt); this.recoil = damp(this.recoil, 0, 13, dt); this.bloom = damp(this.bloom, 0, 4.5, dt); this.shieldFlash = Math.max(0, this.shieldFlash - dt * 5);
    const p = this.pos, v = this.vel, w = this.wish;
    if (this.mode === 'ship') { p.copy(G.ship.pos); this.av.group.visible = false; return; }
    this.av.group.visible = true;
    if (this.mode === 'sky' || this.mode === 'glide') this.fly(dt);
    else {
      const it = this.item, using = this.useT > 0, wl = Math.hypot(w.x, w.z), water = heightAt(p.x, p.z) < -0.9 && p.y < -0.6 && !this.on;
      this.swim = water;
      let sp = water ? 4.3 : this.crouch ? 3.4 : using ? 3.2 : this.aim && it?.kind === 'weapon' ? 4.1 : this.sprint ? 8.6 : 6.3;
      if (wl > 1) { w.x /= wl; w.z /= wl; }
      const k = 1 - Math.exp(-(this.grounded ? 13 : water ? 5 : 3.2) * dt); v.x += (w.x * sp - v.x) * k; v.z += (w.z * sp - v.z) * k;
      if (water) { v.y += ((-1.05 - p.y) * 9 - v.y * 4) * dt; if (w.jump) v.y = 5.2; }
      else { v.y -= (v.y > 0 && !this.jumpHeld ? 25 : 20) * dt; if (w.jump && (this.grounded || this.coyote > 0)) { v.y = 7.7; this.grounded = false; this.coyote = 0; play('jump', this.bot ? p : null, this.bot ? 0.5 : 1); } }
      w.jump = false; v.y = Math.max(v.y, -45);
      const was = this.grounded; this.landV = 0; W.moveBody(this, dt, this.crouch ? 1.35 : 1.8);
      this.coyote = this.grounded ? 0.1 : (this.coyote || 0) - dt;
      if (this.grounded && !was && this.landV > 5) {
        play('land', this.bot ? p : null, clamp(this.landV / 14, 0.3, 1)); if (this.near) G.fx.burst(p, 5, { c: '#d9a878', v: 2, s0: 0.2, s1: 1, life: 0.6, a: 0.35, up: 0.3 });
        if (this.landV > 15.5) hurt(this, Math.round((this.landV - 14) * 7), null, { fall: true });
      }
      const sp2 = Math.hypot(v.x, v.z);
      if (this.grounded && sp2 > 2) { this.stepD += sp2 * dt; if (this.stepD > (this.sprint ? 2.5 : 2.1)) { this.stepD = 0; if (!this.crouch) { play('step', this.bot ? p : null, this.bot ? 1.6 : 0.8); if (this.near && (this.sprint || sp2 > 6)) G.fx.puff(p.x, p.y + 0.08, p.z, { c: '#d6a679', s0: 0.15, s1: 0.75, life: 0.55, a: 0.28, vy: 0.5 }); } } }
      if (water && sp2 > 1 && Math.random() < dt * 6 && this.near) G.fx.puff(p.x, 0.1, p.z, { c: '#eafffb', s0: 0.2, s1: 1, life: 0.6, a: 0.45 });
    }
    // Timers
    if (this.reloadT > 0) { this.reloadT -= dt; if (this.reloadT <= 0) this.finishReload(); }
    if (this.useT > 0) { const it = this.item, U = it && USES[it.id]; if (!U) this.useT = 0; else { this.useT -= dt; if (Math.floor((this.useT + dt) * 1.8) !== Math.floor(this.useT * 1.8)) play('gulp', this.bot ? p : null, this.bot ? 0.6 : 0.8); if (this.useT <= 0) { if (U.use === 'heal') this.hp = Math.max(this.hp, Math.min(U.cap, this.hp + U.amount)); else this.shield = Math.max(this.shield, Math.min(U.cap, this.shield + U.amount)); this.consume(); play('healed', this.bot ? p : null); if (this.near) G.fx.burst(v1.set(p.x, p.y + 1, p.z), 14, { glow: 1, c: U.use === 'heal' ? '#8df08a' : '#6fd0ff', v: 1.4, up: 1.6, s0: 0.14, s1: 0.04, life: 0.8, a: 0.9, area: 0.4 }); } } }
    if (this.swingT >= 0) { const o = this.swingT; this.swingT += dt / 0.52; if (o < 0.46 && this.swingT >= 0.46) { if (this.throwing) this.release(); else harvest(this); } if (this.swingT >= 1) { this.swingT = -1; this.throwing = false; } }
    if (p.y < -30) hurt(this, 999, null, { fall: true });
  }
  fly(dt) {
    const p = this.pos, v = this.vel, w = this.wish, ground = Math.max(0, W.supportAt(p.x, p.z, p.y)[0]), h = p.y - ground, gl = this.mode === 'glide';
    const wl = Math.hypot(w.x, w.z), hs = gl ? 14 : 21 - 9 * w.dive, vy = gl ? -5.6 : -21 - 19 * w.dive, k = 1 - Math.exp(-2.4 * dt);
    const fx = wl > 0.1 ? w.x / Math.max(1, wl) : Math.sin(this.yaw) * (gl ? 0.45 : 0.15), fz = wl > 0.1 ? w.z / Math.max(1, wl) : Math.cos(this.yaw) * (gl ? 0.45 : 0.15);
    v.x += (fx * hs - v.x) * k; v.z += (fz * hs - v.z) * k; v.y += (vy - v.y) * (1 - Math.exp(-(gl ? 5 : 1.6) * dt));
    if (!gl && (h < 40 || (w.jump && h < 110))) { this.mode = 'glide'; play('glider', this.bot ? p : null); }
    w.jump = false;
    this.landV = 0; W.moveBody(this, dt, 1.6, 0.45);
    if (this.grounded || (p.y < 0.2 && ground <= 0.01)) { this.mode = 'ground'; v.y = 0; v.x *= 0.5; v.z *= 0.5; play('land', this.bot ? p : null, 0.7); if (this.near) G.fx.burst(p, 9, { c: '#d9a878', v: 3, s0: 0.3, s1: 1.5, life: 0.8, a: 0.4 }); this.landed = G.time; }
  }
  animate(dt) {
    const g = this.av.group, v = this.vel; g.position.copy(this.pos); g.rotation.y = this.yaw;
    const it = this.item; this.av.hold(it ? it.id : 'pick', it && it.kind === 'weapon' ? it.rarity : 0);
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), sp = Math.hypot(v.x, v.z);
    const f = this.av.mat.userData.flash.value, k = Math.max(0, 0.16 - this.hurtT) * 4; if (this.shieldFlash > 0) f.setRGB(0.1 * this.shieldFlash, 0.5 * this.shieldFlash, 0.9 * this.shieldFlash); else f.setRGB(k, k * 0.35, k * 0.25);
    this.av.update(dt, { speed: sp, mx: v.x * c - v.z * s, mz: v.x * s + v.z * c, grounded: this.grounded, landV: this.landV, crouch: this.crouch && this.grounded, sprint: this.sprint, pitch: this.pitch, aim: this.aim || this.bloom > 0.05 || this.cool > 0 && it?.kind === 'weapon' && this.noise > 0, recoil: this.recoil, reload: this.reloadT > 0 ? 1 - this.reloadT / this.reloadLen : 0, swing: this.swingT > 0 ? this.swingT : 0, use: this.useT, air: this.mode === 'sky' || this.mode === 'glide' ? this.mode : null, dive: this.wish.dive, swim: this.swim, dance: this.dance, bank: this.bank || 0 });
  }
  jumpShip() { if (this.mode !== 'ship') return; this.mode = 'sky'; this.pos.copy(G.ship.pos); this.pos.y -= 6; this.pos.x += rand(-3, 3); this.pos.z += rand(-3, 3); this.vel.set(G.ship.dir.x * 14, -4, G.ship.dir.z * 14); this.grounded = false; if (!this.bot) play('jump'); }
  consume() { const it = this.item; if (--it.n <= 0) { this.inv[this.sel - 1] = null; const n = this.inv.findIndex((x) => x?.kind === 'weapon'); this.sel = n + 1; } }

  // One pull of the trigger. dir is where this fighter is aiming from the eye.
  attack(dir) {
    if (!this.alive || this.mode !== 'ground' || this.swim) return false; const it = this.item; this.aimDir.copy(dir);
    if (!it) { if (this.swingT < 0) { this.swingT = 0; play('swing', this.bot ? this.pos : null); return true; } return false; }
    if (this.cool > 0) return false;
    if (it.kind === 'use') { const U = USES[it.id]; if (U.use === 'throw') { if (this.swingT < 0) { this.swingT = 0; this.throwing = true; play('swing', this.bot ? this.pos : null); } return true; } return this.beginUse(); }
    const w = WEAPONS[it.id];
    if (this.reloadT > 0 && it.mag <= 0) return false;
    if (it.mag <= 0) { if (!this.reload() && !this.bot) { play('empty'); this.cool = 0.3; } return false; }
    this.reloadT = 0; it.mag--; this.cool = w.rate; this.recoil = Math.min(1, this.recoil + 0.55 + w.kick * 0.35); this.noise = 2.5; this.useT = 0;
    const moving = Math.hypot(this.vel.x, this.vel.z) > 1.5; let sp = (this.aim ? w.ads : w.hip) * (1 + this.bloom) * (moving ? 1.3 : 1) * (this.crouch ? 0.75 : 1) * (this.grounded ? 1 : 1.7);
    if (this.bot) sp *= 0.6; this.bloom = Math.min(1.6, this.bloom + 0.12 + w.kick * 0.12);
    const o = this.eye(v1), mz = this.near ? this.av.muzzle(new THREE.Vector3()) : o.clone().addScaledVector(dir, 0.6); if (mz.distanceTo(o) > 2.2) mz.copy(o).addScaledVector(dir, 0.6);
    play(it.id, this.bot ? this.pos : null, this.bot ? 0.9 : 1); if (this.near) G.fx.muzzle(mz, dir, w.small ? 0.7 : it.id === 'shotgun' || it.id === 'sniper' ? 1.5 : 1);
    const mul = RARITY[it.rarity].mul;
    if (w.type === 'bolt') { const d = spreadDir(dir, sp); spawnShot(this, it.id, mul, mz, d, o); }
    else for (let i = 0; i < (w.pellets || 1); i++) {
      const d = spreadDir(dir, sp), h = castAll(o, d, 220, this), end = v2.copy(o).addScaledVector(d, h.d);
      if (this.near || end.distanceToSquared(G.camera.position) < 1600) G.fx.tracer(mz, end, '#ffd9a0', w.pellets ? 0.018 : 0.03, 320);
      const fall = h.d > w.range ? Math.max(w.pellets ? 0.12 : 0.45, 1 - (h.d - w.range) / (w.range * 1.6)) : 1;
      if (h.who) hurt(h.who, w.dmg * mul * fall * (h.head ? w.head : 1), this, { head: h.head, weapon: it.id, at: end, batch: w.pellets });
      else if (h.kind) { if (end.distanceToSquared(G.camera.position) < 4900) G.fx.impact(end, h.n, h.ref?.mat || 'ground'); if (h.kind === 'piece') W.hurtPiece(h.ref, w.wall * mul); else if (h.kind === 'prop') W.hurtProp(h.ref, w.wall * 0.4); }
    }
    if (it.mag <= 0) this.autoR = 0.25;
    return true;
  }
  beginUse() { const it = this.item, U = USES[it?.id]; if (!U || U.use === 'throw' || this.useT > 0) return false; if ((U.use === 'heal' ? this.hp : this.shield) >= U.cap) { if (!this.bot) { G.hud.toast(U.use === 'heal' ? 'Health is already topped up' : 'Shield is already topped up'); this.cool = 0.5; } return false; } this.useT = U.time; return true; }
  release() { const it = this.item; if (!it || it.id !== 'jar') return; const o = this.eye(v1); o.addScaledVector(this.aimDir, 0.5); o.y += 0.15; const d = this.aimDir.clone(); d.y += 0.18; d.normalize(); spawnShot(this, 'jar', 1, o, d, o); this.consume(); this.cool = 0.3; }
  reload() { const it = this.item; if (!it || it.kind !== 'weapon' || this.reloadT > 0) return false; const w = WEAPONS[it.id]; if (it.mag >= w.mag || (this.ammo[w.ammo] <= 0 && !this.bot)) return false; this.reloadLen = this.reloadT = w.reload * (1 - it.rarity * 0.04); play('reload', this.bot ? this.pos : null); return true; }
  finishReload() { const it = this.item; if (!it || it.kind !== 'weapon') return; const w = WEAPONS[it.id], n = this.bot ? w.mag - it.mag : Math.min(w.mag - it.mag, this.ammo[w.ammo]); it.mag += n; if (!this.bot) this.ammo[w.ammo] -= n; play('reload', this.bot ? this.pos : null, 1.2); }
  // Returns false if there was no room.
  take(item, swap = false) {
    if (item.kind === 'ammo') { this.ammo[item.id] += item.n; return true; }
    if (item.kind === 'mat') { this.mats[item.id] = Math.min(999, this.mats[item.id] + item.n); return true; }
    if (item.kind === 'use') { const U = USES[item.id]; for (const s of this.inv) if (s && s.id === item.id && s.n < U.stack) { const n = Math.min(item.n, U.stack - s.n); s.n += n; item.n -= n; if (item.n <= 0) return true; } }
    const e = this.inv.indexOf(null); if (e >= 0) { this.inv[e] = item; if (!this.sel && item.kind === 'weapon' && !this.building) this.sel = e + 1; return true; }
    if (!swap) return false; const i = this.sel ? this.sel - 1 : 0, old = this.inv[i]; this.inv[i] = item; this.reloadT = this.useT = 0; if (old) dropItem(old, this.pos.x, this.pos.y + 0.6, this.pos.z, 1.5); return true;
  }
}
function spreadDir(d, s) { if (!s) return d.clone(); const a = rand(TAU), r = Math.sqrt(Math.random()) * s; v3.set(-d.z, 0, d.x).normalize(); const up = new THREE.Vector3().crossVectors(v3, d); return d.clone().addScaledVector(v3, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize(); }

// ---------- hits ----------
export function castAll(o, d, max, shooter) {
  const w = W.castWorld(o, d, max); let best = w.d, who = null, head = false;
  for (const f of G.fighters) {
    if (!f.alive || f === shooter || f.mode === 'ship') continue;
    const h = f.crouch ? 1.35 : 1.82, cx = f.pos.x - o.x, cy = f.pos.y + h * 0.5 - o.y, cz = f.pos.z - o.z, t = cx * d.x + cy * d.y + cz * d.z; if (t < -1 || t > best + 1.2) continue;
    const q = cx * cx + cy * cy + cz * cz - t * t; if (q > 1.9) continue;
    if (f.mode === 'sky') { if (q < 0.7) { best = t; who = f; head = false; } continue; }
    let hit = sphereHit(o, d, f.pos.x, f.pos.y + h - 0.17, f.pos.z, 0.235), hd = hit < 1e8;
    const A = d.x * d.x + d.z * d.z, B = -cx * d.x - cz * d.z, C = cx * cx + cz * cz - 0.36 * 0.36, D = B * B - A * C;
    if (A > 1e-6 && D > 0) { const s = (-B - Math.sqrt(D)) / A, y = o.y + d.y * s; if (s > 0 && y > f.pos.y && y < f.pos.y + h - 0.38 && s < hit) { hit = s; hd = false; } }
    if (hit < best) { best = hit; who = f; head = hd; }
  }
  return { d: best, who, head, kind: who ? null : w.kind, ref: w.ref, n: w.n };
}
function sphereHit(o, d, x, y, z, r) { const a = o.x - x, b = o.y - y, c = o.z - z, B = a * d.x + b * d.y + c * d.z, D = B * B - (a * a + b * b + c * c - r * r); if (D < 0) return 1e9; const s = -B - Math.sqrt(D); return s > 0 ? s : 1e9; }

let batch = null;
// Computer players hurt each other more or less to keep the field thinning at a steady rate.
const FIELD = [[0, 40], [30, 38], [60, 33], [120, 25], [180, 19], [240, 14], [300, 9], [360, 5.5], [420, 3], [480, 1]];
function pace() { const t = G.time; let want = 1; for (let i = 1; i < FIELD.length; i++) if (t < FIELD[i][0]) { const [a, x] = FIELD[i - 1], [b, y] = FIELD[i]; want = x + ((y - x) * (t - a)) / (b - a); break; } return clamp(0.34 + (G.alive - want) * 0.09, 0.05, 0.9); }
export function hurt(f, dmg, src, o = {}) {
  if (!f.alive || G.phase !== 'match') return;
  if (src && src.bot && !f.bot) dmg *= DIFF[G.diff].dmg; else if (src && src.bot && f.bot) dmg *= pace();
  dmg = Math.max(1, Math.round(dmg)); let sh = 0;
  if (!o.storm && !o.fall) { sh = Math.min(f.shield, dmg); f.shield -= sh; if (sh > 0) { f.shieldFlash = 1; if (f.shield <= 0) { play('crack', f.bot ? f.pos : null, f.bot && src !== G.player ? 0.4 : 1); if (f.near) G.fx.burst(v1.set(f.pos.x, f.pos.y + 1.2, f.pos.z), 14, { glow: 1, c: '#7fdcff', v: 5, s0: 0.12, s1: 0.03, g: 9, life: 0.5, a: 1, k: 1 }); } } }
  if (src) { f.lastHit = src; f.lastHitT = G.time; src.dealt += sh + Math.min(f.hp, dmg - sh); } f.hp -= dmg - sh; f.hurtT = 0; f.useT = 0;
  if (src === G.player && f !== G.player) {
    if (o.batch) { if (!batch || batch.f !== f || G.time - batch.t > 0.02) { if (batch) flushBatch(); batch = { f, t: G.time, n: 0, at: new THREE.Vector3() }; queueMicrotask(flushBatch); } batch.n += dmg; batch.head ||= o.head; batch.sh ||= sh > 0; batch.at.copy(o.at); }
    else { G.hud.number(o.at || f.pos, dmg, o.head, sh > 0); play(o.head ? 'head' : 'hit'); G.hud.hitmark(o.head, f.hp <= 0); }
  }
  if (f === G.player) { G.hud.hurt(src, dmg, sh > 0); play('hurt'); G.cam.shake(clamp(dmg / 60, 0.15, 0.6)); }
  if (f.brain && src) f.brain.onHurt(src);
  if (f.hp <= 0) eliminate(f, src || (G.time - (f.lastHitT ?? -99) < 12 ? f.lastHit : null), o);
}
function flushBatch() { if (!batch) return; const b = batch; batch = null; G.hud.number(b.at, b.n, b.head, b.sh); play(b.head ? 'head' : 'hit'); G.hud.hitmark(b.head, !b.f.alive); }

export function eliminate(f, src, o = {}) {
  f.alive = false; f.hp = 0; f.aim = false; f.place = G.fighters.filter((x) => x.alive).length + 1;
  if (src && src !== f) src.kills++;
  const p = f.pos; G.fx.burst(v1.set(p.x, p.y + 1, p.z), 26, { glow: 1, c: ['#9ff5ea', '#4fd6c8', '#ffffff'], v: 2.4, up: 3, s0: 0.16, s1: 0.03, life: 1.2, a: 1, area: 0.5 }); G.fx.ring(v1.set(p.x, p.y + 0.15, p.z), 3, '#8ff0e0', 0.6);
  G.fx.puff(p.x, p.y + 1, p.z, { glow: 1, c: '#8ff0e0', s0: 2, s1: 3.4, life: 0.35, a: 0.8, pop: 1 });
  let n = 0; for (const it of f.inv) if (it) dropItem(it, p.x, p.y + 0.8, p.z, 2.4, n++);
  for (const a in f.ammo) { const c = f.bot ? (Math.random() < 0.45 ? AMMO[a].give : 0) : f.ammo[a]; if (c > 0) dropItem(makeAmmo(a, c), p.x, p.y + 0.8, p.z, 2.6, n++); }
  const m = f.bot ? { wood: 40 + (rand(40) | 0), stone: Math.random() < 0.5 ? 30 : 0, metal: Math.random() < 0.3 ? 20 : 0 } : f.mats; for (const k in m) if (m[k] > 0) dropItem(makeMat(k, m[k]), p.x, p.y + 0.8, p.z, 2.6, n++);
  f.inv.fill(null); f.sel = 0; G.onElim(f, src, o);
}

// ---------- bolts and jars in flight ----------
const boltGeo = (() => { const g = new Geo(); g.add(cyl(0.016, 0.016, 0.62, 5), '#e8d9c0', { r: [Math.PI / 2, 0, 0] }).add(new THREE.ConeGeometry(0.04, 0.13, 5), '#aab6bb', { p: [0, 0, 0.36], r: [Math.PI / 2, 0, 0] }); for (const r of [0, Math.PI / 2]) g.add(box(0.12, 0.01, 0.15), '#d8433b', { p: [0, 0, -0.26], r: [0, 0, r] }); return g.build(); })();
const stuck = [];
function spawnShot(f, id, mul, from, dir, eye) {
  const w = WEAPONS[id] || { dmg: USES.jar.dmg, speed: 23, drop: 19, splash: USES.jar.splash, wall: USES.jar.wall, head: 1 }, m = new THREE.Mesh(id === 'jar' ? itemGeo('jar', 1) : boltGeo, itemMat);
  if (id === 'boom') m.scale.setScalar(1.6);
  // Leave from the weapon but fly at the point the eye is aiming for.
  const h = castAll(eye, dir, 260, f), aim = v2.copy(eye).addScaledVector(dir, Math.max(4, h.d)), d = id === 'jar' ? dir.clone() : aim.sub(from).normalize().clone();
  m.position.copy(from); m.quaternion.setFromUnitVectors(Z, d); G.scene.add(m);
  G.shots.push({ m, p: from.clone(), v: d.multiplyScalar(w.speed), w, id, mul, f, t: 0, b: 0 });
}
export function stepShots(dt) {
  for (let i = G.shots.length - 1; i >= 0; i--) {
    const s = G.shots[i], sp = s.v.length(), L = sp * dt; s.t += dt; const d = v1.copy(s.v).multiplyScalar(1 / sp), h = castAll(s.p, d, L, s.t < 0.15 || s.id !== 'jar' ? s.f : null); let gone = s.t > 6;
    if (h.who || h.kind) {
      s.p.addScaledVector(d, h.d);
      if (s.id === 'jar' && !h.who && s.b < 2 && s.t < 1.5) { s.b++; const k = s.v.dot(h.n); s.v.addScaledVector(h.n, -1.5 * k).multiplyScalar(0.55); s.p.addScaledVector(h.n, 0.08); play('step', s.p, 2); }
      else if (s.w.splash) { explode(s.p, s.w.splash, s.w.dmg * s.mul, s.w.wall, s.f, s.id, h.who); gone = true; }
      else {
        if (h.who) hurt(h.who, s.w.dmg * s.mul * (h.head ? s.w.head : 1), s.f, { head: h.head, weapon: s.id, at: s.p });
        else { G.fx.impact(s.p, h.n, h.ref?.mat || 'ground'); play(h.ref?.mat === 'metal' ? 'chopmetal' : h.ref?.mat === 'stone' ? 'chopstone' : 'chopwood', s.p, 0.7); if (h.kind === 'piece') W.hurtPiece(h.ref, s.w.wall * s.mul); else if (h.kind === 'prop') W.hurtProp(h.ref, s.w.wall * 0.5);
          s.m.position.copy(s.p).addScaledVector(d, -0.18); stuck.push({ m: s.m, t: 6, ref: h.ref }); if (stuck.length > 24) G.scene.remove(stuck.shift().m); G.shots.splice(i, 1); continue; }
        gone = true;
      }
    } else { s.p.addScaledVector(s.v, dt); s.v.y -= s.w.drop * dt; if (s.id === 'jar' && s.t > 1.7) { explode(s.p, s.w.splash, s.w.dmg, s.w.wall, s.f, 'jar'); gone = true; } }
    if (gone) { G.scene.remove(s.m); G.shots.splice(i, 1); continue; }
    s.m.position.copy(s.p); if (s.id === 'jar') { s.m.rotation.x += dt * 11; s.m.rotation.z += dt * 7; } else s.m.quaternion.setFromUnitVectors(Z, v2.copy(s.v).normalize());
    if (s.p.distanceToSquared(G.camera.position) < 8100) G.fx.puff(s.p.x, s.p.y, s.p.z, s.w.splash ? { glow: 1, c: '#ff9a4a', s0: 0.3, s1: 0.05, life: 0.32, a: 0.8, drag: 0 } : { c: '#fff4e0', s0: 0.07, s1: 0.16, life: 0.28, a: 0.35, drag: 0 });
  }
  for (let i = stuck.length - 1; i >= 0; i--) { const s = stuck[i]; if ((s.t -= dt) < 0 || s.ref?.dead) { G.scene.remove(s.m); stuck.splice(i, 1); } }
}
export function explode(p, r, dmg, wall, src, id, direct = null) {
  G.fx.boom(p, r * 0.75); play('boomhit', p); G.cam.shakeAt(p, 0.9, 40); const c = p.clone();
  for (const f of G.fighters) { if (!f.alive || f.mode === 'ship') continue; const at = new THREE.Vector3(f.pos.x, f.pos.y + 1, f.pos.z), d = at.distanceTo(c); if (d > r + 0.5) continue; let k = f === direct ? 1 : clamp(1.15 - d / r, 0.25, 1); if (f !== direct && !W.clearLine(v3.copy(c).add(new THREE.Vector3(0, 0.25, 0)), at)) k *= 0.35; if (f === src) k *= 0.45; hurt(f, dmg * k, src, { weapon: id, at }); if (f.alive) { const q = at.sub(c).normalize(); f.vel.x += q.x * 9 * k; f.vel.z += q.z * 9 * k; f.vel.y = Math.max(f.vel.y, 5.5 * k); f.grounded = false; } }
  for (const q of [...W.pieces]) { const d = Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z); if (d < r + 1.2) W.hurtPiece(q, wall * clamp(1.3 - d / (r + 1.2), 0.2, 1)); }
  for (const q of [...W.props]) { const d = Math.hypot(q.x - c.x, q.z - c.z); if (d < r && Math.abs(q.y - c.y) < 4) W.hurtProp(q, wall * 0.7); }
}

// ---------- harvesting and building ----------
function harvest(f) {
  const o = f.eye(v1).clone(), d = f.aimDir, h = castAll(o, d, 3.1, f); let hit = h.who ? null : h.ref;
  if (h.who) { hurt(h.who, 20, f, { weapon: 'pick', at: o.clone().addScaledVector(d, h.d) }); play('hurt', h.who.pos); return; }
  if (!hit) { let best = 2.5; for (const p of W.props) { const dx = p.x - f.pos.x, dz = p.z - f.pos.z, L = Math.hypot(dx, dz) - (p.d.r || p.d.box?.[0] || 0.5) * p.s; if (L < best && Math.abs(p.y - f.pos.y) < 2.5 && (dx * Math.sin(f.yaw) + dz * Math.cos(f.yaw)) / (Math.hypot(dx, dz) || 1) > 0.55) { best = L; hit = p; } } }
  if (!hit) { if (h.kind === 'ground' && f.near) { G.fx.impact(o.addScaledVector(d, h.d), h.n, 'ground'); play('chopstone', f.bot ? f.pos : null, 0.4); } return; }
  const at = h.ref ? o.clone().addScaledVector(d, h.d) : new THREE.Vector3(hit.x, f.pos.y + 1.1, hit.z).lerp(o, 0.35), n = hit.prop ? hit.d.give : 5; play('chop' + hit.mat, f.bot ? f.pos : null);
  if (f.near) { G.fx.impact(at, v2.set(-d.x, 0.4, -d.z), hit.mat); G.fx.debris(at, hit.mat === 'metal' ? 2 : 4, { wood: ['#c48d55', '#7c4c28'], stone: ['#b8b0a6', '#8f3f24'], metal: ['#8fa3ad'] }[hit.mat], { v: 2.6, s: 0.1, w: 0.1, h: 0.1 }); if (hit.d?.leaf) G.fx.burst(v3.set(hit.x, hit.y + hit.d.h * 0.7 * hit.s, hit.z), 5, { c: { aspen: '#ffc94a', pine: '#4f8a4a', juniper: '#8fa84a', bush: '#8fa84a' }[hit.name] || '#8fa84a', v: 1, s0: 0.13, s1: 0.1, g: 2, life: 1.6, a: 0.95, k: 1, area: 0.9 * hit.s, pop: 1 }); }
  if (!f.bot) { G.cam.shake(0.1); }
  const g = Math.round(n * rand(0.85, 1.25)); f.mats[hit.mat] = Math.min(999, f.mats[hit.mat] + g); if (!f.bot) G.hud.gain(hit.mat, g);
  if (hit.prop) W.hurtProp(hit, 36); else W.hurtPiece(hit, 62);
}
export const BUILDS = ['wall', 'ramp', 'floor', 'cone'];
export function plan(f, kind, yaw, pitch) {
  const s = Math.sin(yaw), c = Math.cos(yaw), dir = Math.abs(s) > Math.abs(c) ? (s > 0 ? 0 : 2) : c > 0 ? 1 : 3;
  const reach = kind === 'wall' ? 0.55 : pitch < -0.75 ? 0 : kind === 'floor' || kind === 'cone' ? (pitch > 0.6 ? 0 : 2.7) : 2.5, x = f.pos.x + s * reach, z = f.pos.z + c * reach;
  let i = Math.floor(x / 4), k = Math.floor(z / 4), d = dir, cx = i * 4 + 2, cz = k * 4 + 2;
  if (kind === 'wall') { if (dir === 0) { i++; d = 1; cx = i * 4; } else if (dir === 2) { d = 1; cx = i * 4; } else if (dir === 1) { k++; d = 0; cz = k * 4; } else { d = 0; cz = k * 4; } }
  let want = f.pos.y + (kind === 'wall' ? (pitch > 0.42 ? 3 : 0) : kind === 'floor' || kind === 'cone' ? (pitch > 0.6 ? 3 : 0) : 0), q = null;
  // Line up with whatever is already standing nearby.
  let best = 1e9; for (const p of W.pieces) { if (Math.abs(p.x - cx) > 5 || Math.abs(p.z - cz) > 5) continue; const e = Math.abs(p.q * 0.5 - f.pos.y) + Math.hypot(p.x - cx, p.z - cz) * 0.6; if (e < best && e < 7) { best = e; q = p.q; } }
  if (q !== null) { const n = (want + 0.12 - q * 0.5) / 3; q += 6 * (kind === 'ramp' ? Math.round(n) : Math.round(n - 0.08)); }
  else { const g = heightAt(cx, cz); want = kind === 'floor' ? Math.max(g, want) : clamp(g, want - 1.2, want + 1); q = Math.floor((want + 0.2) / 0.5); }
  const ok = W.canPlace(kind, i, q, k, d); return { kind, i, q, k, dir: d, ok };
}
export function build(f, kind, mat, pl) {
  if (!f.alive || f.mode !== 'ground' || f.mats[mat] < 10) return null; pl = pl || plan(f, kind, f.yaw, f.pitch); if (!pl.ok) return null;
  const p = W.placePiece(kind, mat, pl.i, pl.q, pl.k, pl.dir, { owner: f, built: true }); if (!p) return null;
  f.mats[mat] -= 10; play('build', f.bot ? f.pos : null, 0.9); f.useT = 0;
  // Nobody ends up stuck inside a new ramp or floor.
  for (const o of G.fighters) if (o.alive && o.mode === 'ground' && kind !== 'wall') for (const c of p.cols) if (o.pos.x > c.x0 && o.pos.x < c.x1 && o.pos.z > c.z0 && o.pos.z < c.z1) { const y = c.t === 'r' ? W.surf(c, o.pos.x, o.pos.z) : c.y1; if (y > o.pos.y - 0.1 && y - o.pos.y < (o === f ? 2.6 : 1.4)) { o.pos.y = y + 0.02; o.vel.y = Math.max(0, o.vel.y); } }
  if (Math.hypot(p.x - G.camera.position.x, p.z - G.camera.position.z) < 60) for (let n = 0; n < 5; n++) G.fx.puff(p.x + rand(-2, 2), p.y + rand(-1.4, 0.6), p.z + rand(-2, 2), { c: '#f0dcc0', s0: 0.3, s1: 1.1, life: 0.45, a: 0.35, vy: 0.6 });
  return p;
}
export function cutDoor(p) { const { i, q, k, dir, style, tint, owner } = p; const n = { wall: 'window', window: 'door', door: 'wall' }[p.kind], hp = p.hp; W.removePieceQuiet(p); const r = W.placePiece(n, style, i, q, k, dir, { tint, owner }); if (r) { r.hp = hp; W.shade(r); } play('build', null, 0.7); return r; }

W.hooks.pieceGone = (p) => {
  if (p.swap || G.phase === 'lobby') return; const c = { wood: ['#a8703f', '#7c4c28', '#c48d55'], stone: ['#a39a92', '#7f7670', '#c9ad92'], metal: ['#8fa3ad', '#5d707b'] }[p.mat];
  if (Math.hypot(p.x - G.camera.position.x, p.z - G.camera.position.z) < 90) { G.fx.debris(v1.set(p.x, p.y, p.z), 9, c, { v: 3.2, w: 1.5, h: 1.2, s: 0.34 }); G.fx.burst(v1, 6, { c: '#d9c0a4', v: 2, s0: 0.5, s1: 2.2, life: 0.9, a: 0.4, area: 1.2 }); play('crumble', v1); }
};
W.hooks.propGone = (p) => {
  if (Math.hypot(p.x - G.camera.position.x, p.z - G.camera.position.z) > 110) return; play('crumble', p, 0.8);
  if (p.d.leaf || p.name === 'saguaro' || p.name === 'snag' || p.name === 'spire') { // timber!
    const m = new THREE.Mesh(p.d.geo, p.d.leaf ? W.leafMat : W.worldMat); m.castShadow = true; m.position.set(p.x, p.y, p.z); m.scale.setScalar(p.s); m.rotation.y = p.ry; const g = new THREE.Group(); g.position.copy(m.position); m.position.set(0, 0, 0); g.add(m); G.scene.add(g); fallers.push({ g, t: 0, a: rand(TAU), p });
  } else { const c = { wood: ['#a8703f', '#7c4c28', '#c48d55'], stone: ['#a5522f', '#e0905a', '#7a3520'], metal: ['#8fa3ad', '#c2452d'] }[p.mat]; G.fx.debris(v1.set(p.x, p.y + 0.6 * p.s, p.z), 14, c, { v: 4.2, w: 0.7 * p.s, h: 0.5, s: 0.3 * p.s }); G.fx.burst(v1, 7, { c: '#e0b48c', v: 2.4, s0: 0.5, s1: 2, life: 0.8, a: 0.45 }); }
};
const fallers = [], AX = new THREE.Vector3();
export function stepFallers(dt) { for (let i = fallers.length - 1; i >= 0; i--) { const f = fallers[i]; f.t += dt; const k = Math.min(1, f.t / 0.95), a = k * k * 1.5; f.g.quaternion.setFromAxisAngle(AX.set(Math.cos(f.a), 0, Math.sin(f.a)), a); if (k >= 1) { const L = f.p.d.h * f.p.s, ux = -Math.sin(f.a), uz = Math.cos(f.a); for (let n = 0; n < 5; n++) { const q = v1.set(f.p.x + ux * L * n / 5, f.p.y + 0.3, f.p.z + uz * L * n / 5); G.fx.burst(q, 3, { c: f.p.d.leaf ? ['#8fa84a', '#c9b04a', '#d9b48c'] : '#d9a878', v: 2, s0: 0.4, s1: 1.4, life: 0.8, a: 0.5 }); G.fx.debris(q, 2, ['#a8703f', '#6b4329'], { v: 2.6, s: 0.24 }); } play('land', f.g.position, 1); G.cam.shakeAt(f.g.position, 0.25, 14); G.scene.remove(f.g); fallers.splice(i, 1); } } }

// ---------- things on the ground ----------
const glowGeo = new THREE.CircleGeometry(0.62, 20).rotateX(-Math.PI / 2), beamGeo = (() => { const g = new THREE.CylinderGeometry(0.16, 0.3, 5, 10, 1, true).translate(0, 2.5, 0), c = []; const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getY(i) > 1 ? 0 : 0.75; c.push(k, k, k); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; })();
{ const p = glowGeo.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const k = i === 0 ? 1 : 0; c.push(k, k, k); } glowGeo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
const glowMats = RARITY.map((r) => new THREE.MeshBasicMaterial({ color: r.color, vertexColors: true, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
export function dropItem(item, x, y, z, toss = 0, n = 0) {
  const g = new THREE.Group(), m = new THREE.Mesh(itemGeo(item.id, item.kind === 'weapon' ? item.rarity : 0), itemMat); m.castShadow = true; m.scale.setScalar(item.kind === 'weapon' ? 1.35 : 1.25); g.add(m);
  const gl = new THREE.Mesh(glowGeo, glowMats[item.rarity]); gl.position.y = 0.05; gl.renderOrder = 3; g.add(gl); if (item.rarity >= 2 && item.kind === 'weapon') { const b = new THREE.Mesh(beamGeo, glowMats[item.rarity]); b.renderOrder = 3; g.add(b); }
  const a = n * 2.4 + rand(1), L = { item, pos: new THREE.Vector3(x, y, z), v: new THREE.Vector3(Math.cos(a) * toss, toss ? 4 : 0, Math.sin(a) * toss), rest: !toss, g, m, t: rand(6), born: G.time };
  if (!toss) L.pos.y = W.supportAt(x, z, y + 0.3)[0]; g.position.copy(L.pos); G.scene.add(g); G.loot.push(L); return L;
}
export function takeLoot(L) { const i = G.loot.indexOf(L); if (i >= 0) { G.loot.splice(i, 1); G.scene.remove(L.g); } }
const chestGeo = (() => { const b = new Geo(), l = new Geo(); b.add(rbox(1.15, 0.5, 0.7, 0.05), '#8a4a2a', { p: [0, 0.27, 0] }); for (const x of [-0.45, 0.45]) b.add(rbox(0.12, 0.54, 0.75, 0.02), '#e0a73a', { p: [x, 0.27, 0] }); b.add(rbox(1.18, 0.07, 0.73, 0.02), '#5c2f1c', { p: [0, 0.05, 0] }).add(box(1.0, 0.04, 0.56), '#fff0b0', { p: [0, 0.515, 0] });
  l.add(new THREE.CylinderGeometry(0.35, 0.35, 1.15, 14, 1, false, 0, Math.PI), '#a3592f', { p: [0, 0, 0.35], r: [0, 0, Math.PI / 2] }); for (const x of [-0.45, 0.45]) l.add(new THREE.CylinderGeometry(0.375, 0.375, 0.12, 14, 1, false, 0, Math.PI), '#e0a73a', { p: [x, 0, 0.35], r: [0, 0, Math.PI / 2] }); l.add(rbox(0.2, 0.22, 0.08, 0.02), '#ffd86a', { p: [0, 0.0, 0.72] }); return [b.build(), l.build()]; })();
export function addChest(s, luck = 1) { const g = new THREE.Group(), b = new THREE.Mesh(chestGeo[0], itemMat), l = new THREE.Mesh(chestGeo[1], itemMat); b.castShadow = l.castShadow = true; l.position.set(0, 0.52, -0.35); const gl = new THREE.Mesh(glowGeo, glowMats[4]); gl.scale.setScalar(2.1); gl.position.y = 0.06; gl.renderOrder = 3; g.add(b, l, gl); g.position.set(s.x, s.y, s.z); g.rotation.y = s.ry || 0; G.scene.add(g); const c = { g, lid: l, pos: g.position, luck, open: 0, hum: rand(1.5) }; G.chests.push(c); return c; }
export function openChest(c, f) {
  if (c.open) return; c.open = 0.01; play('chest', f.bot ? c.pos : null); G.fx.burst(v1.set(c.pos.x, c.pos.y + 0.7, c.pos.z), 22, { glow: 1, c: ['#ffd86a', '#fff2b8'], v: 2.6, up: 2.6, s0: 0.14, s1: 0.03, g: 3, life: 0.9, a: 1 });
  const p = c.pos, w = c.luck > 1 ? makeWeapon(pick(['crossbow', 'rifle', 'sniper', 'boom', 'shotgun']), 4) : rollWeapon(1), a = WEAPONS[w.id].ammo; [w, makeAmmo(a, AMMO[a].give * 2), rollUse(), makeMat(pick(['wood', 'stone', 'metal']), 30), ...(c.luck > 1 ? [makeUse('jug', 2), makeUse('medkit', 1)] : [])].forEach((it, n) => dropItem(it, p.x, p.y + 0.8, p.z, 2.1, n));
}
export function stepLoot(dt) {
  const cp = G.camera.position;
  for (const L of G.loot) {
    if (!L.rest) { L.v.y -= 16 * dt; const nx = L.pos.x + L.v.x * dt, nz = L.pos.z + L.v.z * dt; const s = W.supportAt(nx, nz, L.pos.y + 0.2)[0]; if (s < L.pos.y + 0.6) { L.pos.x = nx; L.pos.z = nz; } L.pos.y += L.v.y * dt; if (L.pos.y <= s && L.v.y < 0) { L.pos.y = Math.max(s, -0.1); L.v.set(0, 0, 0); L.rest = true; } }
    else if ((L.chk = (L.chk || rand(1)) - dt) < 0) { L.chk = 0.8; const s = Math.max(-0.1, W.supportAt(L.pos.x, L.pos.z, L.pos.y + 0.1)[0]); if (s < L.pos.y - 0.15) L.rest = false; }
    const d = (L.pos.x - cp.x) ** 2 + (L.pos.z - cp.z) ** 2; L.g.visible = d < 6400; if (!L.g.visible) continue; L.t += dt; L.g.position.copy(L.pos); const w = L.item.kind === 'weapon'; L.m.position.y = 0.42 + Math.sin(L.t * 2.2) * 0.07; L.m.rotation.set(0, L.t * 1.1, w ? 0.25 : 0, 'YXZ');
  }
  for (let i = G.chests.length - 1; i >= 0; i--) { const c = G.chests[i], d = (c.pos.x - cp.x) ** 2 + (c.pos.z - cp.z) ** 2; c.g.visible = d < 12100; if (c.falling) { c.pos.y -= 4.2 * dt; const s = Math.max(0, W.supportAt(c.pos.x, c.pos.z, c.pos.y)[0]); c.bal.rotation.y += dt * 0.4; c.g.visible = true; if (c.pos.y <= s) { c.pos.y = s; c.falling = false; G.fx.burst(c.pos, 14, { c: '#d9a878', v: 4, s0: 0.4, s1: 2, life: 1, a: 0.45 }); play('land', c.pos, 1); c.g.remove(c.bal); } continue; }
    if (c.open) { c.open += dt; c.lid.rotation.x = -1.9 * smooth(0, 0.35, c.open); if (c.open > 5) { const k = 1 - (c.open - 5) * 2; if (k <= 0) { G.scene.remove(c.g); G.chests.splice(i, 1); } else c.g.scale.setScalar(k); } } else if (d < 200 && (c.hum -= dt) < 0) { c.hum = 1.4; play('hum', c.pos); } }
}

// ---------- storm ----------
let wall;
export function initStorm() {
  if (!wall) {
    wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 96, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, uniforms: { uNoise: { value: getNoiseTex() }, uTime, uR: { value: 100 } },
      vertexShader: 'varying vec3 vW; varying vec2 vU; void main(){ vU = uv; vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vW; varying vec2 vU; uniform sampler2D uNoise; uniform float uTime, uR; void main(){ float a = vU.x * max( 4.0, floor( uR * 0.12 ) ), y = vW.y * 0.012;
        float n = texture2D( uNoise, vec2( a * 0.16 + uTime * 0.012, y * 0.22 - uTime * 0.014 ) ).r * 0.7 + texture2D( uNoise, vec2( a * 0.37 - uTime * 0.02, y * 0.6 - uTime * 0.03 ) ).g * 0.3;
        vec3 c = mix( vec3( 0.32, 0.10, 0.36 ), vec3( 0.98, 0.42, 0.55 ), smoothstep( 0.3, 0.75, n ) ); c += vec3( 1.0, 0.7, 0.6 ) * smoothstep( 0.62, 0.95, n ) * 0.3;
        float d = distance( cameraPosition, vW ), al = ( 0.46 + 0.32 * smoothstep( 0.3, 0.8, n ) ) * smoothstep( 1.0, 0.35, vU.y ) * smoothstep( 1.0, 9.0, d ); al += smoothstep( 5.0, 0.0, vW.y - 1.0 ) * 0.12; gl_FragColor = vec4( c, clamp( al, 0.0, 0.92 ) ); }` }));
    wall.renderOrder = 4; wall.frustumCulled = false;
  }
  G.scene.add(wall); G.storm = { x: 0, z: 0, r: 520, nx: 0, nz: 0, nr: 520, i: -1, state: 'hold', t: 0, dps: 1, tick: 0 }; wall.visible = false;
}
export const inStorm = (x, z) => G.storm.i >= 0 && Math.hypot(x - G.storm.x, z - G.storm.z) > G.storm.r;
export function nextRing() {
  const s = G.storm; s.i++; if (s.i >= STORM.length) { s.state = 'done'; return; } const S = STORM[s.i]; if (s.i === 0) s.r = 380; s.r0 = s.r; s.x0 = s.x; s.z0 = s.z;
  const a = rand(TAU), m = s.i === 0 ? 120 : Math.max(0, s.r - S.r) * 0.85, d = Math.sqrt(Math.random()) * m; s.nx = s.x + Math.cos(a) * d; s.nz = s.z + Math.sin(a) * d; s.nr = S.r; s.dps = S.dps; s.state = 'wait'; s.t = s.len = S.wait; G.hud.banner(s.i === 0 ? 'The storm is coming' : 'New safe circle', `Closes in ${S.wait} seconds`); play('horn');
  if (s.i > 0 && s.i < 4) supply();
}
export function stepStorm(dt) {
  const s = G.storm; if (s.state === 'hold' || s.state === 'done') { if (s.state === 'done') stormHurt(dt); return; } s.t -= dt;
  if (s.state === 'close') { const k = clamp(1 - s.t / s.len, 0, 1); s.r = lerp(s.r0, s.nr, k); s.x = lerp(s.x0, s.nx, k); s.z = lerp(s.z0, s.nz, k); }
  if (s.t <= 0) { if (s.state === 'wait') { s.state = 'close'; s.t = s.len = STORM[s.i].close; G.hud.banner('The storm is moving', 'Get inside the white circle'); play('horn'); } else nextRing(); }
  wall.visible = true; wall.position.set(s.x, -12, s.z); wall.scale.set(s.r, 190, s.r); wall.material.uniforms.uR.value = s.r; stormHurt(dt);
}
function stormHurt(dt) { const s = G.storm; s.tick += dt; if (s.tick < 1) return; s.tick -= 1; for (const f of G.fighters) if (f.alive && f.mode === 'ground' && inStorm(f.pos.x, f.pos.z)) hurt(f, s.dps, null, { storm: true }); }
function supply() { const s = G.storm, a = rand(TAU), d = rand(s.nr * 0.7), x = s.nx + Math.cos(a) * d, z = s.nz + Math.sin(a) * d; const c = addChest({ x, y: heightAt(x, z) + 85, z }, 2); c.falling = true; const g = new Geo(); g.add(sph(2, 18, 12), '#fff', { p: [0, 4.6, 0], s: [1, 1.15, 1], fn: (X, y, zz, k) => k.set(Math.floor((Math.atan2(zz, X) / TAU + 0.5) * 10) % 2 ? '#1f9a92' : '#f7efe0') }); for (const q of [[0.5, 0.3], [-0.5, 0.3], [0.5, -0.3], [-0.5, -0.3]]) g.add(cyl(0.02, 0.02, 2.4, 4), '#5c3620', { p: [q[0], 1.6, q[1]] }); c.bal = new THREE.Mesh(g.build(), itemMat); c.bal.castShadow = true; c.g.add(c.bal); G.hud.toast('A supply balloon is coming down'); G.hud.mark(c); }

// ---------- the sky ferry ----------
export function makeShip() {
  const g = new Geo(), S = 1; const R = [[-9, 0.4], [-8, 1.5], [-6, 2.5], [-3, 3.15], [0, 3.3], [3, 3.1], [6, 2.4], [8.2, 1.4], [9.4, 0.3]];
  const t = new Geo(); t.loft(R.map(([y, r]) => ({ y, rx: r, rz: r, c: '#fff' })), 20); const b = t.build(); g.add(b, '#fff', { r: [Math.PI / 2, 0, 0], p: [0, 4.6, 0], fn: (x, y, z, c) => c.set(Math.floor((Math.atan2(y - 4.6, x) / TAU + 0.5) * 12) % 2 ? '#d8433b' : '#f7e9cc') });
  for (const z of [-6, -2, 2, 6]) { const r = z === -6 || z === 6 ? 2.5 : 3.22; g.add(new THREE.TorusGeometry(r, 0.09, 6, 24), '#e0a73a', { p: [0, 4.6, z] }); }
  for (const a of [0, 1, 2, 3]) g.add(rbox(0.16, 2.6, 2.2, 0.06), '#1f9a92', { p: [Math.sin(a * Math.PI / 2 + 0.785) * 2.2, 4.6 + Math.cos(a * Math.PI / 2 + 0.785) * 2.2, -7.7], r: [0, 0, -(a * Math.PI / 2 + 0.785)] });
  g.add(rbox(2.2, 1.5, 6.4, 0.3), '#8a4a2a', { p: [0, -0.4, 0.3] }).add(rbox(2.4, 0.2, 6.8, 0.08), '#e0a73a', { p: [0, 0.35, 0.3] }).add(rbox(1.7, 0.9, 5, 0.12), '#f7e9cc', { p: [0, 0.8, 0.2] }); for (let i = 0; i < 5; i++) for (const x of [-0.87, 0.87]) g.add(rbox(0.06, 0.45, 0.6, 0.02), '#3c5a66', { p: [x, 0.86, -1.8 + i * 0.98] });
  for (const x of [-0.9, 0.9]) for (const z of [-2.4, 0.3, 3]) g.add(cyl(0.04, 0.04, 1.5, 5), '#5c3620', { p: [x, 1.4, z] }); for (const x of [-1.7, 1.7]) g.add(rbox(1.2, 0.12, 0.2, 0.04), '#5c3620', { p: [x * 0.8, -0.2, -1.6] }).add(cyl(0.3, 0.22, 0.9, 10), '#5a6468', { p: [x * 1.12, -0.2, -1.7], r: [Math.PI / 2, 0, 0] });
  const m = new THREE.Mesh(g.build(), itemMat); m.castShadow = true; const s = new THREE.Group(); m.scale.setScalar(1.7 * S); s.add(m); s.props = []; for (const x of [-1, 1]) { const pg = new Geo(); for (let i = 0; i < 3; i++) pg.add(rbox(0.16, 1.15, 0.05, 0.02), '#f7e9cc', { p: [Math.sin(i * 2.09) * 0.6, Math.cos(i * 2.09) * 0.6, 0], r: [0, 0, -i * 2.09] }); const pm = new THREE.Mesh(pg.build(), itemMat); pm.position.set(x * 1.9 * 1.7, -0.34, -2.3 * 1.7); pm.scale.setScalar(1.7); s.add(pm); s.props.push(pm); }
  s.pos = s.position; s.dir = new THREE.Vector3(0, 0, 1); return s;
}
export function launchShip() { const a = rand(TAU), o = rand(-90, 90), s = G.ship; s.dir.set(Math.sin(a), 0, Math.cos(a)); s.pos.set(-s.dir.x * 390 + s.dir.z * o, 138, -s.dir.z * 390 - s.dir.x * o); s.rotation.y = a; s.t = 0; s.speed = 27; s.visible = true; s.from = s.pos.clone(); }
export function stepShip(dt, t) { const s = G.ship; if (!s.visible) return; s.t += dt; s.pos.addScaledVector(s.dir, s.speed * dt); s.pos.y = 138 + Math.sin(t * 0.7) * 0.8; for (const p of s.props) p.rotation.z += dt * 22; if (s.t * s.speed > 900) s.visible = false; }
