// Particles, flying debris, tracers and shock rings. Everything is pooled.
import * as THREE from './vendor/three.module.min.js';
import { heightAt } from './terrain.js';
import { rand, TAU, clamp, pick } from './util.js';

const MAXP = 700, _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), _d = new THREE.Vector3();

class Puffs {
  constructor(scene, add) {
    this.n = 0; this.P = []; const g = new THREE.BufferGeometry();
    this.a = new Float32Array(MAXP * 3); this.c = new Float32Array(MAXP * 4); this.z = new Float32Array(MAXP * 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.a, 3)); g.setAttribute('col', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('sz', new THREE.BufferAttribute(this.z, 2));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uH: { value: 600 } },
      vertexShader: 'attribute vec4 col; attribute vec2 sz; varying vec4 vC; varying float vK; uniform float uH; void main(){ vC = col; vK = sz.y; vec4 mv = modelViewMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * mv; gl_PointSize = min( 420.0, sz.x * projectionMatrix[1][1] * uH / -mv.z ); }',
      fragmentShader: `varying vec4 vC; varying float vK; void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; float r = length( p ), a;
        if ( vK < 0.5 ) a = smoothstep( 1.0, 0.25, r ); else if ( vK < 1.5 ) a = smoothstep( 1.0, 0.85, r ); else { float an = atan( p.y, p.x ); a = smoothstep( 0.55 + 0.45 * abs( cos( an * 2.5 + vK ) ), 0.0, r ) * 1.4; }
        if ( a < 0.02 ) discard; gl_FragColor = vec4( vC.rgb, vC.a * a ); }`,
    });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 6; scene.add(this.pts); this.g = g;
  }
  add(o) { if (this.P.length >= MAXP) this.P.shift(); this.P.push(o); }
  step(dt) {
    const P = this.P; let n = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; p.t += dt; if (p.t >= p.life) continue;
      p.vy -= (p.g || 0) * dt; const d = Math.exp(-(p.drag || 0) * dt); p.vx *= d; p.vy *= d; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      P[n] = p; const k = p.t / p.life;
      this.a[n * 3] = p.x; this.a[n * 3 + 1] = p.y; this.a[n * 3 + 2] = p.z; this.c[n * 4] = p.r; this.c[n * 4 + 1] = p.gr; this.c[n * 4 + 2] = p.b; this.c[n * 4 + 3] = p.a * (p.pop ? 1 - k * k : Math.min(1, k * 8) * (1 - k)); this.z[n * 2] = p.s0 + (p.s1 - p.s0) * Math.sqrt(k); this.z[n * 2 + 1] = p.k; n++;
    }
    P.length = n; this.g.setDrawRange(0, n); for (const k of ['position', 'col', 'sz']) this.g.attributes[k].needsUpdate = true;
  }
}

export class FX {
  constructor(scene) {
    this.scene = scene; this.soft = new Puffs(scene, false); this.glow = new Puffs(scene, true); this.shakeAt = () => {};
    this.bits = []; this.N = 260;
    this.im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), this.N); this.im.frustumCulled = false; this.im.castShadow = true; this.im.count = 0; this.im.setColorAt(0, _c.set('#fff')); scene.add(this.im);
    this.tr = []; this.TN = 80; const tg = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5);
    this.tm = new THREE.InstancedMesh(tg, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }), this.TN); this.tm.frustumCulled = false; this.tm.count = 0; this.tm.setColorAt(0, _c); scene.add(this.tm);
    this.rings = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.72, 1, 40), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false, blending: THREE.AdditiveBlending })); m.visible = false; m.renderOrder = 5; scene.add(m); return { m, t: 1, life: 1 }; });
    this.quality = 1;
  }
  puff(x, y, z, o = {}) {
    _c.set(o.c || '#d9b48c').convertLinearToSRGB();
    (o.glow ? this.glow : this.soft).add({ x, y, z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, g: o.g || 0, drag: o.drag ?? 2, t: 0, life: o.life || 0.7, s0: o.s0 || 0.3, s1: o.s1 ?? 1.2, r: _c.r, gr: _c.g, b: _c.b, a: o.a ?? 0.5, k: o.k || 0, pop: o.pop });
  }
  burst(p, n, o = {}) { n = Math.ceil(n * this.quality); const v = o.v ?? 3; for (let i = 0; i < n; i++) { const a = rand(TAU), u = rand(-0.4, 1), r = Math.sqrt(1 - Math.min(1, u * u)); this.puff(p.x + rand(-1, 1) * (o.area || 0.1), p.y + rand(-1, 1) * (o.area || 0.1), p.z + rand(-1, 1) * (o.area || 0.1), { ...o, c: Array.isArray(o.c) ? pick(o.c) : o.c, vx: Math.cos(a) * r * v * rand(0.4, 1), vy: u * v * rand(0.4, 1) + (o.up || 0), vz: Math.sin(a) * r * v * rand(0.4, 1), life: (o.life || 0.6) * rand(0.7, 1.3) }); } }
  debris(p, n, colors, o = {}) {
    n = Math.ceil(n * this.quality);
    for (let i = 0; i < n; i++) {
      if (this.bits.length >= this.N) this.bits.shift();
      const s = (o.s || 0.22) * rand(0.5, 1.4), v = o.v || 4;
      this.bits.push({ x: p.x + rand(-1, 1) * (o.w || 0.4), y: p.y + rand(-1, 1) * (o.h || 0.4), z: p.z + rand(-1, 1) * (o.w || 0.4), vx: rand(-1, 1) * v + (o.dx || 0), vy: rand(0.3, 1.2) * v, vz: rand(-1, 1) * v + (o.dz || 0), rx: rand(6), ry: rand(6), wx: rand(-9, 9), wy: rand(-9, 9), s: [s * rand(0.5, 1.8), s * rand(0.4, 0.8), s], c: new THREE.Color(pick(colors)).multiplyScalar(rand(0.8, 1.1)), t: 0, life: rand(0.9, 1.7), hit: 0 });
    }
  }
  tracer(a, b, c = '#ffd9a0', w = 0.035, speed = 260) { const d = a.distanceTo(b); if (d < 1) return; if (this.tr.length >= this.TN) this.tr.shift(); this.tr.push({ a: a.clone(), dir: _d.subVectors(b, a).normalize().clone(), d, t: 0, v: speed, w, c: new THREE.Color(c), len: Math.min(9, d * 0.5) }); }
  ring(p, r, c = '#ffd9a0', life = 0.45, flat = true, n = null) { const o = this.rings.reduce((a, b) => (a.t / a.life > b.t / b.life ? a : b)); o.t = 0; o.life = life; o.r = r; o.m.visible = true; o.m.position.copy(p); o.m.material.color.set(c); if (flat) o.m.rotation.set(-Math.PI / 2, 0, 0); else o.m.quaternion.setFromUnitVectors(Z, n || _d.set(0, 0, 1)); }
  muzzle(p, dir, big = 1) { this.puff(p.x, p.y, p.z, { glow: 1, c: '#ffdf9a', s0: 0.55 * big, s1: 0.85 * big, life: 0.06, a: 1, k: 2 + rand(3), pop: 1, drag: 0 }); this.puff(p.x + dir.x * 0.1, p.y, p.z + dir.z * 0.1, { glow: 1, c: '#ff9a4a', s0: 0.8 * big, s1: 1.3 * big, life: 0.07, a: 0.55, pop: 1 }); this.puff(p.x + dir.x * 0.2, p.y + 0.02, p.z + dir.z * 0.2, { c: '#cfc4ba', s0: 0.12, s1: 0.6 * big, life: 0.5, a: 0.24, vx: dir.x * 2, vy: 0.5, vz: dir.z * 2 }); }
  impact(p, n, mat) { const C = { ground: ['#c98a5a', '#a8623a'], wood: ['#c48d55', '#8a5a34'], stone: ['#cfc4b8', '#8d857d'], metal: ['#dfe9ec', '#8fa3ad'] }[mat] || ['#c98a5a']; for (let i = 0; i < 3; i++) this.puff(p.x + n.x * 0.05, p.y + n.y * 0.05, p.z + n.z * 0.05, { c: C[i % C.length], vx: n.x * 1.6 + rand(-0.6, 0.6), vy: n.y * 1.6 + rand(0, 1), vz: n.z * 1.6 + rand(-0.6, 0.6), s0: 0.12, s1: 0.65, life: 0.5, a: 0.5 }); this.puff(p.x, p.y, p.z, { glow: 1, c: '#ffe2ad', s0: 0.35, s1: 0.1, life: 0.09, a: 0.9, k: 2, pop: 1 }); if (mat === 'metal') this.burst(p, 4, { glow: 1, c: '#ffcf7a', s0: 0.07, s1: 0.02, v: 5, g: 12, life: 0.3, a: 1, k: 1 }); }
  boom(p, r) {
    this.puff(p.x, p.y + 0.4, p.z, { glow: 1, c: '#fff2c8', s0: r * 1.2, s1: r * 2.4, life: 0.16, a: 1, pop: 1 }); this.burst(p, 16, { glow: 1, c: ['#ffb04a', '#ff7a33', '#ffdf8a'], v: r * 2.6, s0: r * 0.35, s1: r * 0.1, life: 0.4, a: 0.9, drag: 4 });
    this.burst(p, 18, { c: ['#5c463c', '#8a6a58', '#b58f74'], v: r * 1.5, s0: r * 0.2, s1: r * 0.95, life: 1.2, a: 0.5, drag: 3.2, up: 1.4 }); this.burst(p, 14, { glow: 1, c: '#ffd27a', v: r * 4, s0: 0.12, s1: 0.03, g: 14, life: 0.7, a: 1, k: 1, drag: 0.6 }); this.ring(p, r * 1.35, '#ffcf8a', 0.38); this.debris(p, 10, ['#a8623a', '#7a4026', '#c98a5a'], { v: r * 1.7, s: 0.2 });
  }
  step(dt, camera, h) {
    this.soft.mat.uniforms.uH.value = this.glow.mat.uniforms.uH.value = h * 0.5; this.soft.step(dt); this.glow.step(dt);
    let n = 0;
    for (const b of this.bits) {
      b.t += dt; if (b.t > b.life) continue; b.vy -= 20 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rx += b.wx * dt; b.ry += b.wy * dt;
      const g = heightAt(b.x, b.z) + b.s[1] * 0.5; if (b.y < g && b.y > g - 2.5) { b.y = g; b.vy *= -0.42; b.vx *= 0.6; b.vz *= 0.6; b.wx *= 0.5; b.wy *= 0.5; }
      const k = Math.min(1, (b.life - b.t) * 4); _m.compose(_p.set(b.x, b.y, b.z), _q.setFromEuler(_e.set(b.rx, b.ry, 0)), _s.set(b.s[0] * k, b.s[1] * k, b.s[2] * k)); this.im.setMatrixAt(n, _m); this.im.setColorAt(n, b.c); this.bits[n++] = b;
    }
    this.bits.length = n; this.im.count = n; if (n) { this.im.instanceMatrix.needsUpdate = true; this.im.instanceColor.needsUpdate = true; }
    n = 0;
    for (const t of this.tr) { t.t += dt; const head = Math.min(t.d, t.t * t.v), tail = Math.max(0, t.t * t.v - t.len); if (tail >= t.d) continue; _m.compose(_p.copy(t.a).addScaledVector(t.dir, tail), _q.setFromUnitVectors(Z, t.dir), _s.set(t.w, t.w, Math.max(0.01, head - tail))); this.tm.setMatrixAt(n, _m); this.tm.setColorAt(n, t.c); this.tr[n++] = t; }
    this.tr.length = n; this.tm.count = n; if (n) { this.tm.instanceMatrix.needsUpdate = true; this.tm.instanceColor.needsUpdate = true; }
    for (const r of this.rings) if (r.m.visible) { r.t += dt; const k = r.t / r.life; if (k >= 1) { r.m.visible = false; continue; } r.m.scale.setScalar(r.r * (1 - (1 - k) ** 3)); r.m.material.opacity = clamp((1 - k) * 0.8, 0, 1); }
  }
  clear() { this.soft.P.length = this.glow.P.length = this.bits.length = this.tr.length = 0; for (const r of this.rings) r.m.visible = false; }
}
