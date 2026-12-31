// Ground navigation: a 1 m grid sampled from the collision world, with distance fields.
import { clamp } from './core.js';
const N = 168, H = N / 2, idx = (x, z) => clamp(Math.floor(z + H), 0, N - 1) * N + clamp(Math.floor(x + H), 0, N - 1);
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
export class Nav {
  constructor(world) { this.w = world; this.y = new Float32Array(N * N).fill(-99); this.cache = new Map(); this.ver = 0; this.near = new Uint8Array(N * N); }
  *build() { for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) this._cell(i, j); if (j % 12 === 0) yield j / N; } this._edges(0, N - 1, 0, N - 1); }
  _cell(i, j) {
    const x = i - H + 0.5, z = j - H + 0.5, k = j * N + i; this.y[k] = -99; if (x * x + z * z > 77 * 77) return; let h = this.w.trace(x, 3.4, z, x, -6, z, 0.3, 0, true); let from = 3.4;
    if (h.solid) { h = this.w.trace(x, 1.6, z, x, -6, z, 0.3, 0, true); from = 1.6; if (h.solid) return; } if (h.id < 0 || h.ny < 0.6) return; const y = from - (from + 6) * h.t - 0.3; if (y < -1.2) return; const q = this.w.trace(x, y + 1.05, z, x, y + 1.06, z, 0.38, 0.5, true); if (q.solid) return; this.y[k] = y;
  }
  _edges(i0, i1, j0, j1) { for (let j = Math.max(1, j0); j <= Math.min(N - 2, j1); j++) for (let i = Math.max(1, i0); i <= Math.min(N - 2, i1); i++) { const k = j * N + i; let c = 0; for (let d = 0; d < 8; d++) { const y = this.y[k + DX[d] + DZ[d] * N]; if (y < -50 || Math.abs(y - this.y[k]) > 0.8) c++; } this.near[k] = c; } }
  rebuild(x, z, r) { const a = Math.floor(x - r + H), b = Math.ceil(x + r + H), c = Math.floor(z - r + H), d = Math.ceil(z + r + H); for (let j = Math.max(0, c); j <= Math.min(N - 1, d); j++) for (let i = Math.max(0, a); i <= Math.min(N - 1, b); i++) this._cell(i, j); this._edges(a - 1, b + 1, c - 1, d + 1); this.cache.clear(); }
  ok(x, z) { return this.y[idx(x, z)] > -50; }
  at(x, z) { return this.y[idx(x, z)]; }
  closest(x, z, r = 9) { let best = null, bd = 1e9; const ci = Math.floor(x + H), cj = Math.floor(z + H); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const a = ci + i, b = cj + j; if (a < 1 || b < 1 || a >= N - 1 || b >= N - 1 || this.y[b * N + a] < -50) continue; const d = i * i + j * j + this.near[b * N + a] * 0.4; if (d < bd) { bd = d; best = [a - H + 0.5, b - H + 0.5]; } } return best; }
  field(gx, gz) {
    const c = this.ok(gx, gz) ? [gx, gz] : this.closest(gx, gz, 14); if (!c) return null; const g = idx(c[0], c[1]), hit = this.cache.get(g); if (hit) return hit; if (this.cache.size > 24) this.cache.delete(this.cache.keys().next().value);
    const D = new Uint16Array(N * N).fill(65535), Y = this.y, bk = Array.from({ length: 16 }, () => []); D[g] = 0; bk[0].push(g); let live = 1;
    for (let d = 0; live > 0; d++) { const b = bk[d & 15]; for (let q = 0; q < b.length; q++) { const k = b[q]; live--; if (D[k] !== d) continue; for (let n = 0; n < 8; n++) { const m = k + DX[n] + DZ[n] * N; if (m < 0 || m >= N * N) continue; const y = Y[m]; if (y < -50 || Math.abs(y - Y[k]) > 0.75) continue; if (n > 3 && (Y[k + DX[n]] < -50 || Y[k + DZ[n] * N] < -50)) continue; const c2 = d + (n > 3 ? 7 : 5) + Math.min(5, this.near[m]); if (c2 < D[m]) { D[m] = c2; bk[c2 & 15].push(m); live++; } } } b.length = 0; }
    this.cache.set(g, D); return D;
  }
  // next point to walk towards from (x,z) along a field; null when unreachable
  step(D, x, z, look = 6) {
    let k = idx(x, z); if (D[k] === 65535) { const c = this.closest(x, z, 4); if (!c) return null; k = idx(c[0], c[1]); if (D[k] === 65535) return null; } let out = k;
    for (let s = 0; s < look; s++) { let b = out, bd = D[out]; for (let n = 0; n < 8; n++) { const m = out + DX[n] + DZ[n] * N; if (D[m] < bd && !(n > 3 && (this.y[out + DX[n]] < -50 || this.y[out + DZ[n] * N] < -50))) { bd = D[m]; b = m; } } if (b === out) break; const tx = b % N - H + 0.5, tz = Math.floor(b / N) - H + 0.5; if (s > 0 && !this.line(x, z, tx, tz)) break; out = b; }
    return [out % N - H + 0.5, Math.floor(out / N) - H + 0.5, D[k]];
  }
  line(ax, az, bx, bz) { const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l * 2.5); let y = this.at(ax, az); for (let i = 1; i <= n; i++) { const q = this.at(ax + (bx - ax) * i / n, az + (bz - az) * i / n); if (q < -50 || (y > -50 && Math.abs(q - y) > 0.75)) return false; y = q; } return true; }
}
