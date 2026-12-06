// Discoveries: something worth finding every 50-100 m down the field, so the long stretches between the areas never
// feel the same: a secret treasure chest, an abandoned wooden cart, a giant mushroom, a golden tree, a hidden cave,
// a beehive and, now and then, a rare rainbow boost ring.
// The spots are fixed (the same in every game): spot k is about 75 m after the one before it, and its kind is picked
// for the area it is in (never the same kind twice in a row). world.js builds the solid parts with each chunk of the
// field (the cart, the hive, the mushroom, the tree, the cave and their collisions) and hands every spot here; this
// module adds the chest and the ring, the sparkles over whatever is still to be found, and what happens when a throw
// gets there: the reward (once per spot, ever), the banner the first time a kind is found, and each kind's own show.
import * as THREE from 'three';
import { biomeIndexAt } from './terrain.js';

// w: how likely each kind is in each area (Countryside, Forest, Desert, Snow Mountains, Fantasy World).
// base + perM x distance: the reward.
export const DISC = {
  chest: { icon: '🗝️', name: 'Secret chest', base: 160, perM: 1.6, w: [1, 1, 1, 1, 1], note: 'Tucked away in the bushes' },
  cart: { icon: '🛞', name: 'Abandoned cart', base: 40, perM: 0.3, w: [1.2, 1, 1, 0.8, 0.3], note: 'Smash it for more' },
  shroom: { icon: '🍄', name: 'Giant mushroom', base: 30, perM: 0.25, w: [1, 1.2, 0, 0, 1.3], note: 'A mega bounce' },
  goldtree: { icon: '🌳', name: 'Golden tree', base: 60, perM: 0.5, w: [0.9, 1, 0, 0, 1], note: 'Showers gold' },
  cave: { icon: '🕳️', name: 'Hidden cave', base: 80, perM: 0.6, w: [0.5, 0.8, 1.2, 1.1, 0.8], note: 'Gems and bats inside' },
  hive: { icon: '🐝', name: 'Beehive', base: 40, perM: 0.3, w: [1.1, 1, 0, 0, 0.6], note: 'Mind the bees' },
  ring: { icon: '🌈', name: 'Rainbow ring', base: 50, perM: 0.4, w: [0.3, 0.3, 0.4, 0.4, 0.55], note: 'Fly through for a huge boost' },
};
const KINDS = Object.keys(DISC);

const hash = (a, b) => {
  let h = Math.imul(a + 0x632be5ab, 0x9e3779b1) ^ Math.imul(b + 0x1b873593, 0x85ebca77);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
};
const FIRST = 55, GAP = 75, JIT = 25; // spot k at 55 + 75 (k - 1) m, give or take 12.5: 50 to 100 m apart
export const slotZ = k => FIRST + GAP * (k - 1) + (hash(k, 1) - 0.5) * JIT;
const kinds = [null];
function kindOf(k) {
  for (let j = kinds.length; j <= k; j++) {
    const bi = biomeIndexAt(slotZ(j)), prev = kinds[j - 1];
    let tot = 0;
    for (const t of KINDS) if (t !== prev) tot += DISC[t].w[bi];
    let r = hash(j, 2) * tot, pick = KINDS[0];
    for (const t of KINDS) { if (t === prev) continue; r -= DISC[t].w[bi]; if (r <= 0) { pick = t; break; } }
    kinds.push(j === 1 ? 'cart' : pick); // the first one, just down the field, is always the old cart
  }
  return kinds[k];
}
// The spots whose z is in [z0, z1): { k, type, z, side, u, v } (u and v: two more random numbers for the builder)
export function slotsIn(z0, z1) {
  const out = [];
  for (let k = Math.max(1, Math.floor((z0 - 68) / GAP) + 1); ; k++) {
    const z = slotZ(k);
    if (z >= z1) break;
    if (z >= z0) out.push({ k, type: kindOf(k), z, side: hash(k, 3) < 0.5 ? -1 : 1, u: hash(k, 4), v: hash(k, 5) });
  }
  return out;
}

const RING_R = 4.2;
const GEMS = ['#5ef0ff', '#ff6ad5', '#9b7bff', '#6bff9b', '#ffd84a'];

// ctx: scene, zones, emit, burst, sfx { beep, sweep, noiseBurst }, toast, banner, fmt, buildChest, getSave, persist,
// luck() (reward multiplier), reach() (extra pick-up radius, from the Magnet), kick(amount) (camera shake and zoom)
export function createDiscoveries(ctx) {
  const { scene, zones, emit, burst, sfx, toast, banner, fmt } = ctx;
  const live = new Map(); // spot k -> the spot (while its chunk is built)
  const _p = new THREE.Vector3(), _v = new THREE.Vector3(), _c = new THREE.Color();
  const book = () => { const s = ctx.getSave(); if (!s.disc) s.disc = { k: [], n: {} }; return s.disc; };
  let found = new Set(book().k);

  function add(d) {
    live.set(d.k, d);
    d.found = found.has(d.k); d.sp = Math.random() * 0.3; d.t = -1; d.fx = -1; d.swarm = 0; d.buzz = 0; d.hitRound = false;
    if (d.type === 'chest') {
      const c = ctx.buildChest();
      c.g.position.set(d.x, d.gy, d.z); c.g.rotation.y = d.yaw;
      c.beam.visible = false; // a secret: no beam of light, only the odd glint
      if (d.found) c.lid.rotation.x = -1.9; // opened before: it lies open and empty
      scene.add(c.g); d.chest = c;
    }
    if (d.type === 'ring') { const g = zones.makeRing(true); g.position.copy(d.c); scene.add(g); d.ring = g; d.ph = d.u * 6; }
  }
  function free(d) {
    if (d.chest) { scene.remove(d.chest.g); d.chest.free(); d.chest = null; }
    if (d.ring) scene.remove(d.ring);
    if (live.get(d.k) === d) live.delete(d.k);
  }

  // ---- finding one ----
  function find(o, d) {
    d.found = true; found.add(d.k);
    const B = book(), D = DISC[d.type], first = !B.n[d.type];
    B.k.push(d.k); B.n[d.type] = (B.n[d.type] || 0) + 1;
    ctx.persist();
    const v = Math.round((D.base + Math.max(0, d.z) * D.perM) * ctx.luck());
    o.bonus += v; (o.disc = o.disc || []).push(d.type);
    if (first) {
      banner(`${D.icon} ${D.name.toUpperCase()}!`, `New discovery · +${fmt(v)}`, 2600);
      [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => setTimeout(() => sfx.beep(f, 0.22, 'triangle', 0.05), i * 70));
    } else {
      toast(`${D.icon} ${D.name}! <b>+${fmt(v)}</b>`);
      [1046, 1318, 1568].forEach((f, i) => setTimeout(() => sfx.beep(f, 0.16, 'triangle', 0.04), i * 60));
    }
    burst(_p.copy(d.c), '#fff6c2', 24, 6, 0.35, 0.8);
    SHOW[d.type](o, d);
  }
  const SHOW = {
    chest(o, d) { // the lid flips back and gold sprays out
      d.t = 0; d.chest.beam.visible = true;
      sfx.noiseBurst(0.2, 'lowpass', 1200, 300, 0.12);
      ctx.kick(0.2);
    },
    cart(o, d) { // a puff of old dust and a creak
      burst(_p.copy(d.c), '#c9a273', 26, 4, 0.5, 1.1);
      sfx.sweep(260, 120, 0.4, 'sawtooth', 0.03); sfx.noiseBurst(0.25, 'lowpass', 700, 150, 0.1);
    },
    shroom(o, d) { // a cloud of glowing spores floats up
      for (let i = 0; i < 40; i++) emit(_p.set(d.c.x + (Math.random() - 0.5) * d.r, d.c.y + Math.random(), d.c.z + (Math.random() - 0.5) * d.r),
        _v.set((Math.random() - 0.5) * 2, 1 + Math.random() * 2.5, (Math.random() - 0.5) * 2), Math.random() < 0.5 ? '#ff9ad2' : '#fff1fa', 2.2, 0.2, 1.2);
    },
    goldtree(o, d) { d.fx = 0; sfx.noiseBurst(0.5, 'highpass', 5000, 2500, 0.06); },
    cave(o, d) { // bats stream out of the mouth, gems glitter in it
      d.fx = 0;
      for (const [i, col] of GEMS.entries()) burst(_p.copy(d.mouth).add(_v.set(0, 0.4 + i * 0.1, 0)), col, 8, 6, 0.3, 1);
      sfx.sweep(900, 200, 0.7, 'sine', 0.04); sfx.noiseBurst(0.6, 'bandpass', 600, 2400, 0.07);
    },
    hive(o, d) { if (d.swarm <= 0) swarm(o, d); },
    ring(o, d) { /* the boost itself is in ringCross */ },
  };
  // the bees come out (every time something gets close), and chase the throw for a little while
  function swarm(o, d) {
    d.swarm = 3; d.chase = o; d.buzz = 0;
    toast('🐝 Bzzz! The bees are after it!');
  }

  // ---- the throw: called every physics step with where it was and where it is now ----
  function step(o, p0, p1) {
    for (const d of live.values()) {
      if (d.gone || Math.abs(d.z - p1.z) > 16) continue;
      if (d.type === 'ring') { ringCross(o, d, p0, p1); continue; }
      if (d.found && d.type !== 'hive') continue;
      const dx = p1.x - d.c.x, dz = p1.z - d.c.z, r = d.r + ctx.reach();
      if (dx * dx + dz * dz > r * r || p1.y > d.gy + d.top + 8) continue; // close by, and low enough (not flying high over it)
      if (d.found) { if (d.swarm <= 0 && dx * dx + dz * dz < 9) swarm(o, d); continue; } // a hive found before: the bees still mind
      find(o, d);
    }
  }
  function ringCross(o, d, p0, p1) {
    if (d.hitRound || p0.z > d.c.z || p1.z < d.c.z || p1.z === p0.z) return;
    const t = (d.c.z - p0.z) / (p1.z - p0.z), x = p0.x + (p1.x - p0.x) * t, y = p0.y + (p1.y - p0.y) * t;
    if ((x - d.c.x) ** 2 + (y - d.ring.position.y) ** 2 > (RING_R + 0.6) ** 2) return;
    d.hitRound = true; d.t = 0;
    const b = o.body; // a much bigger shove than a gold ring, and a rainbow trail behind it
    b.vel.z += 20 + Math.abs(b.vel.z) * 0.15;
    b.vel.y = Math.max(b.vel.y, 0) + 11;
    b.vel.x *= 0.5;
    o.rainbowT = 2.5; o.rings = (o.rings || 0) + 1;
    toast('🌈 RAINBOW BOOST!');
    for (let i = 0; i < 6; i++) burst(_p.set(d.c.x, d.ring.position.y, d.c.z), _c.setHSL(i / 6, 1, 0.6).getStyle(), 10, 10, 0.4, 0.9);
    sfx.sweep(400, 2200, 0.5, 'triangle', 0.05); [1318, 1568, 2093].forEach((f, i) => setTimeout(() => sfx.beep(f, 0.2, 'sine', 0.04), i * 60));
    ctx.kick(0.3);
    if (!d.found) find(o, d);
  }
  // The object bounced on a mushroom: the giant one counts as found
  function bounced(o, tp) { if (tp.disc && !tp.disc.found && !tp.disc.gone) find(o, tp.disc); }

  // ---- every frame ----
  function update(dt, t, cam, o) {
    for (const d of live.values()) {
      if (d.chest) d.chest.g.visible = !d.gone;
      if (d.ring) d.ring.visible = !d.gone && !(d.t > 0.6);
      if (d.gone) continue;
      const near = Math.abs(d.z - cam.z) < 170;
      if (d.ring) {
        if (d.t >= 0) { d.t += dt; d.ring.scale.setScalar(1 + Math.min(1, d.t / 0.6) * 0.9); }
        else { d.ring.position.y = d.c.y + Math.sin(t * 1.3 + d.ph) * 0.35; d.ring.rotation.z = Math.sin(t * 0.7 + d.ph) * 0.08; d.ring.scale.setScalar(1); }
      }
      if (d.chest) chestAnim(d, dt, t);
      // what is still to be found glints now and then
      if (!d.found && near && d.type !== 'ring') {
        d.sp -= dt;
        if (d.sp <= 0) {
          d.sp = 0.14;
          const s = Math.min(d.r * 0.55, 3.5);
          emit(_p.set(d.c.x + (Math.random() - 0.5) * s, d.c.y + (Math.random() - 0.2) * s * 0.8, d.c.z + (Math.random() - 0.5) * s), _v.set(0, 0.7, 0), Math.random() < 0.5 ? '#ffffff' : '#ffe27a', 0.9, 0.3, 0.4);
        }
      }
      if (d.fx >= 0) {
        d.fx += dt;
        if (d.type === 'goldtree' && d.fx < 2) for (let i = 0; i < 3; i++) { // gold rains down from the leaves
          const a = Math.random() * 6.283, rr = Math.random() * d.r * 0.5;
          emit(_p.set(d.x + Math.cos(a) * rr, d.gy + 3.5 + Math.random() * 2.5, d.z + Math.sin(a) * rr), _v.set((Math.random() - 0.5) * 1.5, -0.5 - Math.random(), (Math.random() - 0.5) * 1.5), Math.random() < 0.7 ? '#ffd84a' : '#fff3b0', 1.4, 0.26, -6);
          if (Math.random() < 0.08) sfx.beep(1800 + Math.random() * 1600, 0.06, 'triangle', 0.02);
        }
        if (d.type === 'cave' && d.fx < 1.6) for (let i = 0; i < 2; i++) { // bats
          _v.copy(d.out).multiplyScalar(5 + Math.random() * 5).add(_p.set((Math.random() - 0.5) * 5, 2 + Math.random() * 4, (Math.random() - 0.5) * 5));
          emit(_p.copy(d.mouth).add(_c3.set((Math.random() - 0.5) * 1.5, Math.random() * 1.2, (Math.random() - 0.5) * 1.5)), _v, '#2a2333', 1.6, 0.38, 1.5);
          if (Math.random() < 0.06) sfx.beep(3200 + Math.random() * 1500, 0.04, 'square', 0.015);
        }
        if (d.fx > 2) d.fx = -1;
      }
      if (d.swarm > 0) { // the bees: around the hive, and around whatever disturbed it
        d.swarm -= dt; d.buzz -= dt;
        if (d.buzz <= 0) { d.buzz = 0.5; sfx.sweep(190, 240, 0.45, 'sawtooth', 0.02); }
        for (let i = 0; i < 2; i++) bee(_p.copy(d.c), 1.4);
        const ch = d.chase;
        if (ch && ch === o && d.swarm < 2.6) for (let i = 0; i < 2; i++) bee(_p.copy(ch.pos), 1.1);
      }
    }
    if (o && o.rainbowT > 0) { // the rainbow trail
      o.rainbowT -= dt;
      for (let i = 0; i < 3; i++) emit(o.pos, _v.set((Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1.5), _c.setHSL((t * 0.8 + i / 3) % 1, 1, 0.6).getStyle(), 0.8, 0.34, 0);
    }
  }
  const _c3 = new THREE.Vector3();
  function bee(at, spread) {
    emit(at.add(_c3.set((Math.random() - 0.5) * spread * 2, (Math.random() - 0.3) * spread * 1.6, (Math.random() - 0.5) * spread * 2)),
      _v.set((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 4), Math.random() < 0.5 ? '#2b2118' : '#ffcc33', 0.45, 0.14, 0);
  }
  function chestAnim(d, dt, t) {
    const c = d.chest;
    if (d.t >= 0) { // opening: the lid flips back, gold sprays out, a beam flashes up and fades
      d.t += dt;
      const k = Math.min(1, d.t / 0.35), back = 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2);
      c.lid.rotation.x = -1.9 * back;
      c.beam.visible = d.t < 1.2; c.beam.material.opacity = Math.max(0, 1 - d.t / 1.2);
      if (d.t < 1) for (let i = 0; i < 3; i++) emit(_p.set(d.x, d.gy + 1, d.z), _v.set((Math.random() - 0.5) * 5, 7 + Math.random() * 6, (Math.random() - 0.5) * 5), Math.random() < 0.7 ? '#ffd84a' : '#fff6c2', 1.3, 0.3, -14);
    } else if (!d.found) c.lid.rotation.x = Math.max(0, Math.sin(t * 4 + d.k)) * -0.05; // a faint rattle
  }

  // A new round: the rainbow rings are back, the bees settle
  function reset() {
    for (const d of live.values()) { d.hitRound = false; if (d.type === 'ring') d.t = -1; d.swarm = 0; d.chase = null; }
  }
  // (tests: forget everything found)
  function forget() { const B = book(); B.k = []; B.n = {}; found = new Set(); for (const d of live.values()) d.found = false; }

  return { add, free, step, bounced, update, reset, forget, get list() { return [...live.values()]; }, counts: () => book().n };
}
