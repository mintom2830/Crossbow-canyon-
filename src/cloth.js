// Live drape for skirts, dresses and coat tails: a coarse sheet of particles on the CPU,
// handed to the vertex shader as a small displacement texture.
import * as THREE from 'three';
import { clamp, lerp } from './form.js';
import { BI } from './human.js';

const K = 24, RMAX = 9; // columns round the body (first and last meet at the front), rows
const v = new THREE.Vector3(), m = new THREE.Matrix4();
const half = THREE.DataUtils.toHalfFloat;

export class Drape {
  constructor(tube, form, { stiff = 0.3, open = false } = {}) {
    const R = (this.R = clamp(Math.round((tube.y0 - tube.y1) / 0.075) + 1, 3, RMAX)), n = (this.n = (K + 1) * R);
    this.stiff = stiff; this.open = open; this.f = form;
    this.rest = new Float32Array(n * 3); this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3);
    const half2 = tube.cols / 2, W = tube.cols + 2;
    for (let j = 0; j < R; j++) for (let i = 0; i <= K; i++) {
      const s = i / K, right = s > 0.5, c = (right ? (1 - s) * 2 : s * 2) * half2, off = right ? half2 + 1 : 0;
      const r = (j / (R - 1)) * tube.rows, r0 = Math.min(r | 0, tube.rows - 1), fr = r - r0, c0 = Math.min(c | 0, half2 - 1), fc = c - c0;
      for (let k = 0; k < 3; k++) {
        const g = (a, b) => tube.base[((r0 + b) * W + off + c0 + a) * 3 + k];
        this.rest[(j * (K + 1) + i) * 3 + k] = lerp(lerp(g(0, 0), g(1, 0), fc), lerp(g(0, 1), g(1, 1), fc), fr);
      }
    }
    this.lenV = new Float32Array(n); this.lenH = new Float32Array(n);
    const d = (a, b) => Math.hypot(this.rest[a * 3] - this.rest[b * 3], this.rest[a * 3 + 1] - this.rest[b * 3 + 1], this.rest[a * 3 + 2] - this.rest[b * 3 + 2]);
    for (let j = 0; j < R; j++) for (let i = 0; i <= K; i++) { const a = j * (K + 1) + i; if (j) this.lenV[a] = d(a, a - K - 1); if (i) this.lenH[a] = d(a, a - 1); }
    this.out = new Uint16Array(n * 4);
    this.tex = new THREE.DataTexture(this.out, K + 1, R, THREE.RGBAFormat, THREE.HalfFloatType);
    this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; this.tex.needsUpdate = true;
    this.fresh = true; this.acc = 0; this.pre = new THREE.Matrix4(); this.g = new THREE.Vector3(0, -9.8, 0);
  }

  /** bones: this avatar's skinning matrices in its own space; move: how the avatar's frame moved since last time */
  step(dt, sk, move, wind) {
    const { rest, p, q, R, n } = this, N = n * 3, C = K + 1;
    const hip = sk[BI.hips], spine = sk[BI.spine], tgt = (this.tgt ||= new Float32Array(N));
    for (let i = 0; i < n; i++) {
      v.fromArray(rest, i * 3).applyMatrix4(hip); const x = v.x, y = v.y, z = v.z;
      if (i < C) { v.fromArray(rest, i * 3).applyMatrix4(spine); v.set((v.x + x) / 2, (v.y + y) / 2, (v.z + z) / 2); }
      v.toArray(tgt, i * 3);
    }
    if (this.fresh) { p.set(tgt); q.set(tgt); this.fresh = false; }
    // the avatar's own motion drags the free cloth behind it
    if (move) for (let i = C; i < n; i++) { v.fromArray(p, i * 3).applyMatrix4(move).toArray(p, i * 3); v.fromArray(q, i * 3).applyMatrix4(move).toArray(q, i * 3); }
    const h = 1 / 60; this.acc = Math.min(this.acc + dt, 0.05);
    while (this.acc >= h) {
      this.acc -= h; const t = (this.t = (this.t || 0) + h);
      for (let i = 0; i < C * 3; i++) { q[i] = p[i]; p[i] = tgt[i]; }
      for (let i = C; i < n; i++) {
        const o = i * 3, j = (i / C) | 0, fr = j / (R - 1), pull = this.stiff * lerp(0.16, 0.035, fr);
        for (let k = 0; k < 3; k++) {
          const x = p[o + k]; let vx = (x - q[o + k]) * 0.955;
          if (vx > 0.06) vx = 0.06; else if (vx < -0.06) vx = -0.06;
          q[o + k] = x; let a = k === 1 ? -5.5 * h * h : 0;
          if (wind) a += (k === 0 ? wind.x : k === 2 ? wind.z : 0) * h * h * (0.6 + 0.8 * Math.sin(t * 2.3 + i * 0.7 + j)) * fr;
          p[o + k] = x + vx + a + (tgt[o + k] - x) * pull;
        }
      }
      for (let it = 0; it < 3; it++) {
        for (let j = 1; j < R; j++) for (let i = 0; i <= K; i++) this.link(j * C + i, (j - 1) * C + i, this.lenV[j * C + i], 1.0, 1.0, j === 1);
        for (let j = 1; j < R; j++) for (let i = 1; i <= K; i++) this.link(j * C + i, j * C + i - 1, this.lenH[j * C + i], 0.72, 1.06, false);
        if (!this.open) for (let j = 1; j < R; j++) for (let k = 0; k < 3; k++) { const a = (j * C) * 3 + k, b = (j * C + K) * 3 + k; p[a] = p[b] = (p[a] + p[b]) / 2; }
        this.collide(sk);
      }
    }
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) this.out[i * 4 + k] = half(p[i * 3 + k] - rest[i * 3 + k]);
    this.tex.needsUpdate = true;
  }

  link(a, b, L, lo, hi, pin) {
    const p = this.p; a *= 3; b *= 3;
    const x = p[a] - p[b], y = p[a + 1] - p[b + 1], z = p[a + 2] - p[b + 2], d = Math.hypot(x, y, z) || 1e-6;
    const t = d < L * lo ? L * lo : d > L * hi ? L * hi : d; if (t === d) return;
    const s = (t - d) / d;
    if (pin) { p[a] += x * s; p[a + 1] += y * s; p[a + 2] += z * s; } else { const k = s / 2; p[a] += x * k; p[a + 1] += y * k; p[a + 2] += z * k; p[b] -= x * k; p[b + 1] -= y * k; p[b + 2] -= z * k; }
  }

  collide(sk) {
    const J = this.f.J, k = this.f.k, p = this.p, C = K + 1;
    const caps = (this.caps ||= []); let c = 0;
    for (const s of ['L', 'R']) {
      for (const [a, b, bone, r0, r1] of [['thigh', 'shin', 'thigh', 0.087, 0.064], ['shin', 'foot', 'shin', 0.064, 0.047]]) {
        const o = (caps[c++] ||= { a: new THREE.Vector3(), b: new THREE.Vector3() });
        o.a.copy(J[a + s]).applyMatrix4(sk[BI[bone + s]]); o.b.copy(J[b + s]).applyMatrix4(sk[BI[bone + s]]); o.r0 = r0 * k; o.r1 = r1 * k;
      }
    }
    for (let i = C; i < this.n; i++) {
      const o = i * 3;
      for (const q of caps) {
        const bx = q.b.x - q.a.x, by = q.b.y - q.a.y, bz = q.b.z - q.a.z, t = clamp(((p[o] - q.a.x) * bx + (p[o + 1] - q.a.y) * by + (p[o + 2] - q.a.z) * bz) / (bx * bx + by * by + bz * bz));
        const dx = p[o] - q.a.x - bx * t, dy = p[o + 1] - q.a.y - by * t, dz = p[o + 2] - q.a.z - bz * t, d = Math.hypot(dx, dy, dz) || 1e-6, r = lerp(q.r0, q.r1, t) + 0.026;
        if (d < r) { const s = (r - d) / d; p[o] += dx * s; p[o + 1] += dy * s; p[o + 2] += dz * s; }
      }
      if (p[o + 1] < 0.02) p[o + 1] = 0.02;
    }
  }
}
export const DRAPE_VERT_HEAD = `attribute vec2 aSim; uniform sampler2D uSim; uniform float uSimOn, uSimR; uniform vec3 uJig; uniform vec2 uJy;
vec3 simD(vec2 s){ return texture2D(uSim, vec2((clamp(s.x,0.,1.)*${K}.+.5)/${K + 1}., (clamp(s.y,0.,1.)*(uSimR-1.)+.5)/uSimR)).xyz; }`;
export const DRAPE_NORMAL = `
if (uSimOn > .5 && aPart < -.5) {
  float e = .02; vec3 T = vec3(cos(atan(position.x,position.z)),0.,-sin(atan(position.x,position.z)))*length(position.xz)*6.2832*(aSim.x>.5?1.:1.), B = vec3(0.,-uJy.y,0.);
  vec3 dT = (simD(aSim+vec2(e,0.))-simD(aSim-vec2(e,0.)))/(2.*e), dB = (simD(aSim+vec2(0.,e*3.))-simD(aSim-vec2(0.,e*3.)))/(6.*e);
  mat3 A = mat3(normalize(T), normalize(B), normalize(cross(B,T))); vec3 lo = transpose(A)*objectNormal;
  vec3 t2 = T+dT, b2 = B+dB, n2 = normalize(cross(b2,t2)); t2 = normalize(t2 - n2*dot(t2,n2)); objectNormal = normalize(mat3(t2, normalize(cross(t2,n2)), n2)*lo);
}`;
