// Arrows in flight: they arc, stick where they land, and can be picked up again. One draw call for the lot.
import * as THREE from 'three';
import { G, emit, sfx } from './g.js';
import { arrow } from './gear.js';
import { dist, march, setSkip, hitTerrain, hitShape } from './physics.js';
import { waterLevel } from './player.js';
import { hyp } from './util.js';

const MAX = 24, FALL = 16, V = () => new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(0.95, 0.95, 0.95), Z = new THREE.Vector3(0, 0, 1), D = V(), T = V(), P = V();
export class Arrows {
  constructor(scene, mat) { this.l = []; const m = this.m = new THREE.InstancedMesh(arrow(), mat, MAX); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
  // from the bow towards whatever the dot covers, lobbed just enough to get there
  shoot(eye, dir, k) {
    const pl = G.pl, yaw = pl.cam.yaw; setSkip((s) => s.nocam); let t = march(eye.x, eye.y, eye.z, dir.x, dir.y, dir.z, 170, 0.05); setSkip(null); T.copy(eye).addScaledVector(dir, Math.min(t, 170));
    for (const c of G.eco.close || []) { if (c.dead || c.gone || c.pal || c.hidden || c.rider) continue; const r = G.eco.size(c), x = c.x - eye.x, y = c.y + r.h - eye.y, z = c.z - eye.z, q = x * dir.x + y * dir.y + z * dir.z; if (q < 3 || q > t + r.r) continue; const off = Math.hypot(x - dir.x * q, y - dir.y * q, z - dir.z * q); if (off < r.r * 1.15 + q * 0.012) { t = q; T.set(c.x, c.y + r.h, c.z); } } // thumbs are not that steady
    P.set(pl.p.x + Math.sin(yaw) * 0.9, pl.p.y + 1.15, pl.p.z + Math.cos(yaw) * 0.9); const d = P.distanceTo(T), v = 36 + 40 * k, tm = Math.max(0.03, d / v), a = { p: P.clone(), v: T.clone().sub(P).divideScalar(tm), k, t: 0, from: P.clone(), live: 1 }; a.v.y += 0.5 * FALL * tm; if (d < 2.2) a.v.copy(dir).multiplyScalar(v);
    if (this.l.length >= MAX) this.l.shift(); this.l.push(a); sfx('swing', { v: 0.7 }); pl.cam.shake = Math.max(pl.cam.shake, 0.12); emit('shot'); return a;
  }
  update(dt) {
    const L = this.l; if (!L.length && !this.m.count) return; const pl = G.pl;
    for (const a of L) {
      a.t += dt; if (a.stuck) { if (a.t > 0.4 && !pl.van && hyp(hyp(pl.p.x - a.p.x, pl.p.z - a.p.z), pl.p.y + 0.8 - a.p.y) < 2.4) { a.gone = 1; G.inv.add('arrow', 1); sfx('pick'); } else if (a.t > 120) a.gone = 1; continue; }
      const n = Math.max(1, Math.ceil(a.v.length() * dt / 0.9)), h = Math.min(dt, 0.05) / n;
      for (let i = 0; i < n && !a.stuck && !a.gone; i++) {
        a.v.y -= FALL * h; a.p.addScaledVector(a.v, h); const p = a.p; D.copy(a.v).normalize();
        if (a.live) { const c = G.eco.near(p.x, p.y, p.z, 0.5, (q) => !q.pal && !q.hidden); if (c) { G.eco.hit(c, 2.5 + 4.5 * a.k, 'player', { x: D.x, z: D.z }); sfx('thud', { v: 0.5 }); G.fx.emit(p.x, p.y, p.z, { n: 8, color: '#ffe9c0', size: 0.2, speed: 4, up: 2, g: 9 }); emit('bullseye'); if (Math.random() < 0.65) { a.live = 0; a.v.set(-D.x * 2, 2, -D.z * 2); } else a.gone = 1; break; } }
        if (p.y < waterLevel(p.x, p.y, p.z)) { a.gone = 1; sfx('drip'); G.wat.hit(p.x, p.z, 0.6); G.fx.emit(p.x, p.y + 0.3, p.z, { n: 9, color: '#d8f2ff', size: 0.24, speed: 3, up: 4, g: 12 }); break; }
        if (dist(p.x + D.x * 0.45, p.y + D.y * 0.45, p.z + D.z * 0.45) < 0.06) { a.stuck = 1; a.t = 0; if (!hitTerrain && hitShape?.item) G.sway.poke(hitShape.item, D.x, D.z, 9 * a.k); if (a.live) { sfx(hitTerrain ? 'thud' : 'clack', { v: 0.5 }); G.fx.emit(p.x, p.y, p.z, { n: 6, color: hitTerrain ? '#a98a5e' : '#e8d2a4', size: 0.2, speed: 3, up: 2, g: 9 }); if (a.from.distanceTo(p) > 30) emit('farshot'); } }
      }
      if (a.t > 8 && !a.stuck) a.gone = 1; if (a.v.lengthSq() > 4 && !a.stuck) a.q = (a.q || new THREE.Quaternion()).setFromUnitVectors(Z, D.copy(a.v).normalize());
    }
    this.l = L.filter((a) => !a.gone); this.l.forEach((a, i) => this.m.setMatrixAt(i, M.compose(a.p, a.q || Q, S))); this.m.count = this.l.length; this.m.visible = this.l.length > 0; this.m.instanceMatrix.needsUpdate = true;
  }
}
