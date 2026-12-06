// World debris: everything that breaks off or gets knocked about in the world, as real rigid bodies.
// Fence boards and posts, barrel staves, crate panels, rock chunks, scattered pebbles and dirt clods, and
// whole barrels, crates, hay bales and pumpkins that the thrown object shoves along and sends rolling.
//
// Built for phones:
// - pooling: every kind of piece has a fixed number of slots in one InstancedMesh (one draw call), reused
//   oldest-first; nothing is created or thrown away while playing
// - simplified collision shapes: a sphere, box corners or cylinder rims (a few points each)
// - fixed time steps (1/120 s) and sleeping: pieces that come to rest stop being simulated until something
//   wakes them (a hit, a blast nearby)
// - distance-based activation: only pieces near the action are simulated; far ones wait, frozen
import * as THREE from 'three';
import { G, V3, makeBody, integrateBody, collideGround, settleBody, exchange } from './physics.js';
import { WL } from './terrain.js';

const DSTEP = 1 / 120;
const ACT_R = 85;       // pieces further than this (m) from the action wait, frozen
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

export function createDebris({ scene, waterAt, splash, sfx, collideStatic, onBreak, onLand }) {
  const kinds = {}, list = [];
  const _m = new THREE.Matrix4(), _s = V3(1, 1, 1), _n = V3(0, 0, 0), _c = V3(0, 0, 0), _col = new THREE.Color();
  let acc = 0, soundT = 0, warmF = 2;

  // A kind of piece: its model, how many can exist at once, its collision shape (at scale 1) and its physics:
  // mass (kg at scale 1, grows with the cube of the scale), restitution e, grip mu, rolling resistance roll,
  // density (water: below 1 floats), air drag, how much the wind carries it (windK), whether the thrown
  // object can shove it (push), the impact (m/s) that breaks it (breakAt), its sound and how long it lasts.
  function addKind(name, geo, mat, cap, shape, props) {
    const mesh = new THREE.InstancedMesh(geo, mat, cap);
    // drawn only while a piece is out (but shown, all empty, for the first frame: so its shaders are compiled
    // while the game loads, not in the middle of the first big smash)
    mesh.frustumCulled = false; mesh.castShadow = !!props.shadow; mesh.receiveShadow = true; mesh.visible = true;
    for (let i = 0; i < cap; i++) { mesh.setMatrixAt(i, ZERO); if (props.tint) mesh.setColorAt(i, _col.set(0xffffff)); }
    scene.add(mesh);
    const K = { name, mesh, cap, next: 0, slots: [], nOn: 0, mass: 1, e: 0.3, mu: 0.6, roll: 2, density: 2.5, air: 0.15, windK: 0, life: 30, sound: 'wood', ...props };
    for (let i = 0; i < cap; i++) {
      const b = makeBody(shape, 1, { e: K.e, mu: K.mu, roll: K.roll });
      K.slots.push({ K, i, b, on: false, asleep: true, sleepT: 0, age: 0, s: 1, fade: 1, wet: false, data: null,
        base: b.pts ? b.pts.map(p => p.clone()) : null, baseSphere: b.sphere, baseR: b.R });
    }
    kinds[name] = K; list.push(K);
    return K;
  }
  function setScale(S, s) {
    const b = S.b;
    S.s = s;
    if (S.base) for (let i = 0; i < S.base.length; i++) b.pts[i].copy(S.base[i]).multiplyScalar(s);
    b.sphere = S.baseSphere * s; b.R = S.baseR * s; b.invI = 1 / (0.4 * b.R * b.R);
  }
  function free(S) {
    if (S.on && --S.K.nOn === 0) S.K.mesh.visible = false;
    S.on = false; S.asleep = true; S.data = null;
    S.K.mesh.setMatrixAt(S.i, ZERO); S.K.dirty = true;
  }
  // Puts a piece into the world (reusing the oldest one of its kind if all are in use).
  function spawn(name, pos, q, vel, w, opts = {}) {
    const K = kinds[name];
    if (!K) return null;
    let S = null;
    for (let k = 0; k < K.cap; k++) { const c = K.slots[(K.next + k) % K.cap]; if (!c.on) { S = c; break; } }
    if (!S) { S = K.slots[K.next]; free(S); }
    K.next = (S.i + 1) % K.cap;
    const b = S.b;
    setScale(S, opts.s || 1);
    b.pos.copy(pos); b.q.copy(q); b.vel.copy(vel); b.w.copy(w);
    b.touching = false; b.surf = null;
    if (!S.on && S.K.nOn++ === 0) K.mesh.visible = true;
    S.on = true; S.asleep = false; S.sleepT = 0; S.age = 0; S.fade = 1; S.wet = false; S.data = opts.data || null; S.life = opts.life || K.life;
    S.mass = K.mass * S.s ** 3;
    if (K.mesh.instanceColor) { K.mesh.setColorAt(S.i, _col.set(opts.color != null ? opts.color : 0xffffff)); K.mesh.instanceColor.needsUpdate = true; }
    draw(S);
    return S;
  }
  function draw(S) {
    const k = S.s * S.fade;
    S.K.mesh.setMatrixAt(S.i, _m.compose(S.b.pos, S.b.q, _s.set(k, k, k)));
    S.K.dirty = true;
  }
  function wake(S) { S.asleep = false; S.sleepT = 0; }

  // A hit on the ground or a wall: a knock, a click or a thud, by how hard (not too many at once).
  // (synth.js: a hollow plank, a stone's click, a muffled thud, a barrel's boom with its hoops ringing)
  const SOUNDS = { wood: 'wood', stone: 'stone', soft: 'soft', barrel: 'barrel' };
  function knock(S, v) {
    if (S.K.quiet || soundT > 0 || v < 2.5) return;
    soundT = 0.045;
    sfx.snd.knock(SOUNDS[S.K.sound] || 'wood', Math.min(1, v / 14) * Math.min(1, S.s * 1.5), S.b.pos);
  }

  // The water under a piece, looked up again only once it has moved a few centimetres (like its ground, in
  // physics.js): a pile of pieces at rest or rolling slowly no longer re-reads the terrain every step. And
  // all water lies at one level (WL): a piece above it can't be in any.
  function waterUnder(S, b) {
    let c = S.wc;
    if (!c) c = S.wc = { x: 1e9, z: 1e9, on: false, level: 0, fx: 0, fz: 0, frozen: false };
    if (b.pos.y - b.R > WL + 0.3) { c.x = 1e9; c.on = false; return null; }
    const dx = b.pos.x - c.x, dz = b.pos.z - c.z;
    if (dx * dx + dz * dz > 0.0016) {
      c.x = b.pos.x; c.z = b.pos.z;
      const w = waterAt(c.x, c.z);
      c.on = !!w;
      if (w) { c.level = w.level; c.fx = w.fx; c.fz = w.fz; c.frozen = w.frozen; }
    }
    return c.on ? c : null;
  }
  function step(S, h, W) {
    const b = S.b, K = S.K;
    b.vel.y -= G * h;
    if (!b.touching) {
      b.vel.multiplyScalar(Math.exp(-K.air * h));
      if (K.windK) { // light things are carried along by the wind (and its gusts)
        const k = Math.min(1, K.windK * h);
        b.vel.x += (W.x * W.z * 3 - b.vel.x) * k; b.vel.z += (W.y * W.z * 3 - b.vel.z) * k;
      }
    }
    integrateBody(b, h);
    // water: wood floats and drifts with the current, stone sinks; a splash going in
    const w = waterUnder(S, b);
    if (w && !w.frozen && b.pos.y - b.R * 0.4 < w.level) {
      if (!S.wet) { S.wet = true; splash(b.pos.x, b.pos.z, Math.min(1, Math.abs(b.vel.y) / 25) * Math.min(1, S.s), true); }
      const sub = Math.min(1, Math.max(0, (w.level - (b.pos.y - b.R)) / (2 * b.R)));
      b.vel.y += (G / K.density) * sub * h; // buoyancy: the water it pushes aside holds it up
      b.vel.multiplyScalar(Math.exp(-3 * sub * h)); b.w.multiplyScalar(Math.exp(-2 * h));
      const k = Math.min(1, 1.2 * h) * sub;
      b.vel.x += (w.fx - b.vel.x) * k; b.vel.z += (w.fz - b.vel.z) * k;
      if (K.density < 1) S.sleepT = 0; // floating pieces keep drifting
    } else if (S.wet && b.pos.y - b.R > (w ? w.level : -1e9) + 0.3) S.wet = false;
    const was = b.touching, vy = b.vel.y;
    const imp = collideGround(b);
    if (imp > 0 && !was) {
      knock(S, imp);
      if (onLand && imp > 4) onLand(S, imp, vy);
    }
    if (K.breakAt && imp > K.breakAt) { onBreak(S, imp); return; }
    if (K.push && collideStatic) { const v = collideStatic(b, S); if (v > 2) { knock(S, v); if (K.breakAt && v > K.breakAt) { onBreak(S, v); return; } } }
    if (settleBody(b, h, S)) S.asleep = true;
  }

  function update(dt, focus, W) {
    if (warmF > 0 && --warmF === 0) for (const K of list) if (!K.nOn) K.mesh.visible = false;
    soundT -= dt;
    acc = Math.min(acc + dt, DSTEP * 8);
    const n = Math.floor(acc / DSTEP + 1e-6);
    acc -= n * DSTEP;
    for (const K of list) {
      if (!K.nOn) continue;
      for (const S of K.slots) {
        if (!S.on) continue;
        S.age += dt;
        const b = S.b, dx = b.pos.x - focus.x, dz = b.pos.z - focus.z;
        if (dz < -220 || dz > 600) { free(S); continue; } // long left behind
        const near = dx * dx + dz * dz < ACT_R * ACT_R;
        if (!S.asleep && near) for (let k = 0; k < n && S.on && !S.asleep; k++) step(S, DSTEP, W);
        if (!S.on) continue;
        if (S.age > S.life && (S.asleep || !near)) { // old and settled: shrinks away into the ground
          S.fade -= dt * 1.2;
          if (S.fade <= 0) { free(S); continue; }
        }
        if ((!S.asleep && near) || S.fade < 1) draw(S);
      }
      if (K.dirty) { K.mesh.instanceMatrix.needsUpdate = true; K.dirty = false; }
    }
  }

  // The thrown object (body ob, mass m) runs into pieces: momentum passes between them by their masses,
  // so a rock sends a barrel rolling and kicks pebbles away, while a light ball bounces back off a crate.
  // Returns the hardest hit (closing speed, m/s).
  function hitBy(ob, m) {
    let hard = 0;
    for (const K of list) {
      if ((!K.push && !K.kick) || !K.nOn) continue;
      for (const S of K.slots) {
        if (!S.on || S.fade < 1) continue;
        const b = S.b, rs = ob.R + b.R * (K.push ? 0.85 : 0.9);
        _n.subVectors(ob.pos, b.pos);
        const d2 = _n.lengthSq();
        if (d2 > rs * rs) continue;
        const d = Math.sqrt(d2) || 1e-3;
        _n.divideScalar(d);
        // separate them (the light one moves more), then trade momentum at the touching point. Little loose
        // things (pebbles, chips, clods: kick kinds) are simply kicked away: they barely slow the throw.
        const mo = K.push ? m : Math.max(m, S.mass) * 25;
        const pen = rs - d, share = mo / (mo + S.mass);
        ob.pos.addScaledVector(_n, pen * (1 - share)); b.pos.addScaledVector(_n, -pen * share);
        _c.copy(b.pos).addScaledVector(_n, b.R * 0.85);
        const v = exchange(ob, mo, b, S.mass, _n, _c, K.e * 0.8 + 0.1, 0.3);
        if (v <= 0) continue;
        wake(S);
        b.vel.y += Math.min(3, v * 0.12); // a little hop: it doesn't just slide along the ground
        knock(S, v);
        hard = Math.max(hard, K.push ? v : 0);
        if (K.breakAt && v > K.breakAt) onBreak(S, v);
      }
    }
    return hard;
  }
  // A shock from an impact: pieces nearby are thrown up and away, more the closer they are.
  function blast(x, y, z, strength, r) {
    for (const K of list) {
      if (!K.nOn) continue;
      for (const S of K.slots) {
        if (!S.on) continue;
        const b = S.b, dx = b.pos.x - x, dz = b.pos.z - z, d = Math.hypot(dx, dz);
        if (d > r || Math.abs(b.pos.y - y) > r) continue;
        const k = strength * (1 - d / r) / Math.max(0.6, Math.cbrt(S.mass));
        wake(S);
        b.vel.x += (dx / (d || 1)) * k; b.vel.z += (dz / (d || 1)) * k; b.vel.y += k * 0.9;
        b.w.x += (Math.random() - 0.5) * k * 3; b.w.z += (Math.random() - 0.5) * k * 3;
      }
    }
  }
  function clear() { for (const K of list) { for (const S of K.slots) if (S.on) free(S); K.mesh.instanceMatrix.needsUpdate = true; K.dirty = false; } }
  function each(fn) { for (const K of list) for (const S of K.slots) if (S.on) fn(S); }
  function stats() {
    let on = 0, awake = 0;
    for (const K of list) for (const S of K.slots) if (S.on) { on++; if (!S.asleep) awake++; }
    return { on, awake };
  }
  return { addKind, spawn, update, hitBy, blast, clear, free, each, stats, kinds };
}
