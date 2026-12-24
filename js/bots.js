// Computer players. They loot, roam, fight, heal, build cover and run from the storm.
import * as THREE from './vendor/three.module.min.js';
import { G, DIFF } from './core.js';
import { clamp, rand, pick, angDiff, dampAng, TAU } from './util.js';
import { heightAt, POIS, HALF } from './terrain.js';
import * as W from './world.js';
import { WEAPONS, USES, rollWeapon, makeAmmo } from './items.js';
import { route } from './nav.js';
import { openChest, takeLoot, inStorm, plan, build, castAll } from './rules.js';

const A = ['Sandy', 'Rusty', 'Dizzy', 'Lucky', 'Quiet', 'Thirsty', 'Grumpy', 'Copper', 'Midnight', 'Sneaky', 'Dusty', 'Wobbly', 'Turbo', 'Salty', 'Jolly', 'Rowdy', 'Mellow', 'Crooked', 'Silver', 'Brisk'];
const B = ['Boots', 'Quiver', 'Coyote', 'Gecko', 'Lantern', 'Tumbleweed', 'Biscuit', 'Fletcher', 'Raven', 'Canteen', 'Mule', 'Bolt', 'Saddle', 'Mesa', 'Jackrabbit', 'Pickaxe', 'Cactus', 'Whistle', 'Condor', 'Skillet'];
export function botNames(n) { const s = new Set(); while (s.size < n) s.add(pick(A) + pick(B) + (Math.random() < 0.4 ? (rand(99) | 0) : '')); return [...s]; }

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
const BEST = { shotgun: [0, 12], smg: [3, 28], pistol: [6, 40], rifle: [12, 85], crossbow: [14, 95], boom: [12, 55], sniper: [38, 170] };

export class Brain {
  constructor(f) {
    this.f = f; f.brain = this; this.skill = clamp(rand(0.15, 0.95), 0, 1); this.drop = pick(POIS); { const a = rand(TAU), wild = Math.random() < 0.3, d = wild ? rand(this.drop.r + 20, this.drop.r + 90) : rand(this.drop.r); this.goal = { x: clamp(this.drop.x + Math.cos(a) * d, 60 - HALF, HALF - 60), z: clamp(this.drop.z + Math.sin(a) * d, 60 - HALF, HALF - 60) }; } this.path = null; this.pathT = 0;
    this.think = rand(0.4); this.target = null; this.seen = 0; this.lost = 0; this.side = 1; this.sideT = 0; this.stuck = 0; this.chk = 0.5; this.last = new THREE.Vector3(); this.bad = new Map(); this.buildCd = 0; this.err = rand(100); this.dodge = 0; this.acc = 0; this.job = null; this.breakT = 0; this.burst = 0;
  }
  onHurt(src) {
    const f = this.f; if (!src.alive || src === f) return; this.alert = src; this.alertT = 4;
    if (!this.target || (this.target !== src && f.pos.distanceTo(src.pos) < f.pos.distanceTo(this.target.pos))) { this.target = src; this.seen = 0.15; this.lost = 0; }
    if (this.buildCd <= 0 && f.grounded && Math.random() < this.skill * 0.75 + 0.1) this.cover(src);
  }
  cover(src) { const f = this.f, m = this.mat(); if (!m) return; const yaw = Math.atan2(src.pos.x - f.pos.x, src.pos.z - f.pos.z); if (build(f, 'wall', m, plan(f, 'wall', yaw, 0))) { this.buildCd = rand(1.6, 4) / (0.5 + this.skill); if (this.skill > 0.55 && Math.random() < 0.5 && f.pos.distanceTo(src.pos) < 45) this.ramp = { yaw, t: 0.35 }; if (f.hp < 60) this.hide = 2.6; } }
  mat() { const m = this.f.mats; return m.wood >= 10 ? 'wood' : m.stone >= 10 ? 'stone' : m.metal >= 10 ? 'metal' : null; }

  update(dt) {
    const f = this.f; if (!f.alive) return;
    // Far away and unbothered: think less often.
    const cam = G.camera.position, far = !this.target && (f.pos.x - cam.x) ** 2 + (f.pos.z - cam.z) ** 2 > 16900; this.acc += dt; if (far && this.acc < 0.09) return false; dt = Math.min(0.12, this.acc); this.acc = 0;
    f.wish.x = f.wish.z = 0; f.wish.dive = 0; f.aim = f.sprint = f.crouch = false; this.buildCd -= dt;
    if (f.mode === 'ship') this.ride(); else if (f.mode !== 'ground') this.glide(dt); else this.ground(dt);
    f.step(dt); return true;
  }
  ride() { const s = G.ship, dx = this.goal.x - s.pos.x, dz = this.goal.z - s.pos.z, along = dx * s.dir.x + dz * s.dir.z; if (s.t > 2.5 && (along < rand(20, 60) || s.t * s.speed > 720)) this.f.jumpShip(); }
  glide(dt) { const f = this.f, dx = this.goal.x - f.pos.x, dz = this.goal.z - f.pos.z, d = Math.hypot(dx, dz) || 1; if (d > 2) { f.wish.x = dx / d; f.wish.z = dz / d; } f.wish.dive = f.mode === 'sky' && d < 60 ? 0.8 : 0; f.yaw = dampAng(f.yaw, Math.atan2(dx, dz), 3, dt); this.landT = 0; }

  ground(dt) {
    const f = this.f, st = G.storm; this.landT = (this.landT || 0) + dt; this.alertT = (this.alertT || 0) - dt; this.hide = (this.hide || 0) - dt;
    if (f.autoR > 0 && (f.autoR -= dt) <= 0) f.reload();
    if ((this.think -= dt) <= 0) { this.think = rand(0.22, 0.42); this.decide(); }
    if (this.landT > 9 + this.skill * 6 && !f.inv.some((i) => i?.kind === 'weapon')) { f.take(rollWeapon()); f.mats.wood += 60; } // never leave a bot unarmed for long
    const t = this.target; if (t) this.fight(dt, t); else this.travel(dt);
    if (this.ramp && (this.ramp.t -= dt) < 0) { const m = this.mat(); if (m) build(f, 'ramp', m, plan(f, 'ramp', this.ramp.yaw, 0)); this.ramp = null; }
    // Stuck? Hop, then break it, then climb it, then give up.
    if ((this.chk -= dt) <= 0) {
      this.chk = 0.5; const want = Math.hypot(f.wish.x, f.wish.z) > 0.5, moved = Math.hypot(this.last.x - f.pos.x, this.last.z - f.pos.z); this.last.copy(f.pos);
      if (want && moved < 0.7) { this.stuck++; if (f.grounded) f.wish.jump = true; if (this.stuck >= 2 && f.bump && !t) this.breakT = 1.6; else if (this.stuck >= 2 && f.steep) { const m = this.mat(); if (m) build(f, 'ramp', m, plan(f, 'ramp', Math.atan2(f.wish.x, f.wish.z), 0)); else f.mats.wood += 10; } if (this.stuck === 3) this.path = null; if (this.stuck > 4) { this.path = null; this.dodge = 1.1; this.dodgeA = rand(TAU); } if (this.stuck > 8) { this.stuck = 0; if (this.job) this.bad.set(this.job.ref, G.time + 40); this.job = null; this.goal = this.roam(); } } else this.stuck = Math.max(0, this.stuck - 1);
    }
  }
  roam() { const s = G.storm; for (let n = 0; n < 12; n++) { let x, z; if (s.i < 0) { const p = pick(POIS); x = p.x + rand(-40, 40); z = p.z + rand(-40, 40); if (n < 8 && Math.hypot(x - this.f.pos.x, z - this.f.pos.z) > 170) continue; } else { const a = rand(TAU), r = Math.sqrt(Math.random()) * s.nr * 0.8; x = s.nx + Math.cos(a) * r; z = s.nz + Math.sin(a) * r; } if (heightAt(x, z) > 0.8) return { x, z }; } return { x: s?.nx || 0, z: s?.nz || 0 }; }
  sees(o) { const f = this.f; f.eye(v1); v2.set(o.pos.x, o.pos.y + 1.2, o.pos.z); if (W.clearLine(v1, v2)) return true; v2.y += 0.45; return W.clearLine(v1, v2); }

  decide() {
    const f = this.f, st = G.storm; let best = null, bs = 1e9;
    const armed = f.inv.some((i) => i?.kind === 'weapon'), range = !armed ? 9 : this.landT < 22 ? 24 : 48 + this.skill * 45;
    for (const o of G.fighters) {
      if (o === f || !o.alive || o.mode === 'ship' || o.mode === 'sky') continue; const dx = o.pos.x - f.pos.x, dz = o.pos.z - f.pos.z, d = Math.hypot(dx, dz, o.pos.y - f.pos.y); if (d > range * (o.noise > 0 ? 1.5 : 1)) continue;
      const known = o === this.target || o === this.alert && this.alertT > 0, facing = Math.abs(angDiff(f.yaw, Math.atan2(dx, dz))) < 1.15; if (!known && !facing && d > 7 && o.noise <= 0) continue; if (!known && o.crouch && d > 25) continue;
      let s = d * (o === this.target ? 0.6 : 1); if (o === G.player && !known) { let n = 0; for (const b of G.fighters) if (b.brain?.target === o && b.alive) n++; if (n >= 2) continue; if (G.time - (o.landed || 0) < 12) s *= 2.5; }
      if (s < bs) { bs = s; best = o; }
    }
    if (best && this.sees(best)) { if (best !== this.target) { this.target = best; this.seen = 0; } this.lost = 0; this.lastSeen = best.pos.clone(); }
    else if (this.target) { if (!this.target.alive || ++this.lost > 9) { this.target = null; if (this.lastSeen && Math.random() < this.skill) this.goal = { x: this.lastSeen.x, z: this.lastSeen.z }; } }
    if (this.target) return;
    // Storm first, then loot, then wander.
    const need = Math.hypot(f.pos.x - st.nx, f.pos.z - st.nz) - st.nr * 0.85; if (st.i >= 0 && need > 0 && (st.state === 'close' || st.t < need / 5 + 14 || inStorm(f.pos.x, f.pos.z))) { if (!this.run || Math.hypot(this.goal.x - st.nx, this.goal.z - st.nz) > st.nr) this.goal = this.roam(); this.run = true; this.job = null; return; } this.run = false;
    if (this.job && (this.job.loot ? !G.loot.includes(this.job.ref) : this.job.ref.open)) this.job = null;
    if (!this.job) {
      const w = f.inv.filter((i) => i?.kind === 'weapon').length, free = f.inv.includes(null); let bd = w ? 32 : 60;
      for (const c of G.chests) { if (c.open || c.falling || this.bad.get(c) > G.time) continue; const d = Math.hypot(c.pos.x - f.pos.x, c.pos.z - f.pos.z) + Math.abs(c.pos.y - f.pos.y) * 5; if (d < bd) { bd = d; this.job = { ref: c, pos: c.pos }; } }
      if (free) for (const L of G.loot) { const k = L.item.kind; if (k === 'mat' || k === 'ammo' || (k === 'weapon' && w >= 3) || this.bad.get(L) > G.time) continue; const d = (Math.hypot(L.pos.x - f.pos.x, L.pos.z - f.pos.z) + Math.abs(L.pos.y - f.pos.y) * 5) * (k === 'weapon' && !w ? 0.5 : 1); if (d < bd) { bd = d; this.job = { ref: L, pos: L.pos, loot: true }; } }
    }
    if (!this.job && Math.hypot(this.goal.x - f.pos.x, this.goal.z - f.pos.z) < 4) { this.goal = this.roam(); this.rest = Math.random() < 0.35 ? rand(1, 3.5) : 0; }
  }
  heal() {
    const f = this.f; if (f.useT > 0) return true; const i = f.inv.findIndex((x) => x?.kind === 'use' && ((USES[x.id].use === 'heal' && f.hp < USES[x.id].cap - 10 && f.hp < 85) || (USES[x.id].use === 'shield' && f.shield < USES[x.id].cap - 5))); if (i < 0) return false; f.select(i + 1); return f.beginUse();
  }
  move(x, z, sprint, dt, face = true) {
    const f = this.f; let dx = x - f.pos.x, dz = z - f.pos.z; const d = Math.hypot(dx, dz) || 1, P = this.path; this.pathT -= dt;
    if (d > 9) {
      if (!P || Math.hypot(P.gx - x, P.gz - z) > 6 || this.pathT < 0) { const r = route(f.pos.x, f.pos.z, x, z); if (r !== undefined) { this.path = r || []; this.path.gx = x; this.path.gz = z; this.path.i = 0; this.pathT = rand(9, 14); } }
      if (P && Math.hypot(P.gx - x, P.gz - z) < 6 && P.length) { while (P.i < P.length - 1 && Math.hypot(P[P.i].x - f.pos.x, P[P.i].z - f.pos.z) < 1.5) P.i++; dx = P[P.i].x - f.pos.x; dz = P[P.i].z - f.pos.z; if (P.i === P.length - 1 && !P.reached && Math.hypot(dx, dz) < 3) { this.path = null; this.lostWay = true; } }
    }
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (this.dodge > 0) { this.dodge -= dt; dx = Math.cos(this.dodgeA); dz = Math.sin(this.dodgeA); }
    f.wish.x = dx; f.wish.z = dz; f.sprint = sprint; if (face) f.yaw = dampAng(f.yaw, Math.atan2(dx, dz), 9, dt); return d;
  }
  travel(dt) {
    const f = this.f; f.pitch *= 0.9; if (f.item?.kind === 'weapon' && f.item.mag < WEAPONS[f.item.id].mag * 0.5) f.reload();
    if (this.breakT > 0) { this.breakT -= dt; f.select(0); const b = f.bump || this.brk; this.brk = b; if (b && !b.dead) { const yaw = Math.atan2(b.x - f.pos.x, b.z - f.pos.z); f.yaw = dampAng(f.yaw, yaw, 12, dt); const g = this.job?.pos || this.goal; f.wish.x = (g.x - f.pos.x) * 0.2; f.wish.z = (g.z - f.pos.z) * 0.2; const L = Math.hypot(f.wish.x, f.wish.z) || 1; f.wish.x /= L; f.wish.z /= L; v3.set(b.x - f.pos.x, 0, b.z - f.pos.z).normalize(); const face = b.piece ? v3.set(Math.sin(f.yaw), -0.1, Math.cos(f.yaw)) : v3; f.attack(v3.copy(face).normalize()); return; } this.breakT = 0; this.brk = null; }
    if (!this.run && this.alertT < 0 && this.heal()) { f.crouch = true; return; }
    if (this.lostWay) { this.lostWay = false; if (this.job) { this.bad.set(this.job.ref, G.time + 60); this.job = null; } else this.goal = this.roam(); }
    if (this.rest > 0 && !this.run) { this.rest -= dt; f.yaw += Math.sin(G.time * 0.8 + this.err) * dt * 1.2; return; }
    if (this.job) { const p = this.job.pos, d = this.move(p.x, p.z, false, dt); if (d < 1.7 && Math.abs(p.y - f.pos.y) < 2) { if (this.job.loot) { if (f.take(this.job.ref.item)) takeLoot(this.job.ref); else this.bad.set(this.job.ref, G.time + 99); this.job = null; } else { f.wish.x = f.wish.z = 0; this.openT = (this.openT || 0) + dt; if (this.openT > 0.8) { openChest(this.job.ref, f); this.job = null; this.openT = 0; } } } else if (d < 1.2) { this.bad.set(this.job.ref, G.time + 60); this.job = null; } return; }
    if (f.sel === 0 || f.item?.kind === 'use') this.arm(30);
    // Chop something on the way now and then.
    if (!this.run && f.mats.wood < 60 && (this.chop = (this.chop || rand(8)) - dt) < 0) { let b = 7, p = null; for (const q of W.props) { const d = Math.hypot(q.x - f.pos.x, q.z - f.pos.z); if (d < b) { b = d; p = q; } } if (p) { if (b < (p.d.r || 0.7) * p.s + 1.5) { f.select(0); f.yaw = dampAng(f.yaw, Math.atan2(p.x - f.pos.x, p.z - f.pos.z), 12, dt); f.attack(v3.set(p.x - f.pos.x, 0, p.z - f.pos.z).normalize()); if (this.chop < -5) this.chop = rand(10, 25); } else this.move(p.x, p.z, false, dt); return; } this.chop = 6; }
    this.move(this.goal.x, this.goal.z, this.run || this.skill > 0.5, dt);
  }
  arm(d) { const f = this.f; let b = -1, s = -1e9; f.inv.forEach((it, i) => { if (it?.kind !== 'weapon') return; const [a, z] = BEST[it.id], k = it.rarity * 4 - (d < a ? (a - d) * 2 : d > z ? (d - z) * 1.5 : 0) + (it.mag > 0 ? 6 : 0) + (f.sel === i + 1 ? 5 : 0); if (k > s) { s = k; b = i; } }); if (b >= 0) f.select(b + 1); return b >= 0; }
  fight(dt, t) {
    const f = this.f, dx = t.pos.x - f.pos.x, dz = t.pos.z - f.pos.z, d = Math.hypot(dx, dz), D = f.bot && !t.bot ? DIFF[G.diff] : DIFF.normal; this.seen += dt;
    if (this.hide > 0 && this.lost > 0 && this.heal()) { f.crouch = true; return; }
    if (!this.arm(d)) { // unarmed: rush if close, otherwise run for a weapon
      f.select(0); if (d < 9) { this.move(t.pos.x, t.pos.z, true, dt); if (d < 2.4) f.attack(v3.set(dx, t.pos.y - f.pos.y, dz).normalize()); } else { this.target = null; this.travel(dt); } return;
    }
    const it = f.item, w = WEAPONS[it.id], [a, z] = BEST[it.id], pref = clamp((a + z) * 0.4, 5, 40); if (it.mag <= 0) f.reload();
    f.yaw = dampAng(f.yaw, Math.atan2(dx, dz), 10 + this.skill * 8, dt);
    if ((this.sideT -= dt) <= 0) { this.sideT = rand(0.5, 1.6); this.side = Math.random() < 0.18 ? 0 : -this.side || 1; if (d < 30 && Math.random() < this.skill * 0.35) f.wish.jump = true; }
    const push = this.lost > 1 ? 1 : d > pref * 1.25 ? 1 : d < pref * 0.5 ? -0.8 : 0, ux = dx / (d || 1), uz = dz / (d || 1); f.wish.x = ux * push - uz * this.side * 0.8; f.wish.z = uz * push + ux * this.side * 0.8; if (this.lost > 1 && this.lastSeen) { this.move(this.lastSeen.x, this.lastSeen.z, true, dt); return; }
    const S = G.storm; if (S.i >= 0 && inStorm(f.pos.x, f.pos.z)) { f.wish.x = S.nx - f.pos.x; f.wish.z = S.nz - f.pos.z; }
    f.aim = d > 12; const react = (0.75 - this.skill * 0.45) * D.react; if (this.seen < react || this.lost > 0) return;
    // Aim with a wandering error that settles the longer the target stays in view.
    const T = G.time * 1.7 + this.err, spd = Math.hypot(t.vel.x, t.vel.z), e = (0.017 + 0.05 * (1 - this.skill)) * D.aim * (1 + spd * 0.055) * (0.75 + 1.1 * Math.exp(-(this.seen - react) * 1.1)) * (d < 8 ? 1.5 : 1);
    const lead = w.type === 'bolt' ? d / w.speed : 0; v2.set(t.pos.x + t.vel.x * lead * 0.9, t.pos.y + (t.crouch ? 0.8 : w.splash ? 0.3 : 1.15) + (w.drop || 0) * 0.5 * lead * lead, t.pos.z + t.vel.z * lead * 0.9).sub(f.eye(v1)).normalize();
    const yaw = Math.atan2(v2.x, v2.z) + (Math.sin(T * 1.9) + Math.sin(T * 4.3 + 1) * 0.6) * e, pit = Math.asin(clamp(v2.y, -1, 1)) + (Math.sin(T * 2.3 + 2) + Math.sin(T * 5.1) * 0.5) * e * 0.7; f.pitch = pit;
    if (d > z * 1.5 || (this.burst -= dt) < -0.9) { this.burst = rand(0.5, 1.5); } if (this.burst < 0 && w.auto && d > 18) return;
    if (w.splash && d < 7) return; const shot = f.attack(v3.set(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)));
    if (shot && !w.auto) f.cool += rand(0.05, 0.4) * (1.3 - this.skill);
  }
}
