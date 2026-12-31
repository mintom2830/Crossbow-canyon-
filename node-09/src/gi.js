// Bounced light. The town is voxelised and light is swept through the grid from 26
// directions, picking up sky colour, sunlit surfaces and a second bounce. The result is a
// directional (SH-L1) irradiance volume that every material samples, so alleys fall into
// warm shade and courtyards glow. Cheap enough to re-solve after a building comes down.
import { THREE, W } from './core.js';

const CS = 2.4, NX = 76, NY = 24, NZ = 76, MIN = [-NX * CS / 2, -6, -NZ * CS / 2], NN = NX * NY * NZ;
const I = (x, y, z) => (y * NZ + z) * NX + x;
const DIRS = []; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) { const l = Math.hypot(x, y, z); DIRS.push([x / l, y / l, z / l, l === 1 ? 1 : l < 1.5 ? 0.9 : 0.75]); }

export class GI {
  constructor() {
    this.solid = new Uint8Array(NN); this.alb = new Float32Array(NN * 3); this.sun = new Float32Array(NN); this.items = [];
    this.irr = new Float32Array(NN * 3); this.sh = new Float32Array(NN * 12);
    this.tex = [0, 1, 2].map(() => { const t = new THREE.Data3DTexture(new Uint16Array(NN * 4), NX, NZ, NY); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 8; return t; });
    this.min = new THREE.Vector3(...MIN); this.inv = new THREE.Vector3(1 / (NX * CS), 1 / (NY * CS), 1 / (NZ * CS)); this.job = null;
  }
  add(cx, cy, cz, sx, sy, sz, yaw, alb) { this.items.push({ cx, cy, cz, sx, sy, sz, c: Math.cos(yaw), s: Math.sin(yaw), alb, on: true }); return this.items.length - 1; }
  _vox() {
    const S = this.solid, A = this.alb; S.fill(0);
    const canal = (x, z) => Math.abs(z - W.canalZ) < W.canalHalf;
    for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) { const wx = MIN[0] + (x + 0.5) * CS, wz = MIN[2] + (z + 0.5) * CS; for (let y = 0; y < 3; y++) { const wy = MIN[1] + (y + 0.5) * CS; const top = canal(wx, wz) ? W.waterY - 1 : 0; if (wy < top) { const i = I(x, y, z); S[i] = 1; const w = canal(wx, wz); A[i * 3] = w ? 0.05 : 0.50; A[i * 3 + 1] = w ? 0.22 : 0.44; A[i * 3 + 2] = w ? 0.22 : 0.35; } } }
    for (const b of this.items) {
      if (!b.on) continue; const r = Math.hypot(b.sx, b.sz) / 2, x0 = Math.max(0, Math.floor((b.cx - r - MIN[0]) / CS)), x1 = Math.min(NX - 1, Math.floor((b.cx + r - MIN[0]) / CS)), z0 = Math.max(0, Math.floor((b.cz - r - MIN[2]) / CS)), z1 = Math.min(NZ - 1, Math.floor((b.cz + r - MIN[2]) / CS)), y0 = Math.max(0, Math.round((b.cy - b.sy / 2 - MIN[1]) / CS)), y1 = Math.min(NY - 1, Math.round((b.cy + b.sy / 2 - MIN[1]) / CS) - 1);
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const dx = MIN[0] + (x + 0.5) * CS - b.cx, dz = MIN[2] + (z + 0.5) * CS - b.cz, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c; if (Math.abs(lx) < b.sx / 2 && Math.abs(lz) < b.sz / 2) for (let y = y0; y <= y1; y++) { const i = I(x, y, z); S[i] = 1; A[i * 3] = b.alb[0]; A[i * 3 + 1] = b.alb[1]; A[i * 3 + 2] = b.alb[2]; } }
    }
  }
  // sweep light arriving from direction d; cb receives radiance per voxel
  _sweep(d, src, out, chan) {
    // step back along d by one slice of the dominant axis and interpolate in that slice
    const ax = Math.abs(d[0]), ay = Math.abs(d[1]), az = Math.abs(d[2]), dom = ay >= ax && ay >= az ? 1 : ax >= az ? 0 : 2, m = [ax, ay, az][dom], s = d.map(v => v / m), n = [NX, NY, NZ], o1 = dom === 0 ? 1 : 0, o2 = dom === 2 ? 1 : 2, st = [1, NX * NZ, NX];
    const N0 = n[dom], sg = s[dom] > 0 ? 1 : -1, f1 = s[o1], f2 = s[o2], i1 = Math.floor(f1), i2 = Math.floor(f2), w1 = f1 - i1, w2 = f2 - i2, n1 = n[o1], n2 = n[o2], S1 = st[o1], S2 = st[o2], SD = st[dom], S = this.solid;
    for (let k = 0; k < N0; k++) {
      const a = sg > 0 ? N0 - 1 - k : k, b = a + sg, edge = b < 0 || b >= N0;
      for (let q = 0; q < n2; q++) for (let p = 0; p < n1; p++) {
        const id = a * SD + q * S2 + p * S1; let r = 0, g = 0, bl = 0;
        for (let t = 0; t < 4; t++) {
          const w = (t & 1 ? w1 : 1 - w1) * (t & 2 ? w2 : 1 - w2); if (w < 1e-3) continue; const pp = p + i1 + (t & 1), qq = q + i2 + (t >> 1);
          if (edge || pp < 0 || qq < 0 || pp >= n1 || qq >= n2) { r += src[0] * w; g += src[1] * w; bl += src[2] * w; continue; }
          const j = b * SD + qq * S2 + pp * S1;
          if (S[j]) { if (chan === 3) { const e = Math.max(0, -(s[dom] > 0 ? 1 : -1) * [W.sun.x, W.sun.y, W.sun.z][dom]) * this.sun[id] * this.E; r += w * this.alb[j * 3] * (e * 1.0 + this.irr[id * 3]); g += w * this.alb[j * 3 + 1] * (e * 0.92 + this.irr[id * 3 + 1]); bl += w * this.alb[j * 3 + 2] * (e * 0.78 + this.irr[id * 3 + 2]); } } else { r += out[j * 3] * w; g += out[j * 3 + 1] * w; bl += out[j * 3 + 2] * w; }
        }
        out[id * 3] = r; out[id * 3 + 1] = g; out[id * 3 + 2] = bl;
      }
    }
  }
  *solve(bounces = 2) {
    this._vox(); this.E = 3.1; const buf = this._buf ||= new Float32Array(NN * 3), sh = this.sh; this.irr.fill(0);
    const sd = [W.sun.x, W.sun.y, W.sun.z]; this._sweep(sd, [1, 1, 1], buf, 0); for (let i = 0; i < NN; i++) this.sun[i] = this.solid[i] ? 0 : buf[i * 3]; yield;
    let wt = 0; for (const d of DIRS) wt += d[3];
    for (let b = 0; b < bounces; b++) {
      sh.fill(0);
      for (const d of DIRS) {
        const h = d[1], hz = Math.pow(1 - Math.max(0, h), 2), sun = Math.pow(Math.max(0, d[0] * sd[0] + d[1] * sd[1] + d[2] * sd[2]), 4), sky = h < -0.01 ? [0.24, 0.27, 0.25] : [0.27 + 0.36 * hz + 0.30 * sun, 0.42 + 0.33 * hz + 0.24 * sun, 0.80 + 0.12 * hz + 0.12 * sun];
        this._sweep(d, sky, buf, 3); const w = d[3] / wt, k = 2 * w;
        for (let i = 0; i < NN; i++) { const j = i * 3, q = i * 12; for (let c = 0; c < 3; c++) { const v = buf[j + c]; sh[q + c * 4] += v * w; sh[q + c * 4 + 1] += v * d[0] * k; sh[q + c * 4 + 2] += v * d[1] * k; sh[q + c * 4 + 3] += v * d[2] * k; } }
        yield;
      }
      for (let i = 0; i < NN; i++) for (let c = 0; c < 3; c++) this.irr[i * 3 + c] = sh[i * 12 + c * 4];
    }
    // pull light into solid voxels from open neighbours so trilinear sampling never darkens walls
    const S = this.solid, nb = [1, -1, NX, -NX, NX * NZ, -NX * NZ];
    for (let pass = 0; pass < 2; pass++) { const add = []; for (let i = NX * NZ; i < NN - NX * NZ; i++) if (S[i] === 1) { let n = 0; const v = new Float32Array(12); for (const o of nb) if (S[i + o] !== 1) { n++; for (let c = 0; c < 12; c++) v[c] += sh[(i + o) * 12 + c]; } if (n) { for (let c = 0; c < 12; c++) v[c] /= n; add.push(i, v); } } for (let k = 0; k < add.length; k += 2) { S[add[k]] = 2; sh.set(add[k + 1], add[k] * 12); } } yield;
    const H = THREE.DataUtils.toHalfFloat;
    for (let c = 0; c < 3; c++) { const o = this.tex[c].image.data; for (let i = 0; i < NN; i++) for (let k = 0; k < 4; k++) o[i * 4 + k] = H(sh[i * 12 + c * 4 + k]); this.tex[c].needsUpdate = true; yield; }
  }
  solveNow() { for (const _ of this.solve()); }
  request() { this.job = this.solve(1); }
  tick(ms) { if (!this.job) return; const t = performance.now(); do { if (this.job.next().done) { this.job = null; break; } } while (performance.now() - t < ms); }
}
