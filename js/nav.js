// Route finding for computer players on a coarse grid of the map.
import { SIZE, HALF, heightAt } from './terrain.js';
import { castWorld, supportAt } from './world.js';

const C = 4, N = Math.floor(SIZE / C), TOT = N * N, DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
const ok = new Uint8Array(TOT), g = new Float32Array(TOT), from = new Int32Array(TOT), mark = new Int32Array(TOT), top = new Float32Array(TOT); let run = 0;
const at = (i) => (i + 0.5) * C - HALF, cell = (x) => Math.max(0, Math.min(N - 1, Math.floor((x + HALF) / C)));
// For every cell, a bit per neighbour that can be walked to: gentle up, or a safe drop down.
export function buildNav() {
  for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) { const x = at(i), z = at(k), h = heightAt(x, z); top[k * N + i] = supportAt(x, z, h + 14)[0] > h + 3 && h < 2 ? supportAt(x, z, h + 14)[0] : h; }
  const a = { x: 0, y: 0, z: 0 }, b = { x: 0, y: 0, z: 0 };
  for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) {
    let bits = 0; const n = k * N + i, x = at(i), z = at(k), deck = top[n] > heightAt(x, z) + 3;
    for (let d = 0; d < 8; d++) {
      const I = i + DX[d], K = k + DZ[d]; if (I < 1 || K < 1 || I >= N - 1 || K >= N - 1) continue; const m = K * N + I, L = d < 4 ? C : C * 1.414, S = 8; let good = true, p = top[n];
      if (deck || top[m] > heightAt(at(I), at(K)) + 3) good = Math.abs(top[m] - top[n]) < 3;
      else for (let s = 1; s <= S; s++) { const y = heightAt(x + (DX[d] * C * s) / S, z + (DZ[d] * C * s) / S), r = (y - p) / (L / S); if (r > 1.15 || y < -3.5) { good = false; break; } if (p - y > 7) { good = false; break; } p = y; }
      if (good && top[n] - top[m] > 9) good = false;
      if (good) { a.x = x; a.z = z; a.y = top[n] + 0.75; b.x = at(I); b.z = at(K); b.y = top[m] + 0.75; if (!line(a, b)) good = false; }
      if (good) bits |= 1 << d;
    }
    // No cutting corners past a wall.
    for (let d = 4; d < 8; d++) if (!(bits & (1 << (DX[d] > 0 ? 0 : 1))) || !(bits & (1 << (DZ[d] > 0 ? 2 : 3)))) bits &= ~(1 << d);
    ok[n] = bits;
  }
}
const line = (a, b) => { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, L = Math.hypot(x, y, z), h = castWorld(a, { x: x / L, y: y / L, z: z / L }, L); return h.kind === null || h.kind === 'ground'; };

const heap = [], key = new Float32Array(TOT);
const push = (n) => { let i = heap.length; heap.push(n); while (i > 0) { const p = (i - 1) >> 1; if (key[heap[p]] <= key[n]) break; heap[i] = heap[p]; i = p; } heap[i] = n; };
const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && key[heap[c + 1]] < key[heap[c]]) c++; if (key[heap[c]] >= key[l]) break; heap[i] = heap[c]; i = c; } heap[i] = l; } return r; };
let budget = 0; export const refill = () => { budget = 2; };
// Returns a list of points, or null when the goal can't be reached or this frame's budget is spent (undefined).
export function route(x0, z0, x1, z1) {
  if (budget <= 0) return undefined; budget--; run++;
  const s = cell(z0) * N + cell(x0), t = cell(z1) * N + cell(x1), ti = t % N, tk = (t / N) | 0; heap.length = 0; g[s] = 0; mark[s] = run; from[s] = -1; key[s] = 0; push(s); let best = s, bh = 1e9, n = 0;
  while (heap.length && n++ < 14000) {
    const c = pop(), i = c % N, k = (c / N) | 0; if (c === t) { best = c; break; }
    const hh = Math.hypot(i - ti, k - tk); if (hh < bh) { bh = hh; best = c; }
    for (let d = 0; d < 8; d++) { if (!(ok[c] & (1 << d))) continue; const m = c + DX[d] + DZ[d] * N, e = g[c] + (d < 4 ? 1 : 1.414) + Math.max(0, top[m] - top[c]) * 0.12 + (top[m] < -0.8 ? 0.7 : 0); if (mark[m] !== run || e < g[m] - 1e-4) { mark[m] = run; g[m] = e; from[m] = c; key[m] = e + 1.1 * Math.hypot((m % N) - ti, ((m / N) | 0) - tk); push(m); } }
  }
  const out = []; for (let c = best; c >= 0 && c !== s; c = from[c]) out.push(c); out.reverse(); if (!out.length) return null;
  const pts = out.map((c) => ({ x: at(c % N), z: at((c / N) | 0) })); if (best === t) pts[pts.length - 1] = { x: x1, z: z1 }; pts.reached = best === t; return pts;
}
